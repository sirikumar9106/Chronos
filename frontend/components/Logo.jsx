// An open ring (the C, and a clock dial) with a clock needle sweeping inside it.
export default function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 48 48" width="42" height="42" aria-hidden="true">
        <defs>
          <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3ce0d0" />
            <stop offset=".5" stopColor="#8f74ff" />
            <stop offset="1" stopColor="#ff6b8a" />
          </linearGradient>
        </defs>
        <path d="M37.4 11.3A18 18 0 1 0 37.4 36.7" fill="none" stroke="url(#logo-g)" strokeWidth="7" strokeLinecap="round" />
        <path className="logo-hand" d="M24 10.5 25.7 24 25 29.5h-2L22.3 24Z" fill="#f3f1ff" />
        <circle cx="24" cy="24" r="3" fill="#f3f1ff" />
        <circle cx="24" cy="24" r="1.2" fill="#141033" />
      </svg>
      <span className="wordmark">Chronos</span>
    </span>
  );
}
