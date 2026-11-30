// Капи: капибара-талисман. Настроения: happy, cheer, think, oops, wow.
const star = (cx, cy, r) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

export default function Capybara({ mood = 'happy', size = 120, className = '' }) {
  const closed = mood === 'happy' || mood === 'cheer';
  const shift = mood === 'think' ? [3, -3] : [0, 0];
  const r = mood === 'wow' ? 10 : 8;
  const eyes = closed ? (
    <>
      <path d="M63 80 Q72 69 81 80" className="s-eye" />
      <path d="M119 80 Q128 69 137 80" className="s-eye" />
    </>
  ) : (
    <>
      {[72, 128].map((x) => (
        <g key={x}>
          <circle cx={x + shift[0]} cy={78 + shift[1]} r={r} className="c-eye" />
          <circle cx={x + shift[0] + 3} cy={75 + shift[1]} r="3" className="c-white" />
        </g>
      ))}
      {mood === 'oops' && (<><path d="M62 69 L84 61" className="s-eye" /><path d="M138 69 L116 61" className="s-eye" /></>)}
    </>
  );
  const mouth =
    mood === 'cheer' ? (<><path d="M86 117 Q100 142 114 117 Z" className="c-mouth" /><ellipse cx="100" cy="130" rx="6" ry="4" className="c-tongue" /></>)
    : mood === 'wow' ? <ellipse cx="100" cy="124" rx="8" ry="10" className="c-mouth" />
    : mood === 'oops' ? <path d="M89 126 Q100 114 111 126" className="s-nose" />
    : mood === 'think' ? <path d="M93 122 Q100 119 107 122" className="s-nose" />
    : <path d="M89 118 Q100 131 111 118" className="s-nose" />;

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={`capy ${className}`} aria-hidden="true" focusable="false">
      <ellipse cx="100" cy="188" rx="52" ry="7" fill="rgba(0,0,0,.28)" />
      <circle cx="58" cy="50" r="15" className="c-fur" /><circle cx="58" cy="51" r="7.5" className="c-fur2" />
      <circle cx="142" cy="50" r="15" className="c-fur" /><circle cx="142" cy="51" r="7.5" className="c-fur2" />
      <ellipse cx="100" cy="152" rx="58" ry="38" className="c-fur" />
      <ellipse cx="100" cy="162" rx="33" ry="22" className="c-belly" />
      <ellipse cx="72" cy="185" rx="15" ry="8" className="c-fur2" /><ellipse cx="128" cy="185" rx="15" ry="8" className="c-fur2" />
      {mood === 'cheer' ? (
        <>
          <ellipse cx="44" cy="108" rx="11" ry="19" transform="rotate(-22 44 108)" className="c-fur" />
          <ellipse cx="156" cy="108" rx="11" ry="19" transform="rotate(22 156 108)" className="c-fur" />
        </>
      ) : (
        <>
          <ellipse cx="60" cy="152" rx="11" ry="17" className="c-fur" />
          <ellipse cx="140" cy="152" rx="11" ry="17" className="c-fur" />
        </>
      )}
      <rect x="40" y="38" width="120" height="96" rx="46" className="c-fur" />
      <ellipse cx="100" cy="109" rx="42" ry="27" className="c-belly" />
      <rect x="81" y="90" width="38" height="21" rx="10.5" className="c-nose" />
      <circle cx="92" cy="99" r="2.6" fill="rgba(255,255,255,.3)" /><circle cx="108" cy="99" r="2.6" fill="rgba(255,255,255,.3)" />
      <ellipse cx="55" cy="104" rx="9" ry="6" className="c-cheek" /><ellipse cx="145" cy="104" rx="9" ry="6" className="c-cheek" />
      {eyes}
      {mouth}
      {mood === 'cheer' && (<><polygon points={star(24, 46, 13)} className="c-gold" /><polygon points={star(178, 38, 10)} className="c-gold" /><polygon points={star(172, 92, 7)} className="c-gold" /></>)}
      {mood === 'wow' && (<><polygon points={star(30, 42, 9)} className="c-gold" /><polygon points={star(172, 40, 9)} className="c-gold" /></>)}
      {mood === 'think' && <text x="156" y="44" fontSize="36" fontWeight="800" className="c-gold">?</text>}
      {mood === 'oops' && <path d="M158 46 Q167 60 158 67 Q149 60 158 46 Z" className="c-blue" />}
    </svg>
  );
}
