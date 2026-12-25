import type { ReactNode, SVGProps } from 'react';

const iconNodes: Record<string, ReactNode> = {
  telescope: (
    <>
      <path d="m3 14 15-7 2.5 5.5-15 7z" />
      <path d="m14.5 13.5 2 4.5" />
      <path d="m8.5 17.2-2 4.3M6.5 21.5h8" />
      <circle cx="17.5" cy="8.5" r="1.5" />
    </>
  ),
  chat: (
    <>
      <path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 9.8 9.8 0 0 1-4-.9L3 21l1.7-4.5A8.2 8.2 0 0 1 3 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z" />
      <path d="M8 10h8M8 14h5" />
    </>
  ),
  pencil: (
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
      <path d="m15 5 4 4" />
    </>
  ),
  smile: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 14s1.5 2 4 2 4-2 4-2" />
      <path d="M9 9h.01M15 9h.01" />
    </>
  ),
  laugh: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M7.5 13.5c1 3 2.7 4 4.5 4s3.5-1 4.5-4Z" />
      <path d="M8.5 8.5 10 9.7M15.5 8.5 14 9.7" />
    </>
  ),
  sparkles: (
    <>
      <path d="m12 3-1.5 4.5L6 9l4.5 1.5L12 15l1.5-4.5L18 9l-4.5-1.5Z" />
      <path d="m19 15-.8 2.2L16 18l2.2.8L19 21l.8-2.2L22 18l-2.2-.8Z" />
      <path d="m5 14-.7 1.8L2.5 16.5l1.8.7L5 19l.7-1.8 1.8-.7-1.8-.7Z" />
    </>
  ),
  orbit: (
    <>
      <circle cx="12" cy="12" r="2.5" />
      <ellipse cx="12" cy="12" rx="9.5" ry="4.2" transform="rotate(-24 12 12)" />
      <ellipse cx="12" cy="12" rx="9.5" ry="4.2" transform="rotate(36 12 12)" />
    </>
  ),
  fossil: (
    <>
      <path d="M7 4c2 0 2.5 2 5 2s3-2 5-2 3 2.5 3 5-2 3-2 5 2 2.5 2 5-2.5 3-5 3-3-2-6-2-3 2-5 0 1-4 1-6-2-2.5-2-5 2-5 4-5Z" />
      <path d="M9 9c2 2 4 2 6 0M9 15c2-2 4-2 6 0" />
    </>
  ),
  landmark: (
    <>
      <path d="m3 9 9-5 9 5Z" />
      <path d="M5 10h14M6 10v7M10 10v7M14 10v7M18 10v7M4 20h16M3 17h18" />
    </>
  ),
  paw: (
    <>
      <ellipse cx="7" cy="8" rx="2" ry="2.8" transform="rotate(-25 7 8)" />
      <ellipse cx="12" cy="5.5" rx="2" ry="2.8" />
      <ellipse cx="17" cy="8" rx="2" ry="2.8" transform="rotate(25 17 8)" />
      <path d="M7 15.5c0-2.5 2.3-4 5-4s5 1.5 5 4-2 3.5-3.5 3.5c-.8 0-1.1-.5-1.5-.5s-.7.5-1.5.5C9 19 7 18 7 15.5Z" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  utensils: (
    <>
      <path d="M5 3v7a2 2 0 0 0 4 0V3M7 3v18M17 3c-2 2-3 5-3 9h4v9M18 3v9" />
    </>
  ),
  wand: (
    <>
      <path d="m15 4 5 5L8 21l-5-5Z" />
      <path d="m13 6 5 5M6 3v3M4.5 4.5h3M19 15v4M17 17h4M11 2v2M10 3h2" />
    </>
  ),
  calculator: (
    <>
      <rect x="5" y="2.5" width="14" height="19" rx="3" />
      <path d="M8 7h8v3H8zM8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01" />
    </>
  ),
  sigma: (
    <>
      <path d="M18 5H6l6 7-6 7h12" />
    </>
  ),
  puzzle: (
    <>
      <path d="M19 13.5v5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5V8a1.5 1.5 0 0 1 1.5-1.5H11" />
      <path d="M11 6.5a2 2 0 1 1 4 0 2 2 0 1 1 4 0V11h-2a2 2 0 1 0 0 4h2v1.5" />
    </>
  ),
  book: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11a2 2 0 0 1 2 2v15a2 2 0 0 0-2-2H6.5A2.5 2.5 0 0 1 4 15.5Z" />
      <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13a2 2 0 0 0-2 2v15a2 2 0 0 1 2-2h4.5a2.5 2.5 0 0 0 2.5-2.5Z" />
    </>
  ),
  bulb: (
    <>
      <path d="M9 18h6M10 22h4" />
      <path d="M8.5 15.5C7 14.2 6 12.3 6 10a6 6 0 1 1 12 0c0 2.3-1 4.2-2.5 5.5-.5.4-.5 1-.5 2.5H9c0-1.5 0-2.1-.5-2.5Z" />
    </>
  ),
  heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
  play: <path d="m7 4 13 8-13 8Z" />,
  pause: (
    <>
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="2.5" width="6" height="12" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7" />
    </>
  ),
  micOff: (
    <>
      <path d="m3 3 18 18M9 9v2.5a3 3 0 0 0 5.1 2.1M15 10V5.5a3 3 0 0 0-5.5-1.7" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 10.8 4.8M18.5 11.5a6.5 6.5 0 0 1-.4 2.2M12 18v3.5M8.5 21.5h7" />
    </>
  ),
  send: (
    <>
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" />
    </>
  ),
  install: (
    <>
      <path d="M12 3v12M7.5 10.5 12 15l4.5-4.5" />
      <path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
    </>
  ),
  widget: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </>
  ),
  volume: (
    <>
      <path d="M11 5 6 9H3v6h3l5 4Z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </>
  ),
  volumeOff: (
    <>
      <path d="M11 5 6 9H3v6h3l5 4Z" />
      <path d="m16 9 5 6M21 9l-5 6" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9 7V4h6v3M6.5 7l1 14h9l1-14M10 11v6M14 11v6" />
    </>
  ),
  x: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 6.5" />,
  arrowRight: <path d="M4 12h16M14 6l6 6-6 6" />,
  arrowUpRight: <path d="M7 17 17 7M8 7h9v9" />,
  star: <path d="m12 2.8 2.8 5.7 6.3.9-4.6 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.4l6.2-.9Z" />,
  flame: <path d="M12 22c4 0 7-2.8 7-7 0-3.2-1.9-5.6-4.2-7.4.1 2.1-.7 3.5-2.1 4.2.4-4.2-1.6-7.8-4.9-9.8.3 4.5-2.8 7-2.8 12.2 0 4.8 3 7.8 7 7.8Z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10" width="15" height="11" rx="3" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 4.5 6v5.4c0 4.4 3 8.3 7.5 9.6 4.5-1.3 7.5-5.2 7.5-9.6V6Z" />
      <path d="m8.5 12 2.3 2.3 4.7-5" />
    </>
  ),
  chevronDown: <path d="m6 9 6 6 6-6" />,
  download: (
    <>
      <path d="M12 3v12M7.5 10.5 12 15l4.5-4.5M4 20h16" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 7v5h-5M4 17v-5h5" />
      <path d="M6.1 8.2A7 7 0 0 1 19 12M17.9 15.8A7 7 0 0 1 5 12" />
    </>
  ),
  headphones: (
    <>
      <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
      <rect x="3" y="13" width="4" height="7" rx="2" />
      <rect x="17" y="13" width="4" height="7" rx="2" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.6 2.5 4 5.5 4 9s-1.4 6.5-4 9c-2.6-2.5-4-5.5-4-9s1.4-6.5 4-9Z" />
    </>
  ),
  leaf: (
    <>
      <path d="M20 4C11 4 5 8 5 15c0 2 .6 3.7 1.6 5C10 20 20 16 20 4Z" />
      <path d="M4 21c2-5 6-9 12-12" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  moon: <path d="M20.5 15.5A8.7 8.7 0 0 1 8.5 3.5a8.8 8.8 0 1 0 12 12Z" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  wifi: (
    <>
      <path d="M4 9a13 13 0 0 1 16 0M7 12.5a8.3 8.3 0 0 1 10 0M10 16a3.5 3.5 0 0 1 4 0" />
      <circle cx="12" cy="19" r=".8" fill="currentColor" stroke="none" />
    </>
  ),
  wifiOff: (
    <>
      <path d="m3 3 18 18M9.5 9.5A13 13 0 0 1 20 9M6 12.7a8.5 8.5 0 0 1 2.8-1.5M10 16a3.5 3.5 0 0 1 4 0M18 12.5a8.3 8.3 0 0 0-2.2-1.6" />
    </>
  ),
  monitor: (
    <>
      <rect x="2.5" y="4" width="19" height="13" rx="2.5" />
      <path d="M8 21h8M12 17v4" />
    </>
  ),
  phone: (
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="3" />
      <path d="M10 5h4M11 18.5h2" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0ZM8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 13v5M8 21h8M9 18h6" />
    </>
  ),
  repeat: (
    <>
      <path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" />
    </>
  ),
  stop: <rect x="5" y="5" width="14" height="14" rx="3" />,
  brain: (
    <>
      <path d="M9.5 4A3.5 3.5 0 0 0 6 7.5c0 .5.1 1 .3 1.4A4 4 0 0 0 7 16.5 3.5 3.5 0 0 0 12 19V5a2 2 0 0 0-2.5-1ZM14.5 4A3.5 3.5 0 0 1 18 7.5c0 .5-.1 1-.3 1.4a4 4 0 0 1-.7 7.6A3.5 3.5 0 0 1 12 19" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 9-9M16 7l2 2M13 10l2 2" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  eyeOff: (
    <>
      <path d="m3 3 18 18M10.6 5.7A10.7 10.7 0 0 1 12 5.5c6.4 0 10 6.5 10 6.5a17 17 0 0 1-2.4 3.2M6.3 6.8C3.5 8.8 2 12 2 12s3.6 6.5 10 6.5c1.2 0 2.3-.2 3.3-.6M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 0 0 0 18h1.3a2 2 0 0 0 1.7-3 2 2 0 0 1 1.7-3H19a2 2 0 0 0 2-2c0-5.5-4-10-9-10Z" />
      <path d="M7.5 10h.01M10 6.8h.01M14.5 7h.01M17.2 10.2h.01" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  list: <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </>
  ),
};

export type IconName = keyof typeof iconNodes;

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: string;
  size?: number;
  strokeWidth?: number;
}

export function Icon({ name, size = 20, strokeWidth = 2, className, ...rest }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {iconNodes[name] || iconNodes.sparkles}
    </svg>
  );
}
