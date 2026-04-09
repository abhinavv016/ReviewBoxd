import Activity from "@/components/profileDropdown/ActivityBar";

export default function Diary(){
    return (<>
        <Activity/>
        <div className="mt-5 px-75">
            <div className="flex flex-col p-4 w-[850px]"></div>
            <div className="text-[#8898A9] text-base font-medium">DIARY</div>
            <div className="h-px w-full max-w-[1440px] bg-[#99A9BB]"></div>
            
        </div>
    </>)
}