import { notFound } from "next/navigation";
import PersonFilmographyClient from "@/components/person/PersonFilmographyClient";
import { fetchPersonFilmography, type PersonRole } from "@/lib/fetchPerson";

export const revalidate = 43200;
export const dynamicParams = true;

export function generateStaticParams() {
    return [];
}

const VALID_ROLES = new Set<PersonRole>(["director", "actor", "crew"]);

export default async function PersonPage({
    params,
}: {
    params: Promise<{ role: string; id: string }>;
}) {
    const { role, id } = await params;

    if (!VALID_ROLES.has(role as PersonRole) || !/^\d+$/.test(id)) {
        notFound();
    }

    const data = await fetchPersonFilmography(id, role as PersonRole);
    if (!data || !data.person) {
        notFound();
    }

    return (
        <PersonFilmographyClient
            person={data.person}
            role={data.role}
            credits={data.credits}
        />
    );
}
