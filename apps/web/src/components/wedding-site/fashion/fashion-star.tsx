/** Чотирипроменева зірочка з макета «Фешенабельний». Колір — через currentColor. */
export function FashionStar({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      focusable="false"
    >
      <path
        d="M9 0.5L10.2 7.8L17.5 9L10.2 10.2L9 17.5L7.8 10.2L0.5 9L7.8 7.8L9 0.5Z"
        fill="currentColor"
      />
    </svg>
  );
}
