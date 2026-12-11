import fetchComp from "../../lib/fetchDetails";

interface CastMember {
    name?: string;
}

export default async function Cast({ params }: { params: { media_type: string; id: string } }) {
    const result = await fetchComp(params);
    const cast: CastMember[] = Array.isArray(result.data?.crew?.cast) ? result.data.crew.cast : [];

    return cast
        .slice(0, 50)
        .map((actor) => actor.name)
        .filter((name): name is string => Boolean(name));
}
