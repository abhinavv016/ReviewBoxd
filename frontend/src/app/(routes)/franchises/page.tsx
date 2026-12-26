import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getFranchiseOverview } from "@/lib/franchiseData";
import FranchisesGridClient from "@/components/franchises/FranchisesGridClient";

export default async function FranchisesPage() {
    const session = await getServerSession(authOptions);
    const franchises = await getFranchiseOverview(session?.user?.id || null);

    return (
        <FranchisesGridClient
            franchises={franchises}
            isLoggedIn={Boolean(session?.user?.id)}
        />
    );
}
