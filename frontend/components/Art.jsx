// Neon line drawings, one per card, previewing what waits inside each room.
const SHAPES = {
  activity: (
    <>
      <rect x="32" y="9" width="36" height="80" rx="9" />
      <path d="M45 16h10M40 29h20v15H40zM40 52h20M40 59h13M45 81h10" />
    </>
  ),
  cardio: (
    <>
      <circle cx="60" cy="17" r="6" />
      <path d="M56 28 47 53M55 32l10 9 8-6M55 32l-10 6-8-5M47 53l13 12-2 18M47 53l-9 14-14 3" />
    </>
  ),
  gym: (
    <g transform="rotate(-24 50 50)">
      <rect x="20" y="31" width="11" height="38" rx="3" />
      <rect x="69" y="31" width="11" height="38" rx="3" />
      <rect x="11" y="38" width="9" height="24" rx="3" />
      <rect x="80" y="38" width="9" height="24" rx="3" />
      <path d="M31 50h38M40 46v8M47 46v8M53 46v8M60 46v8" />
    </g>
  ),
  calories: <path d="M14 50h72c-2 22-17 34-36 34S16 72 14 50zM39 89h22M38 39c-5-7 5-11 0-19M50 37c-5-7 5-11 0-19M62 39c-5-7 5-11 0-19" />,
};

export default function Art({ domain }) {
  return (
    <svg className="art" viewBox="0 0 100 100" aria-hidden="true">
      {SHAPES[domain.id]}
    </svg>
  );
}
