import fetchComp from "../../lib/fetchDetails";
import type { PersonCreditLink } from "./castComp";

interface RawCrewMember {
    id?: number;
    name?: string;
    job?: string;
    profile_path?: string | null;
    popularity?: number;
}

export default async function Crew({
    params,
}: {
    params: { media_type: string; id: string };
}) {
    const result = await fetchComp(params);
    const crew: RawCrewMember[] = Array.isArray(result.data?.crew?.crew)
        ? result.data.crew.crew
        : [];

    const seenDirectors = new Set<string>();
    const directors: PersonCreditLink[] = [];
    for (const person of crew) {
        if (person.job !== "Director" || !person.name) continue;
        const key = person.id ? String(person.id) : person.name;
        if (seenDirectors.has(key)) continue;
        seenDirectors.add(key);
        directors.push({
            ...(typeof person.id === "number" ? { id: person.id } : {}),
            name: person.name,
            job: "Director",
            profile_path: person.profile_path ?? null,
        });
    }

    const sorted = [...crew]
        .slice(0, 100)
        .sort((a, b) => Number(b.popularity ?? 0) - Number(a.popularity ?? 0));

    const crewMap = new Map<string, PersonCreditLink>();
    for (const person of sorted) {
        if (!person.name) continue;
        const key = person.id ? String(person.id) : person.name;
        const existing = crewMap.get(key);
        if (existing) {
            if (person.job && existing.job && !existing.job.includes(person.job)) {
                existing.job = `${existing.job}, ${person.job}`;
            } else if (person.job && !existing.job) {
                existing.job = person.job;
            }
            if (!existing.profile_path && person.profile_path) {
                existing.profile_path = person.profile_path;
            }
            continue;
        }

        crewMap.set(key, {
            ...(typeof person.id === "number" ? { id: person.id } : {}),
            name: person.name,
            ...(person.job ? { job: person.job } : {}),
            profile_path: person.profile_path ?? null,
        });
    }

    return { directors, topCrew: Array.from(crewMap.values()) };
}
