// An open ring (the C, and a clock dial) with a drop circling inside it.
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
        <path className="logo-hand" d="M24 12c3 4.2 4.6 6.6 4.6 8.8a4.6 4.6 0 0 1-9.2 0c0-2.2 1.6-4.6 4.6-8.8z" fill="#f3f1ff" />
        <circle cx="24" cy="24" r="2.5" fill="#f3f1ff" />
      </svg>
      <span className="wordmark">Chronos</span>
    </span>
  );
}
