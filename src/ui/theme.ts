// Palette presa dal tema di forum.tomshw.it (stili calcolati del sito, dicembre 2026):
//   rosso logo #FB0000 · testo/footer #141414 · link #1474B8 · citazioni #F27C0D
//   pannelli #F5F5F5 · sfondo PWA #E9EBF0 · paginazione #08910C
import { useColorScheme } from 'react-native';

export const BRAND_RED = '#FB0000';

const light = {
  scheme: 'light' as 'light' | 'dark',
  bg: '#E9EBF0',
  card: '#FFFFFF',
  cardAlt: '#F5F5F5',
  text: '#141414',
  textSoft: '#3A3D42',
  muted: '#6B7079',
  border: '#E3E5EA',
  accent: BRAND_RED,
  accentSoft: '#FFE9E9',
  link: '#1474B8',
  quote: '#F27C0D',
  quoteBg: '#F7F7F7',
  quoteTitleBg: '#FFF4EA',
  codeBg: '#1C1E22',
  codeText: '#E6E6E6',
  green: '#08910C',
  header: '#FFFFFF',
  headerText: '#141414',
  unread: BRAND_RED,
};

const dark: typeof light = {
  scheme: 'dark',
  bg: '#0B0B0C',
  card: '#141414',
  cardAlt: '#1C1D20',
  text: '#ECEDEF',
  textSoft: '#C9CBD0',
  muted: '#8D929B',
  border: '#26282C',
  accent: '#FF3B30',
  accentSoft: '#3A1414',
  link: '#5AB0F0',
  quote: '#F59A3E',
  quoteBg: '#1B1C1F',
  quoteTitleBg: '#2A2118',
  codeBg: '#0E0F11',
  codeText: '#E6E6E6',
  green: '#3CC541',
  header: '#141414',
  headerText: '#ECEDEF',
  unread: '#FF3B30',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
