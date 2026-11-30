import {useId} from 'react';
import type {CheckmarkPreset, CheckmarkShape} from '../types';

const PALETTES: Array<{
  label: string;
  primary: string;
  secondary: string;
  glow: string;
  check: string;
  ring: string;
}> = [
  {
    label: 'Imperial Gold',
    primary: '#fde047',
    secondary: '#d97706',
    glow: 'rgba(251, 191, 36, 0.85)',
    check: '#1c1204',
    ring: '#fef08a',
  },
  {
    label: 'Sapphire Azure',
    primary: '#38bdf8',
    secondary: '#1d4ed8',
    glow: 'rgba(56, 189, 248, 0.85)',
    check: '#ffffff',
    ring: '#bae6fd',
  },
  {
    label: 'Emerald Sovereign',
    primary: '#34d399',
    secondary: '#047857',
    glow: 'rgba(52, 211, 153, 0.85)',
    check: '#022c22',
    ring: '#a7f3d0',
  },
  {
    label: 'Amethyst Royal',
    primary: '#c084fc',
    secondary: '#6d28d9',
    glow: 'rgba(192, 132, 252, 0.85)',
    check: '#ffffff',
    ring: '#e9d5ff',
  },
  {
    label: 'Ruby Crimson',
    primary: '#fb7185',
    secondary: '#be123c',
    glow: 'rgba(251, 113, 133, 0.85)',
    check: '#ffffff',
    ring: '#fecdd3',
  },
  {
    label: 'Platinum Diamond',
    primary: '#f8fafc',
    secondary: '#94a3b8',
    glow: 'rgba(226, 232, 240, 0.85)',
    check: '#0f172a',
    ring: '#ffffff',
  },
  {
    label: 'Solar Amber',
    primary: '#fb923c',
    secondary: '#c2410c',
    glow: 'rgba(251, 146, 60, 0.85)',
    check: '#ffffff',
    ring: '#fed7aa',
  },
  {
    label: 'Cyan Lumina',
    primary: '#22d3ee',
    secondary: '#0e7490',
    glow: 'rgba(34, 211, 238, 0.88)',
    check: '#042f2e',
    ring: '#a5f3fc',
  },
  {
    label: 'Rose Gold',
    primary: '#f9a8d4',
    secondary: '#be185d',
    glow: 'rgba(244, 114, 182, 0.82)',
    check: '#ffffff',
    ring: '#fbcfe8',
  },
];

const SHAPES: Array<{shape: CheckmarkShape; suffix: string}> = [
  {shape: 'scallop', suffix: 'Seal'},
  {shape: 'hexagon', suffix: 'Hex'},
  {shape: 'shield', suffix: 'Shield'},
  {shape: 'diamond', suffix: 'Prism'},
  {shape: 'crown', suffix: 'Crown'},
  {shape: 'octagon', suffix: 'Octa'},
  {shape: 'starburst', suffix: 'Nova'},
  {shape: 'lotus', suffix: 'Lotus'},
  {shape: 'circle', suffix: 'Halo'},
];

export const CHECKMARK_PRESETS: CheckmarkPreset[] = Array.from({length: 45}, (_, idx) => {
  const id = idx + 1;
  const palette = PALETTES[idx % PALETTES.length];
  const shapeInfo = SHAPES[Math.floor(idx / PALETTES.length) % SHAPES.length];
  return {
    id,
    name: `${palette.label} ${shapeInfo.suffix}`,
    shape: shapeInfo.shape,
    primaryColor: palette.primary,
    secondaryColor: palette.secondary,
    glowColor: palette.glow,
    checkColor: palette.check,
    ringColor: palette.ring,
  };
});

export function getCheckmarkPreset(id: number): CheckmarkPreset {
  return CHECKMARK_PRESETS.find((item) => item.id === id) ?? CHECKMARK_PRESETS[0];
}

function renderShapePath(shape: CheckmarkShape): string {
  switch (shape) {
    case 'scallop':
      return 'M12 1.4l2.2 1.8 2.8-.4 1.2 2.6 2.7 1-.2 2.8 1.9 2.1-1.6 2.3.5 2.8-2.5 1.3-.9 2.7-2.8-.1-2.1 2-2.4-1.5-2.7.7-1.4-2.4-2.8-.7.1-2.8-2-2 1.4-2.5-.6-2.7 2.5-1.4.8-2.7 2.8.1L12 1.4z';
    case 'hexagon':
      return 'M12 1.6L21 6.8v10.4L12 22.4 3 17.2V6.8L12 1.6z';
    case 'shield':
      return 'M12 1.8l8.2 3.3v6.2c0 5.1-3.5 9.6-8.2 11.1-4.7-1.5-8.2-6-8.2-11.1V5.1L12 1.8z';
    case 'diamond':
      return 'M12 1.5l9.8 10.5L12 22.5 2.2 12 12 1.5z';
    case 'octagon':
      return 'M8.1 2.2h7.8l5.9 5.9v7.8l-5.9 5.9H8.1l-5.9-5.9V8.1l5.9-5.9z';
    case 'starburst':
      return 'M12 1.2l2.6 4.1 4.8-.9-1.1 4.7 4 2.9-4 2.9 1.1 4.7-4.8-.9L12 22.8l-2.6-4.1-4.8.9 1.1-4.7-4-2.9 4-2.9-1.1-4.7 4.8.9L12 1.2z';
    case 'crown':
      return 'M12 1.6l3.2 3.1 4.5-.8.8 4.5 3.1 3.2-2.4 3.8 1.2 4.3-4.3 1.2-3.1 2.1-3.1-2.1-4.3-1.2 1.2-4.3-2.4-3.8 3.1-3.2.8-4.5 4.5.8L12 1.6z';
    case 'lotus':
      return 'M12 1.5c2.1 2.4 3.4 4.1 5.8 3.7 1.1 2.1 2.5 3.4 4.6 4.6-.4 2.4 1.2 4.2.5 6.4-2.1 1.1-3.3 2.5-3.8 4.8-2.3-.1-4.4.8-7.1 1.6-2.7-.8-4.8-1.7-7.1-1.6-.5-2.3-1.7-3.7-3.8-4.8-.7-2.2.9-4 .5-6.4 2.1-1.2 3.5-2.5 4.6-4.6 2.4.4 3.7-1.3 5.8-3.7z';
    case 'circle':
    default:
      return 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20z';
  }
}

interface PremiumCheckmarkProps {
  id: number;
  size?: number;
  className?: string;
}

export function PremiumCheckmark({id, size = 20, className = ''}: PremiumCheckmarkProps) {
  const uid = useId().replace(/:/g, '');
  const preset = getCheckmarkPreset(id);
  const gradId = `cm-grad-${uid}`;
  const highlightId = `cm-hl-${uid}`;
  const shapePath = renderShapePath(preset.shape);

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center align-middle ${className}`}
      style={{
        width: size,
        height: size,
        filter: `drop-shadow(0 0 6px ${preset.glowColor})`,
      }}
      title={preset.name}
      aria-label={preset.name}
    >
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
      >
        <defs>
          <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={preset.primaryColor} />
            <stop offset="100%" stopColor={preset.secondaryColor} />
          </linearGradient>
          <linearGradient id={highlightId} x1="12" y1="2" x2="12" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d={shapePath}
          fill={`url(#${gradId})`}
          stroke={preset.ringColor}
          strokeWidth="0.9"
        />
        <path d={shapePath} fill={`url(#${highlightId})`} />
        <path
          d="M8.1 12.4l2.5 2.5 5.4-5.6"
          stroke={preset.checkColor}
          strokeWidth="2.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
