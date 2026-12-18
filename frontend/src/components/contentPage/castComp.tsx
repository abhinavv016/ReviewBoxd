import fetchComp from "../../lib/fetchDetails";

interface RawCastMember {
    id?: number;
    name?: string;
    character?: string;
    profile_path?: string | null;
}

export interface PersonCreditLink {
    id?: number;
    name: string;
    character?: string;
    job?: string;
    profile_path?: string | null;
}

export default async function Cast({
    params,
}: {
    params: { media_type: string; id: string };
}): Promise<PersonCreditLink[]> {
    const result = await fetchComp(params);
    const cast: RawCastMember[] = Array.isArray(result.data?.crew?.cast)
        ? result.data.crew.cast
        : [];

    const seen = new Set<string>();
    const list: PersonCreditLink[] = [];

    for (const actor of cast.slice(0, 100)) {
        if (!actor.name) continue;
        const key = actor.id ? String(actor.id) : actor.name;
        if (seen.has(key)) continue;
        seen.add(key);
        list.push({
            ...(typeof actor.id === "number" ? { id: actor.id } : {}),
            name: actor.name,
            ...(actor.character ? { character: actor.character } : {}),
            profile_path: actor.profile_path ?? null,
        });
    }

    return list;
}
