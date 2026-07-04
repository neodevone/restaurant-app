import { useWindowDimensions } from 'react-native';

const BREAKPOINTS = {
  tablet:      768,
  tabletLarge: 1024,
};

export function useResponsive() {
  const { width, height } = useWindowDimensions();

  // Siempre usar el lado más corto para calcular — fuerza portrait
  const shortSide = Math.min(width, height);
  const longSide  = Math.max(width, height);

  const isTablet      = shortSide >= BREAKPOINTS.tablet;
  const isTabletLarge = shortSide >= BREAKPOINTS.tabletLarge;
  const isPhone       = shortSide <  BREAKPOINTS.tablet;
  const isLandscape   = width > height;
  const isPortrait    = width <= height;

  // Columnas — siempre basadas en portrait
  const columnasMesas = isTabletLarge ? 4 : isTablet ? 3 : 3;
  const columnasArticulos = isTabletLarge ? 4 : isTablet ? 3 : 2;
  const columnasKDS = isTabletLarge ? 3 : isTablet ? 2 : 1;

  // Fuentes — basadas en shortSide
  const fontSize = {
    xs:   isTablet ? 12 : 11,
    sm:   isTablet ? 14 : 13,
    base: isTablet ? 16 : 14,
    lg:   isTablet ? 20 : 17,
    xl:   isTablet ? 24 : 20,
    xxl:  isTablet ? 32 : 26,
  };

  const spacing = {
    xs:  isTablet ? 6  : 4,
    sm:  isTablet ? 10 : 8,
    md:  isTablet ? 16 : 12,
    lg:  isTablet ? 24 : 18,
    xl:  isTablet ? 32 : 24,
  };

  // Tamaño de card calculado dinámicamente según ancho real portrait
  // padding 16 a cada lado = 32, gap 8 entre cards
  // Tamaño de card — 3 columnas fijas en celular
const gap = 8;
const padding = 32;
const columnas = isTablet ? 4 : 3;  // ← forzar 3 en celular
const mesaCardSize = Math.floor((shortSide - padding - gap * (columnas - 1)) / columnas);

  return {
    width,
    height,
    shortSide,
    isTablet,
    isTabletLarge,
    isPhone,
    isLandscape,
    isPortrait,
    columnasMesas,
    columnasArticulos,
    columnasKDS,
    fontSize,
    spacing,
    mesaCardSize,
  };
}