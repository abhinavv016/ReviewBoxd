import fetchComp from "../../lib/fetchDetails";

interface NamedEntity {
    name?: string;
    english_name?: string;
}

export default async function Details({ params }: { params: { media_type: string; id: string } }) {
    const result = await fetchComp(params);
    const details = result.data?.details || {};

    const studio: string[] = (details.production_companies || [])
        .map((c: NamedEntity) => c.name)
        .filter((v: unknown): v is string => typeof v === "string" && v.length > 0);
    const country: string[] = (details.production_countries || [])
        .map((c: NamedEntity) => c.name)
        .filter((v: unknown): v is string => typeof v === "string" && v.length > 0);
    const spoken_language: string[] = (details.spoken_languages || [])
        .map((l: NamedEntity) => l.english_name)
        .filter((v: unknown): v is string => typeof v === "string" && v.length > 0);
    const genres: string[] = (details.genres || [])
        .map((g: NamedEntity) => g.name)
        .filter((v: unknown): v is string => typeof v === "string" && v.length > 0);

    return { studio, country, spoken_language, genres };
}
