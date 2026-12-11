import fetchComp from "../../lib/fetchDetails";

interface CrewMember {
    name?: string;
    job?: string;
    popularity?: number;
}

export default async function Crew({ params }: { params: { media_type: string; id: string } }) {
    const result = await fetchComp(params);
    const crew: CrewMember[] = Array.isArray(result.data?.crew?.crew) ? result.data.crew.crew : [];

    const directors = crew
        .filter((person) => person.job === "Director" && Boolean(person.name))
        .map((person) => person.name as string)
        .join(", ");

    const seen = new Set<string>();
    const topCrew = [...crew]
        .slice(0, 50)
        .sort((a, b) => Number(b.popularity ?? 0) - Number(a.popularity ?? 0))
        .map((person) => person.name)
        .filter((name): name is string => {
            if (!name || seen.has(name)) return false;
            seen.add(name);
            return true;
        });

    return { directors, topCrew };
}
