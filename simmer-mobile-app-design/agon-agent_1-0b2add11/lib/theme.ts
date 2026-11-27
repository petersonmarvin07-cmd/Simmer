export const C = {
  bg: '#FAF8F5',
  bgDeep: '#F1EBE2',
  surface: '#FFFFFF',
  warm: '#F4EEE6',
  ink: '#1E1E1E',
  inkSoft: '#6E6659',
  inkFaint: '#A79D8F',
  line: '#EAE3D8',
  terra: '#D95D39',
  terraDeep: '#B84A2B',
  terraTint: '#F9E3DA',
  sage: '#6B8E78',
  sageDeep: '#4F6E5C',
  sageTint: '#E5EDE7',
  amber: '#E8A13C',
  amberTint: '#FBF0DC',
  cyan: '#3FC1C9',
  cookBg: '#171310',
  cookSurface: '#251E18',
  cookLine: '#3A3128',
  cookInk: '#FAF8F5',
  cookSoft: '#B8AC9C',
  danger: '#C2452D',
};

export const F = {
  serif: 'Fraunces_600SemiBold',
  serifBold: 'Fraunces_700Bold',
  serifItalic: 'Fraunces_600SemiBold_Italic',
  serifReg: 'Fraunces_400Regular',
  body: 'Inter_400Regular',
  med: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export const R = { card: 20, sheet: 28, chip: 999, img: 18, small: 12 };

export const shadow = {
  soft: {
    shadowColor: '#4A3A2B',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  lift: {
    shadowColor: '#4A3A2B',
    shadowOpacity: 0.16,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  terra: {
    shadowColor: '#D95D39',
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
};

export const fmtQty = (n: number): string => {
  if (n === 0) return '';
  const rounded = Math.round(n * 100) / 100;
  const fracs: [number, string][] = [
    [0.25, '¼'],
    [0.33, '⅓'],
    [0.5, '½'],
    [0.66, '⅔'],
    [0.75, '¾'],
  ];
  const whole = Math.floor(rounded);
  const rest = Math.round((rounded - whole) * 100) / 100;
  for (const [v, s] of fracs) {
    if (Math.abs(rest - v) < 0.02) return whole > 0 ? `${whole}${s}` : s;
  }
  return `${rounded}`;
};

export const fmtTime = (min: number): string =>
  min >= 60 ? `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ''}` : `${min} min`;

export const fmtClock = (sec: number): string => {
  const m = Math.floor(Math.max(0, sec) / 60);
  const s = Math.max(0, sec) % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
};
