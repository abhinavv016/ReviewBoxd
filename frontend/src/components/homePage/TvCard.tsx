import PosterCard from "./PosterCard";

interface TvProps {
    id: number;
    name?: string;
    poster_path: string | null;
    media_type: string;
}

export default function FetchTvCard({
    tv,
    priority = false,
}: {
    tv: TvProps;
    priority?: boolean;
}) {
    if (!tv || !tv.name) return null;

    return (
        <PosterCard
            id={tv.id}
            title={tv.name}
            posterPath={tv.poster_path}
            mediaType="tv"
            priority={priority}
        />
    );
}
