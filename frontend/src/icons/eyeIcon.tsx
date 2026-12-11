"use client"
import { useState } from "react";
import { IoEyeSharp } from "react-icons/io5";

interface EyeIconProps{
    color?: string;
    size?: string;
    activeColor?: string;
}

export default function EyeIcon({ color = "text-[#D4AF37]", size = "text-5xl" , activeColor = "text-[#F59E0B]"}: EyeIconProps){
    const[active, setActive] = useState(false);
    
    return <IoEyeSharp 
    onClick={() => setActive(!active)}
    className={`${size} cursor-pointer transition ${
        active ? activeColor : color
    }`}
    />
}