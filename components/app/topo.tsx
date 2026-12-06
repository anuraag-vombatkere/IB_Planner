/** Wavy topographic contour lines for forest-green surfaces. */
export function Topo({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 400 400" preserveAspectRatio="none" className={className} fill="none" stroke="#fff" strokeOpacity="0.1" strokeWidth="1.5">
      {Array.from({ length: 13 }, (_, i) => {
        const y = i * 36 - 20;
        return <path key={i} d={`M-10 ${y} C 70 ${y - 46 + i * 3}, 130 ${y + 54}, 210 ${y + 8} S 340 ${y - 40}, 410 ${y + 26 - i * 2}`} />;
      })}
    </svg>
  );
}
