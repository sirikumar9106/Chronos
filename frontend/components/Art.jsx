// Glossy objects drawn in SVG, one per card.
const SHAPES = {
  activity: (fill) => (
    <g transform="rotate(12 50 48)">
      <rect x="29" y="8" width="42" height="80" rx="11" fill={fill} />
      <rect x="34" y="15" width="32" height="64" rx="6" fill="#171140" opacity=".75" />
      <path d="M39 62l8-12 7 6 8-18" fill="none" stroke="#3ce0d0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  cardio: (fill) => (
    <>
      <path d="M50 88C22 68 8 52 8 34 8 21 18 12 30 12c9 0 16 5 20 12 4-7 11-12 20-12 12 0 22 9 22 22 0 18-14 34-42 54z" fill={fill} />
      <path d="M14 46h19l8-14 11 30 9-19 4 3h21" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  gym: (fill) => (
    <g transform="rotate(-28 50 50)">
      <rect x="22" y="43" width="56" height="14" rx="7" fill="#dfe0f5" />
      <rect x="6" y="30" width="13" height="40" rx="6" fill={fill} />
      <rect x="19" y="18" width="15" height="64" rx="6" fill={fill} />
      <rect x="66" y="18" width="15" height="64" rx="6" fill={fill} />
      <rect x="81" y="30" width="13" height="40" rx="6" fill={fill} />
    </g>
  ),
  calories: (fill) => (
    <>
      <path d="M52 6c4 20 30 28 30 54a32 32 0 0 1-64 0c0-14 8-22 14-28 0 9 4 14 9 15-4-17 2-31 11-41z" fill={fill} />
      <path d="M50 50c3 11 15 14 15 27a15 15 0 0 1-30 0c0-12 11-15 15-27z" fill="#ffe9b8" />
    </>
  ),
};

export default function Art({ domain }) {
  const id = `art-${domain.id}`;
  return (
    <svg className="art" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx=".32" cy=".22" r=".95">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".3" stopColor={domain.color} />
          <stop offset="1" stopColor={domain.glow} />
        </radialGradient>
      </defs>
      {SHAPES[domain.id](`url(#${id})`)}
    </svg>
  );
}
