import { redirect } from "next/navigation";

export default async function ShowsPageRedirect({
    params,
}: {
    params: Promise<{ page: string }>;
}) {
    const { page } = await params;
    redirect(`/series?page=${parseInt(page, 10) || 1}`);
}
