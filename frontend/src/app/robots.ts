import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            {
                userAgent: "*",
                allow: ["/", "/movies", "/series", "/popular/", "/content/movie/", "/content/tv/"],
                disallow: [
                    "/content/*/*/similar",
                    "/content/*/*/cast",
                    "/content/*/*/crew",
                    "/content/*/*/reviews",
                    "/person/",
                    "/network/",
                    "/search/",
                    "/ask-ai",
                    "/settings",
                    "/diary/",
                    "/watchlist/",
                    "/reviews/",
                    "/profile/",
                    "/movie/",
                    "/series/",
                    "/films/",
                    "/api/",
                ],
            },
        ],
    };
}
