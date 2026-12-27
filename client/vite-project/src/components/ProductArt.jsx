const themes = {
  skincare: ['bg-[#e4ebe0] text-[#425934]', 'water_drop'],
  haircare: ['bg-[#f5e7d4] text-[#81552c]', 'spa'],
  beardcare: ['bg-[#dce9e9] text-[#345459]', 'brush']
};

export default function ProductArt({ product, compact }) {
  const [tone, icon] = themes[product.category];
  return (
    <div aria-hidden="true" className={tone + ' flex flex-col justify-center items-center gap-4 ' +
      (compact ? 'h-full' : 'aspect-[5/3] rounded-3xl')}>
      <span className="material-symbols-outlined" style={{ fontSize: compact ? 28 : 58 }}>{icon}</span>
      {!compact && <span className="uppercase tracking-[0.24em] text-xs font-semibold">{product.category}</span>}
    </div>
  );
}
