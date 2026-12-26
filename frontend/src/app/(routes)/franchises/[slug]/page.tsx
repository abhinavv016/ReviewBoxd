import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getFranchiseDetail } from "@/lib/franchiseData";
import FranchiseDetailClient from "@/components/franchises/FranchiseDetailClient";

export const dynamic = "force-dynamic";

export default async function FranchiseDetailPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const session = await getServerSession(authOptions);
    const franchise = await getFranchiseDetail(slug, session?.user?.id || null);

    if (!franchise) {
        notFound();
    }

    return <FranchiseDetailClient franchise={franchise} />;
}
