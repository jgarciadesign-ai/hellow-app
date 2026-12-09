export default function IcebreakerCover({ media, title, fullBleed = false }) {
  if (!media) return null;
  const source = media.type === 'image' ? media.url : media.poster;
  const crop = media.type === 'image' ? media.crop : null;
  return <div className={fullBleed ? "icebreaker-card-canvas" : "relative isolate aspect-[16/10] overflow-hidden rounded-2xl bg-[#16151e]"}>
    {source && <img src={source} alt="" loading="lazy" className="absolute inset-0 size-full object-cover"
      style={crop && { objectPosition: `${crop.x}% ${crop.y}%`, transform: `scale(${crop.zoom})`, transformOrigin: `${crop.x}% ${crop.y}%` }} />}
    {!fullBleed && <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black via-black/55 to-transparent" />}
    {!fullBleed && <div className="absolute inset-x-3 bottom-3 text-white">
      {media.type === 'video' && <span className="text-[10px] font-semibold uppercase tracking-wide">Video</span>}
      <p className="font-semibold">{title}</p>
    </div>}
  </div>;
}
