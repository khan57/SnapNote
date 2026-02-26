export const LightColors = {
  primary: '#6366F1',
  primaryDark: '#4F46E5',
  primaryLight: '#818CF8',
  secondary: '#EC4899',
  accent: '#10B981',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  text: '#1E293B',
  textSecondary: '#64748B',
  textLight: '#94A3B8',
  border: '#E2E8F0',
  danger: '#EF4444',
  dangerDark: '#DC2626',
  warning: '#F59E0B',
  success: '#10B981',
  white: '#FFFFFF',
  shadow: '#000000',
  overlay: 'rgba(0,0,0,0.5)',
  cameraBtnBg: '#6366F1',
  cardBg: '#FFFFFF',
  chipBg: '#F1F5F9',
  chipActiveBg: '#EEF2FF',
};

export const DarkColors = {
  primary: '#818CF8',
  primaryDark: '#6366F1',
  primaryLight: '#A5B4FC',
  secondary: '#F472B6',
  accent: '#34D399',
  background: '#0F172A',
  surface: '#1E293B',
  text: '#F1F5F9',
  textSecondary: '#94A3B8',
  textLight: '#64748B',
  border: '#334155',
  danger: '#F87171',
  dangerDark: '#EF4444',
  warning: '#FBBF24',
  success: '#34D399',
  white: '#FFFFFF',
  shadow: '#000000',
  overlay: 'rgba(0,0,0,0.7)',
  cameraBtnBg: '#818CF8',
  cardBg: '#1E293B',
  chipBg: '#334155',
  chipActiveBg: '#312E81',
};

export type ThemeColors = typeof LightColors;

// Mutable Colors object that can be updated when theme changes
export const Colors: ThemeColors = {...LightColors};

export function setTheme(isDark: boolean) {
  const newColors = isDark ? DarkColors : LightColors;
  Object.assign(Colors, newColors);
}
