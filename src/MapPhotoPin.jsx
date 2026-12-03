import { User } from 'lucide-react';

export default function MapPhotoPin({ photo, crop, red, wiggle, self }) {
  return (
    <span aria-hidden="true" className={`relative block h-[60px] w-[44px] origin-bottom drop-shadow-[0_3px_4px_rgba(0,0,0,.45)] ${red ? 'text-[#EF1E5A]' : 'text-[#6965F7]'} ${wiggle ? 'map-pin-wiggle' : ''}`}>
      <svg viewBox="0 0 44 60" className="absolute inset-0 size-full">
        <path d="M22 1.5C10.7 1.5 1.5 10.7 1.5 22c0 13 12.6 25.9 20.5 36.5C29.9 47.9 42.5 35 42.5 22 42.5 10.7 33.3 1.5 22 1.5Z" fill="currentColor" stroke="white" strokeWidth="1.5" />
      </svg>
      <span className="absolute left-[5px] top-[5px] grid size-[34px] place-items-center overflow-hidden rounded-full bg-[#221c36] text-white">
        {photo ? <img alt="" src={photo} className="size-full object-cover" style={{
          objectPosition: `${crop?.x ?? 50}% ${crop?.y ?? 25}%`,
          transform: `scale(${crop?.zoom ?? 1})`,
          transformOrigin: `${crop?.x ?? 50}% ${crop?.y ?? 25}%`
        }} /> : <User className="size-4" />}
      </span>
      {self && <span className="absolute inset-x-0 bottom-[10px] text-center text-[8px] font-bold leading-none text-white">YOU</span>}
    </span>
  );
}
