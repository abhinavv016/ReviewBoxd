import { FaUserCircle } from "react-icons/fa";

interface UserIconProps {
    size?: number;
    className?: string;
}

export default function UserIcon({ size = 60, className }: UserIconProps) {
    return (
        <div className={className}>
            <FaUserCircle size={size} />
        </div>
    );
}