import Link from "next/link";

export default function Shows() {
    return (<>
        <div className="flex flex-col px-75 mt-10 text-[#8898A9] font-medium text-base">
            <div className="flex justify-between">
                <div>SHOWS</div>
                <Link
                    href={"/shows/page/1"}
                    className="font-light text-sm hover:text-blue-400">MORE
                </Link>
            </div>
            <div className="h-px w-full max-w-6xl bg-[#99A9BB] mt-1"></div>
        </div>
    </>)
}