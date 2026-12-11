import AccountSettingsForm from "@/components/profileDropdown/AccountSettingsForm";
import Activity from "@/components/profileDropdown/ActivityBar";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function AccountSettingsPage() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        redirect("/");
    }

    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
            username: true,
            email: true,
            firstName: true,
            lastName: true,
            xHandle: true,
            bio: true,
            website: true,
            profileImage: true,
        },
    });

    if (!user) {
        redirect("/");
    }

    return (
        <div className="w-full text-[#F5F2EB] pb-16">
            <Activity />

            <div className="max-w-3xl w-full mx-auto px-4 sm:px-6 mt-6 sm:mt-8">
                <div className="flex items-center justify-between gap-2">
                    <h1 className="text-[#F5F2EB] text-lg sm:text-xl font-bold tracking-wider uppercase">
                        Account Settings
                    </h1>
                    <Link
                        href={`/profile/${user.username}`}
                        className="text-xs sm:text-sm text-[#D4AF37] hover:underline"
                    >
                        View Profile →
                    </Link>
                </div>
                <div className="h-px w-full bg-[#D4AF37]/20 mt-2"></div>

                <AccountSettingsForm initial={user} />
            </div>
        </div>
    );
}
