'use client'
import UserIcon from "@/icons/UserIcon";
import { useSession } from "next-auth/react";
import Link from "next/link";

export default function Activity() {
    const { data: session } = useSession();

    return (<>
        <div className="flex flex-col px-75 text-white mt-5">
            <div className="flex mt-5 bg-slate-700 p-4 rounded-md w-[850px]">
                    <Link className="flex items-center" href={`/profile/${session?.user?.username}`}>
                        <UserIcon size={20}/>
                        <p className="font-bold ml-3 hover:text-blue-400">{session?.user?.username}</p>
                    </Link>
                <div className="flex ml-15 gap-7 justify-center">
                    <Link className="hover:text-blue-400" href={`/profile/${session?.user?.username}`}>Profile</Link>
                    <Link className="hover:text-blue-400" href={`/films/${session?.user?.username}`}>Films</Link>
                    <Link className="hover:text-blue-400" href={`/series/${session?.user?.username}`}>Series</Link>
                    <Link className="hover:text-blue-400" href={`/diary/${session?.user?.username}`}>Diary</Link>
                    <Link className="hover:text-blue-400" href={`/reviews/${session?.user?.username}`}>Reviews</Link>
                    <Link className="hover:text-blue-400" href={`/watchlist/${session?.user?.username}`}>Watchlist</Link>
                </div>
            </div>
        </div>
    </>)
}