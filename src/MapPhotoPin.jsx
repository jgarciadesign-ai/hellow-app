import { useId } from 'react';
import { User } from 'lucide-react';

export default function MapPhotoPin({ photo, crop, red, self, glow = 'none' }) {
  const glass = useId();
  return (
    <span aria-hidden="true" className={`relative block h-[60px] w-[44px] origin-bottom drop-shadow-[0_3px_4px_rgba(0,0,0,.45)] ${red ? 'text-[#EF1E5A]' : 'text-[#6965F7]'}`}>
      <span className="map-pin-glow" data-glow={glow} />
      <svg viewBox="0 0 44 60" className="absolute inset-0 size-full">
        {self && <defs>
          <linearGradient id={`${glass}-glass`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#FDE2DD" stopOpacity=".6" />
            <stop offset=".35" stopColor="#BA184B" stopOpacity=".2" />
            <stop offset=".7" stopColor="#262443" stopOpacity=".75" />
            <stop offset="1" stopColor="#3B58E3" stopOpacity=".65" />
          </linearGradient>
          <linearGradient id={`${glass}-rim`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#FFF6DE" />
            <stop offset=".24" stopColor="#FFFFFF" />
            <stop offset=".48" stopColor="#F34380" />
            <stop offset=".69" stopColor="#616CFC" />
            <stop offset=".85" stopColor="#DAFAFF" />
            <stop offset="1" stopColor="#6366FF" />
          </linearGradient>
        </defs>}
        <path d="M22 1.5C10.7 1.5 1.5 10.7 1.5 22c0 13 12.6 25.9 20.5 36.5C29.9 47.9 42.5 35 42.5 22 42.5 10.7 33.3 1.5 22 1.5Z" fill={self ? `url(#${glass}-glass)` : "currentColor"} stroke={self ? `url(#${glass}-rim)` : "white"} strokeWidth={self ? "1.4" : "1.5"} />
        {self && <path d="M5 22C5 10 15 5 22 5c9 0 17 7 17 17 0 9-6 17-17 31" fill="none" stroke="#fff" strokeOpacity=".37" strokeWidth=".55" />}
      </svg>
      <span className={`absolute left-[5px] top-[5px] grid size-[34px] place-items-center overflow-hidden rounded-full bg-[#221c36] text-white ${self ? "border border-white/80" : ""}`}>
        {photo ? <img alt="" src={photo} className="size-full object-cover" style={{
          objectPosition: `${crop?.x ?? 50}% ${crop?.y ?? 25}%`,
          transform: `scale(${crop?.zoom ?? 1})`,
          transformOrigin: `${crop?.x ?? 50}% ${crop?.y ?? 25}%`
        }} /> : <User className="size-4" />}
      </span>
    </span>
  );
}
