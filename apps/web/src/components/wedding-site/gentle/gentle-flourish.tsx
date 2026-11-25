/** Завитки з макета Figma «Ніжний» (flourish-swash / flourish-curl / flourish-divider). Колір — через currentColor. */

type Props = {
  className?: string;
};

const SVG_PROPS = {
  fill: "none",
  xmlns: "http://www.w3.org/2000/svg",
  "aria-hidden": true,
  focusable: false,
} as const;

/** Довга хвиля з петлею: під іменами та під заголовками. */
export function GentleSwash({ className }: Props) {
  return (
    <svg className={className} viewBox="0 0 460 62" {...SVG_PROPS}>
      <path
        d="M5.30859 35.3842C70.7701 56.615 159.232 53.0765 221.155 35.3842C256.539 24.7688 265.386 8.84573 251.232 7.0765C235.309 5.30727 231.77 30.0765 261.847 37.1534C318.462 49.538 389.232 31.8457 454.693 19.4611"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Завиток-«равлик» у куті секції. */
export function GentleCurl({ className }: Props) {
  return (
    <svg className={className} viewBox="0 0 150 113" {...SVG_PROPS}>
      <path
        d="M9.375 103.126C9.375 56.2508 37.5 18.7508 84.375 13.1258C121.875 9.37582 140.625 37.5008 120 52.5008C103.125 63.7508 84.375 48.7508 95.625 35.6258C105 26.2508 120 31.8758 116.25 41.2508"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M9.375 103.125C37.5 105.938 84.375 101.25 140.625 105"
        stroke="currentColor"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Симетричний розділювач з двома петлями. */
export function GentleDivider({ className }: Props) {
  return (
    <svg className={className} viewBox="0 0 260 40" {...SVG_PROPS}>
      <path
        d="M130 24.0003C136 12.0003 150 6.00031 160 12.0003C170 18.0003 166 32.0003 155 31.0003C144 30.0003 146 14.0003 162 12.0003C190 8.00031 220 24.0003 252 18.0003C258 17.0003 259 11.0003 254 11.0003"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M130 24.0003C124 12.0003 110 6.00031 100 12.0003C90 18.0003 94 32.0003 105 31.0003C116 30.0003 114 14.0003 98 12.0003C70 8.00031 40 24.0003 8 18.0003C2 17.0003 1 11.0003 6 11.0003"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <circle cx="130" cy="24" r="2.2" fill="currentColor" />
    </svg>
  );
}
