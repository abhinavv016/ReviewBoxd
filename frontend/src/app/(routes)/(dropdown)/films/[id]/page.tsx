import { redirect } from "next/navigation";

export default async function FilmsUserRedirect({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    redirect(`/movie/${encodeURIComponent(id)}`);
}
