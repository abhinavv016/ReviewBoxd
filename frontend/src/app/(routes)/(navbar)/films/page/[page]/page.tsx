import { redirect } from "next/navigation";

export default async function FilmsPageRedirect({
    params,
}: {
    params: Promise<{ page: string }>;
}) {
    const { page } = await params;
    redirect(`/movies?page=${parseInt(page, 10) || 1}`);
}
