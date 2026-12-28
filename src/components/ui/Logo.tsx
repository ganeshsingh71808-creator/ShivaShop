interface LogoProps {
  inverted?: boolean;
}

export function Logo({ inverted = false }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="28"
          height="28"
          rx="7"
          fill={inverted ? '#EAB308' : '#143A28'}
        />
        <path
          d="M8.5 15.5C8.5 11.8 11.5 8.5 16.5 8.2C18.5 8.1 19.8 8.3 19.8 8.3C19.8 8.3 20.1 11.8 18.6 15.1C17.2 18.2 14.3 19.8 11.3 19.6C9.6 19.5 8.5 17.8 8.5 15.5Z"
          fill={inverted ? '#143A28' : '#F9FAF8'}
        />
        <path
          d="M10.2 18.6C12.2 15.8 14.5 13.7 17.4 11.9"
          stroke={inverted ? '#EAB308' : '#EAB308'}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-display text-lg font-bold tracking-tight ${
          inverted ? 'text-white' : 'text-brand-900'
        }`}
      >
        SHIVA SHOP
      </span>
    </span>
  );
}
