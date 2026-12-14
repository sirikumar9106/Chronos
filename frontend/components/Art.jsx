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
  gym: <path d="M36 86a25 25 0 1 1 28 0zM39 51c-4-26 26-26 22 0M43 86h14" />,
  calories: <path d="M14 50h72c-2 22-17 34-36 34S16 72 14 50zM39 89h22M38 39c-5-7 5-11 0-19M50 37c-5-7 5-11 0-19M62 39c-5-7 5-11 0-19" />,
};

export default function Art({ domain }) {
  return (
    <svg className="art" viewBox="0 0 100 100" aria-hidden="true">
      {SHAPES[domain.id]}
    </svg>
  );
}
