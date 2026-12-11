import Image from "next/image";
import Link from "next/link";
import { getTmdbImageUrl, isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

interface CatalogItem {
    id: number;
    poster_path: string | null;
    title?: string;
    name?: string;
}

interface CatalogGridPageProps {
    title: string;
    mediaType: "movie" | "tv";
    endpointPrefix: string;
    basePath: string;
    page: number;
}

async function fetchCatalogPage(endpointPrefix: string, page: number) {
    const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";
    const res = await fetch(`${backendUrl}${endpointPrefix}/${page}`, {
        next: { revalidate: 300 },
    });

    if (!res.ok) {
        throw new Error(`Failed to fetch ${endpointPrefix}/${page}`);
    }

    return res.json();
}

export default async function CatalogGridPage({
    title,
    mediaType,
    endpointPrefix,
    basePath,
    page,
}: CatalogGridPageProps) {
    const data = await fetchCatalogPage(endpointPrefix, page);
    const items: CatalogItem[] = (data.movies || data.shows || []).slice(0, 40);

    const nextPage = page + 1;
    const prevPage = page > 1 ? page - 1 : 1;

    return (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 md:px-8 pb-12">
            <div className="flex flex-col mt-8 sm:mt-12 font-medium">
                <div className="flex justify-between items-center">
                    <h1 className="text-[#F5F2EB] text-base sm:text-lg font-bold tracking-wider uppercase">
                        {title}
                    </h1>
                    <div className="text-xs sm:text-sm text-[#A19B8F]">Page {page}</div>
                </div>
                <div className="h-px w-full bg-[#D4AF37]/20 mt-2"></div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5 sm:gap-3 mt-6">
                {items.map((item, index) => {
                    const label = item.title || item.name || "Untitled";
                    const posterSrc = getTmdbImageUrl(item.poster_path, "w342");

                    return (
                        <Link key={item.id} href={`/content/${mediaType}/${item.id}`}>
                            <div className="relative w-full aspect-[2/3] rounded-md border-2 border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] cursor-pointer transition-all hover:scale-105">
                                {posterSrc ? (
                                    <Image
                                        src={posterSrc}
                                        alt={label}
                                        fill
                                        sizes="(max-width: 640px) 45vw, (max-width: 1024px) 16vw, 12vw"
                                        priority={index < 8}
                                        loading={index < 8 ? undefined : "lazy"}
                                        placeholder="blur"
                                        blurDataURL={POSTER_BLUR_DATA_URL}
                                        unoptimized={!isTmdbUrl(posterSrc)}
                                        className="object-cover rounded-sm"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-[#A19B8F]">
                                        {label}
                                    </div>
                                )}
                            </div>
                        </Link>
                    );
                })}
            </div>

            <div className="flex justify-between items-center mt-8 sm:mt-10">
                <Link
                    href={`${basePath}?page=${prevPage}`}
                    className={`bg-[#1B1F2A] text-[#F5F2EB] border border-[#D4AF37]/30 rounded-md px-4 py-2 font-medium text-xs sm:text-sm hover:bg-[#D4AF37] hover:text-[#0A0B0F] transition ${
                        page === 1 ? "opacity-50 pointer-events-none" : ""
                    }`}
                >
                    ← Previous
                </Link>

                <span className="text-xs sm:text-sm text-[#A19B8F]">Page {page}</span>

                <Link
                    href={`${basePath}?page=${nextPage}`}
                    className="bg-[#1B1F2A] text-[#F5F2EB] border border-[#D4AF37]/30 rounded-md px-4 py-2 font-medium text-xs sm:text-sm hover:bg-[#D4AF37] hover:text-[#0A0B0F] transition"
                >
                    Next →
                </Link>
            </div>
        </div>
    );
}
