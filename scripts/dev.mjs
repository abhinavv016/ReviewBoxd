import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const noProxy = process.argv.includes("--no-proxy");

const services = [
  { name: "backend", dir: "backend", color: "\x1b[36m" },
  ...(!noProxy ? [{ name: "proxy", dir: "proxy-server", color: "\x1b[35m" }] : []),
  { name: "frontend", dir: "frontend", color: "\x1b[32m" },
];

const RESET = "\x1b[0m";
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
const isPosix = process.platform !== "win32";

const children = new Map();
let shuttingDown = false;

function prefixLines(name, color, stream, target) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      target.write(`${color}[${name}]${RESET} ${line}\n`);
    }
  });
  stream.on("end", () => {
    if (buffer.length > 0) {
      target.write(`${color}[${name}]${RESET} ${buffer}\n`);
      buffer = "";
    }
  });
}

function killChild(child, signal) {
  if (!child.pid || child.killed) return;
  try {
    if (isPosix) {
      process.kill(-child.pid, signal);
    } else {
      child.kill(signal);
    }
  } catch {
    // Process may have already exited.
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children.values()) {
    killChild(child, "SIGTERM");
  }

  const forceKillTimer = setTimeout(() => {
    for (const child of children.values()) {
      killChild(child, "SIGKILL");
    }
    process.exit(exitCode);
  }, 3000);
  forceKillTimer.unref();

  const waitLoop = setInterval(() => {
    if (children.size === 0) {
      clearInterval(waitLoop);
      clearTimeout(forceKillTimer);
      process.exit(exitCode);
    }
  }, 50);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

for (const service of services) {
  const cwd = path.join(rootDir, service.dir);
  const child = spawn(npmCmd, ["run", "dev"], {
    cwd,
    env: { ...process.env, FORCE_COLOR: "1" },
    stdio: ["ignore", "pipe", "pipe"],
    detached: isPosix,
  });

  children.set(service.name, child);
  prefixLines(service.name, service.color, child.stdout, process.stdout);
  prefixLines(service.name, service.color, child.stderr, process.stderr);

  child.on("error", (err) => {
    process.stderr.write(`${service.color}[${service.name}]${RESET} Failed to start: ${err.message}\n`);
    children.delete(service.name);
    shutdown(1);
  });

  child.on("exit", (code, signal) => {
    children.delete(service.name);
    if (!shuttingDown) {
      const reason = signal ? `signal ${signal}` : `code ${code ?? 0}`;
      process.stderr.write(`${service.color}[${service.name}]${RESET} Exited unexpectedly (${reason})\n`);
      shutdown(code && code !== 0 ? code : 1);
    }
  });
}
