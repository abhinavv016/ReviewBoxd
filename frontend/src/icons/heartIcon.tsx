"use client"
import { useState } from "react";
import { FaHeart } from "react-icons/fa";

interface HeartIconProps{
    color?: string;
    size?: string;
    activeColor?: string;
}
export default function HeartIcon({ color = "text-[#D4AF37]", size = "text-5xl", activeColor = "text-[#E11D48]" }: HeartIconProps){
    const[active, setActive] = useState(false);
    return <FaHeart
    onClick={() => setActive(!active)}
    className={`${size} cursor-pointer transition ${
        active ? activeColor : color
    }`}/>
}