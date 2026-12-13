import crypto from "node:crypto";
import dns from "node:dns/promises";
import nodemailer from "nodemailer";

const OTP_TTL_MS = 10 * 60 * 1000;
const MX_LOOKUP_TIMEOUT_MS = 4000;

const EMAIL_REGEX =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_.-]{3,30}$/;

const DISPOSABLE_EMAIL_DOMAINS = new Set<string>([
    "10minutemail.com",
    "10minutemail.net",
    "burnermail.io",
    "dispostable.com",
    "dropmail.me",
    "emailondeck.com",
    "fakeinbox.com",
    "getnada.com",
    "guerrillamail.com",
    "guerrillamail.info",
    "guerrillamail.net",
    "guerrillamail.org",
    "guerrillamailblock.com",
    "maildrop.cc",
    "mailinator.com",
    "mailnesia.com",
    "mintemail.com",
    "moakt.com",
    "mohmal.com",
    "mytemp.email",
    "nada.email",
    "sharklasers.com",
    "temp-mail.io",
    "temp-mail.org",
    "tempmail.com",
    "tempr.email",
    "throwawaymail.com",
    "trashmail.com",
    "yopmail.com",
    "yopmail.fr",
]);

export class EmailConfigError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "EmailConfigError";
    }
}

export class VerificationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "VerificationError";
    }
}

export function normalizeEmail(rawEmail: string): string {
    return rawEmail.trim().toLowerCase();
}

export function validateSignupInputs(input: {
    username?: unknown;
    email?: unknown;
    password?: unknown;
    termsAccepted?: unknown;
}):
    | { ok: true; username: string; email: string; password: string }
    | { ok: false; error: string } {
    const username = typeof input.username === "string" ? input.username.trim() : "";
    const email = typeof input.email === "string" ? normalizeEmail(input.email) : "";
    const password = typeof input.password === "string" ? input.password : "";

    if (!email || !username || !password) {
        return { ok: false, error: "Please fill in email, username, and password." };
    }

    if (input.termsAccepted !== true) {
        return { ok: false, error: "Please accept the Terms of Service to continue." };
    }

    if (!USERNAME_REGEX.test(username)) {
        return {
            ok: false,
            error: "Username must be 3-30 characters (letters, numbers, _, ., - only).",
        };
    }

    if (password.length < 6 || password.length > 128) {
        return {
            ok: false,
            error: "Password must be between 6 and 128 characters.",
        };
    }

    const formatResult = validateEmailFormat(email);
    if (!formatResult.valid) {
        return { ok: false, error: formatResult.reason || "Please enter a valid email address." };
    }

    return { ok: true, username, email, password };
}

export function isDisposableEmailDomain(domain: string): boolean {
    const lower = domain.toLowerCase();
    for (const blocked of DISPOSABLE_EMAIL_DOMAINS) {
        if (lower === blocked || lower.endsWith(`.${blocked}`)) {
            return true;
        }
    }
    return false;
}

export function validateEmailFormat(rawEmail: string): {
    valid: boolean;
    normalized: string;
    reason?: string;
} {
    const normalized = normalizeEmail(rawEmail);

    if (!normalized || normalized.length > 254 || !EMAIL_REGEX.test(normalized)) {
        return { valid: false, normalized, reason: "Please enter a valid email address." };
    }

    const [localPart, domain] = normalized.split("@");
    if (
        !localPart ||
        !domain ||
        localPart.length > 64 ||
        localPart.startsWith(".") ||
        localPart.endsWith(".") ||
        localPart.includes("..") ||
        domain.includes("..")
    ) {
        return { valid: false, normalized, reason: "Please enter a valid email address." };
    }

    const labels = domain.split(".");
    const tld = labels[labels.length - 1] || "";
    if (labels.some((label) => !label || label.startsWith("-") || label.endsWith("-")) || tld.length < 2) {
        return { valid: false, normalized, reason: "Please enter a valid email domain." };
    }

    if (isDisposableEmailDomain(domain)) {
        return {
            valid: false,
            normalized,
            reason: "Disposable or temporary email addresses are not allowed.",
        };
    }

    return { valid: true, normalized };
}

export async function verifyEmailDomainMx(email: string): Promise<boolean> {
    const domain = normalizeEmail(email).split("@")[1];
    if (!domain) return false;

    try {
        const records = await Promise.race([
            dns.resolveMx(domain),
            new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error("MX_LOOKUP_TIMEOUT")), MX_LOOKUP_TIMEOUT_MS)
            ),
        ]);
        return Array.isArray(records) && records.some((r) => Boolean(r.exchange && r.exchange !== "."));
    } catch {
        return false;
    }
}

export async function validateAndVerifyEmailDomain(rawEmail: string): Promise<
    | { ok: true; email: string }
    | { ok: false; error: string }
> {
    const formatCheck = validateEmailFormat(rawEmail);
    if (!formatCheck.valid) {
        return { ok: false, error: formatCheck.reason || "Invalid email address." };
    }

    const hasMx = await verifyEmailDomainMx(formatCheck.normalized);
    if (!hasMx) {
        return {
            ok: false,
            error: "This email domain cannot receive mail. Please enter a valid email address.",
        };
    }

    return { ok: true, email: formatCheck.normalized };
}

function getSigningSecret(): string {
    const secret = process.env.EMAIL_VERIFICATION_SECRET || process.env.NEXTAUTH_SECRET;
    if (!secret) {
        throw new EmailConfigError(
            "Server email signing secret (NEXTAUTH_SECRET) is not configured."
        );
    }
    return secret;
}

function hmacHex(secret: string, value: string): string {
    return crypto.createHmac("sha256", secret).update(value).digest("hex");
}

function timingSafeHexEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}

interface VerificationTokenPayload {
    email: string;
    exp: number;
    codeHash: string;
    tokenSig: string;
}

export function createVerificationChallenge(rawEmail: string): {
    code: string;
    token: string;
    expiresInSeconds: number;
} {
    const email = normalizeEmail(rawEmail);
    const secret = getSigningSecret();
    const code = String(crypto.randomInt(100000, 1000000));
    const exp = Date.now() + OTP_TTL_MS;

    const codeHash = hmacHex(secret, `code:${email}:${exp}:${code}`);
    const tokenSig = hmacHex(secret, `token:${email}:${exp}:${codeHash}`);

    const payload: VerificationTokenPayload = { email, exp, codeHash, tokenSig };
    const token = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");

    return { code, token, expiresInSeconds: Math.floor(OTP_TTL_MS / 1000) };
}

export function verifyVerificationChallenge(params: {
    email: string;
    code: string;
    token: string;
}): void {
    const email = normalizeEmail(params.email);
    const trimmedCode = params.code.trim();
    if (!/^\d{6}$/.test(trimmedCode)) {
        throw new VerificationError("Please enter the 6-digit verification code.");
    }

    let parsed: VerificationTokenPayload;
    try {
        const decoded = Buffer.from(params.token, "base64url").toString("utf8");
        parsed = JSON.parse(decoded) as VerificationTokenPayload;
    } catch {
        throw new VerificationError("Invalid verification session. Please request a new code.");
    }

    if (
        !parsed ||
        typeof parsed.email !== "string" ||
        typeof parsed.exp !== "number" ||
        typeof parsed.codeHash !== "string" ||
        typeof parsed.tokenSig !== "string"
    ) {
        throw new VerificationError("Invalid verification session. Please request a new code.");
    }

    const secret = getSigningSecret();
    const expectedTokenSig = hmacHex(
        secret,
        `token:${parsed.email}:${parsed.exp}:${parsed.codeHash}`
    );

    if (!timingSafeHexEqual(expectedTokenSig, parsed.tokenSig)) {
        throw new VerificationError("Invalid verification session. Please request a new code.");
    }

    if (parsed.email !== email) {
        throw new VerificationError("Email address does not match the verification request.");
    }

    if (Date.now() > parsed.exp) {
        throw new VerificationError("Verification code has expired. Please request a new one.");
    }

    const expectedCodeHash = hmacHex(secret, `code:${email}:${parsed.exp}:${trimmedCode}`);
    if (!timingSafeHexEqual(expectedCodeHash, parsed.codeHash)) {
        throw new VerificationError("Incorrect verification code. Please check your email and try again.");
    }
}

export async function sendVerificationEmail(toEmail: string, code: string): Promise<void> {
    const subject = `${code} is your Reviewboxd verification code`;
    const html = `
        <div style="background:#0A0B0F;color:#F5F2EB;font-family:Arial,sans-serif;padding:32px;border-radius:12px;max-width:480px;margin:0 auto;border:1px solid #2A2E3B;">
            <h2 style="margin:0 0 12px;color:#D4AF37;font-size:20px;">Verify your email for Reviewboxd</h2>
            <p style="margin:0 0 20px;color:#A19B8F;font-size:14px;line-height:1.5;">
                Enter this 6-digit verification code to complete creating your account. The code expires in 10 minutes.
            </p>
            <div style="background:#14171F;border:1px solid #D4AF37;border-radius:8px;padding:16px;text-align:center;letter-spacing:8px;font-size:28px;font-weight:700;color:#F5F2EB;">
                ${code}
            </div>
            <p style="margin:20px 0 0;color:#7B776E;font-size:12px;">
                If you didn't request this signup, you can safely ignore this email.
            </p>
        </div>
    `;
    const text = `Your Reviewboxd verification code is ${code}. It expires in 10 minutes.`;

    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (resendKey) {
        const fromAddress = process.env.EMAIL_FROM?.trim() || "Reviewboxd <onboarding@resend.dev>";
        const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${resendKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                from: fromAddress,
                to: [toEmail],
                subject,
                html,
                text,
            }),
        });

        if (!res.ok) {
            const errBody = await res.text().catch(() => "");
            throw new Error(`Resend delivery failed (${res.status}): ${errBody}`);
        }
        return;
    }

    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    if (smtpUser && smtpPass) {
        const port = Number(process.env.SMTP_PORT || 465);
        const secure =
            process.env.SMTP_SECURE !== undefined
                ? process.env.SMTP_SECURE === "true"
                : port === 465;

        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
            port,
            secure,
            auth: { user: smtpUser, pass: smtpPass },
        });

        await transporter.sendMail({
            from: process.env.EMAIL_FROM?.trim() || `Reviewboxd <${smtpUser}>`,
            to: toEmail,
            subject,
            text,
            html,
        });
        return;
    }

    throw new EmailConfigError(
        "Email verification is not configured on the server. Add SMTP_USER & SMTP_PASS (or RESEND_API_KEY) to your environment variables."
    );
}
