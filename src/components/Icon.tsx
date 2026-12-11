export type IconName =
  | 'play' | 'pause' | 'next' | 'previous' | 'shuffle' | 'repeat' | 'repeatOne'
  | 'volume' | 'muted' | 'fullscreen' | 'exitFullscreen' | 'devices';

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

const paths: Record<IconName, React.ReactNode> = {
  play: <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor" />,
  pause: <path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor" />,
  next: <path d="M5 6.2v11.6a.8.8 0 0 0 1.25.66L15 12.66a.8.8 0 0 0 0-1.32L6.25 5.54A.8.8 0 0 0 5 6.2zM17 5h2v14h-2z" fill="currentColor" />,
  previous: <path d="M19 6.2v11.6a.8.8 0 0 1-1.25.66L9 12.66a.8.8 0 0 1 0-1.32l8.75-5.8A.8.8 0 0 1 19 6.2zM5 5h2v14H5z" fill="currentColor" />,
  shuffle: <path {...stroke} d="M3 7h3c4.5 0 6.5 10 11 10h4M3 17h3c1.6 0 2.8-1.3 3.8-3M14.2 10C15.2 8.3 16.3 7 18 7h3M18 4l3 3-3 3M18 14l3 3-3 3" />,
  repeat: <path {...stroke} d="M4 11V9a3 3 0 0 1 3-3h13M17 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H4M7 21l-3-3 3-3" />,
  repeatOne: (
    <>
      <path {...stroke} d="M4 11V9a3 3 0 0 1 3-3h13M17 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H4M7 21l-3-3 3-3" />
      <text x="12" y="14.6" fontSize="7.5" fontWeight="800" textAnchor="middle" fill="currentColor">1</text>
    </>
  ),
  volume: (
    <>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
      <path {...stroke} d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  muted: (
    <>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
      <path {...stroke} d="M16 9.5l5 5M21 9.5l-5 5" />
    </>
  ),
  fullscreen: <path {...stroke} d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  exitFullscreen: <path {...stroke} d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />,
  devices: (
    <>
      <rect {...stroke} x="2" y="5" width="13" height="10" rx="1.5" />
      <path {...stroke} d="M1 19h15" />
      <rect {...stroke} x="18" y="8" width="5" height="11" rx="1" />
    </>
  ),
};

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}
