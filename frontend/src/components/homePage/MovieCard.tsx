import PosterCard from "./PosterCard";

interface MovieProps {
    id: number;
    title?: string;
    poster_path: string | null;
    media_type: string;
}

export default function FetchMovieCard({
    movie,
    priority = false,
}: {
    movie: MovieProps;
    priority?: boolean;
}) {
    if (!movie || !movie.title) return null;

    return (
        <PosterCard
            id={movie.id}
            title={movie.title}
            posterPath={movie.poster_path}
            mediaType="movie"
            priority={priority}
        />
    );
}
