/** Набор простых SVG-иконок интерфейса. */
const PATHS: Record<string, string> = {
  car: 'M5 17h14M6 17l1.5-5A2 2 0 0 1 9.4 10.5h5.2a2 2 0 0 1 1.9 1.5L18 17M5 17v2h2v-2m10 0v2h2v-2M8 14.5h.01M16 14.5h.01',
  journal: 'M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7zM7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2M10 9h6M10 13h6',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  tag: 'M3 12V4h8l9 9-8 8zM7.5 7.5h.01',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  logout: 'M15 17l5-5-5-5M20 12H9M12 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7',
  plus: 'M12 5v14M5 12h14',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
  check: 'M5 12l5 5L20 7',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
  back: 'M15 18l-6-6 6-6',
};

export function Icon({
  name,
  size = 18,
  filled = false,
}: {
  name: keyof typeof PATHS | string;
  size?: number;
  filled?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
