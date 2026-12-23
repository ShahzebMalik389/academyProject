type AcademyLogoProps = {
  className?: string;
};

export default function AcademyLogo({ className = 'h-12 w-12' }: AcademyLogoProps) {
  return (
    <svg
      viewBox="0 0 140 140"
      className={className}
      role="img"
      aria-label="Muslim English Language and Computer Academy MELCA logo"
    >
      <title>MELCA</title>
      <circle cx="70" cy="66" r="64" fill="#27126d" />
      <circle cx="70" cy="62" r="48" fill="#d2cf52" />
      <path
        d="M70 34 103 47 96 86c-3 18-14 28-26 33-12-5-23-15-26-33l-7-39 33-13Z"
        fill="#0f3f5d"
        stroke="#082b46"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M52 85c-9-8-10-22 0-31M88 85c9-8 10-22 0-31"
        fill="none"
        stroke="#d8c475"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="70" cy="51" r="10" fill="#c6b05e" stroke="#867242" strokeWidth="2" />
      <path
        d="M53 69c7-4 12-4 17 0v23c-5-4-11-5-17-2V69Zm17 0c5-4 10-4 17 0v21c-6-3-12-2-17 2V69Z"
        fill="#f1e7a2"
        stroke="#665a35"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M57 75h9M57 81h9M74 75h9M74 81h9" stroke="#665a35" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M10 101h120l-13 14 13 15H10l13-15-13-14Z" fill="#28116c" />
      <text
        x="70"
        y="122"
        textAnchor="middle"
        fontSize="24"
        fontWeight="900"
        letterSpacing="2"
        fill="#ffffff"
        fontFamily="Arial, Helvetica, sans-serif"
      >
        MELCA
      </text>
    </svg>
  );
}