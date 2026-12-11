import { PiDotsThreeCircleFill } from "react-icons/pi";

export default function OptionsIcons({ size = 24 }: { size?: number }) {
    return (
        <div className="flex items-center justify-center">
            <PiDotsThreeCircleFill size={size} />
        </div>
    );
}