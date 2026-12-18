import { notFound } from "next/navigation";
import NetworkContentClient from "@/components/network/NetworkContentClient";
import { fetchNetworkShows } from "@/lib/fetchNetwork";

export const revalidate = 43200;
export const dynamicParams = true;

export function generateStaticParams() {
    return [];
}

export default async function NetworkPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;

    if (!/^\d+$/.test(id)) {
        notFound();
    }

    const data = await fetchNetworkShows(id);
    if (!data || !data.network) {
        notFound();
    }

    return <NetworkContentClient network={data.network} shows={data.shows} />;
}
