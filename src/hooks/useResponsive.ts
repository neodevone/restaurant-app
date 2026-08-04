// ============================================================
//  src/hooks/useResponsive.ts
//
//  API IDÉNTICA a la anterior. Ningún archivo que lo use necesita
//  cambiar. Lo que cambia son los valores que devuelve.
//
//  ── EL BUG QUE TENÍA ──────────────────────────────────────
//  BREAKPOINTS.tablet estaba en 768 (el umbral de iPad).
//  La PRITOM TAB7 tiene shortSide = 600, así que isTablet daba
//  FALSE y todos los textos usaban la rama de celular.
//
//  Pero mesaCardSize NO pasaba por isTablet: calculaba con
//  shortSide crudo, dando (600-32-16)/3 = 184px.
//
//  Resultado: tarjetas de tablet con textos de celular adentro.
//
//  ── LA CORRECCIÓN ─────────────────────────────────────────
//  Umbral a 600, que es el que usa Android (sw600dp), y las
//  escalas salen del factor único de theme/responsive.
//  En celular el factor es 1.0 -> valores idénticos a los de
//  antes, ni un píxel de diferencia.
// ============================================================

import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { clasificar, FACTORES, type ClaseDispositivo } from '../theme/responsive';

// Umbrales de Material Design / Android, no de iPad.
const BREAKPOINTS = {
  tablet:      600,   // era 768 — ese era el bug
  tabletLarge: 840,
};

// ------------------------------------------------------------
//  Valores base = los que ya tenías para CELULAR.
//  El resto se deriva multiplicando por el factor, así que el
//  teléfono queda exactamente igual que antes.
// ------------------------------------------------------------
const BASE_FONT = {
  xs:   11,
  sm:   13,
  base: 14,
  md:   16,   // paso intermedio entre base y lg
  lg:   17,
  xl:   20,
  xxl:  26,
};

const BASE_SPACING = {
  xs:  4,
  sm:  8,
  md:  12,
  lg:  18,
  xl:  24,
};

const BASE_GRID = {
  gap:     8,
  padding: 32,   // 16 a cada lado
};

const escalar = <T extends Record<string, number>>(base: T, factor: number): T =>
  Object.fromEntries(
    Object.entries(base).map(([k, v]) => [k, Math.round(v * factor)])
  ) as T;

export function useResponsive() {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    // Siempre el lado más corto — fuerza el criterio portrait
    const shortSide = Math.min(width, height);
    const longSide  = Math.max(width, height);

    const clase: ClaseDispositivo = clasificar(shortSide);
    const factor = FACTORES[clase];

    const isTablet      = shortSide >= BREAKPOINTS.tablet;
    const isTabletLarge = shortSide >= BREAKPOINTS.tabletLarge;
    const isPhone       = shortSide <  BREAKPOINTS.tablet;
    const isLandscape   = width > height;
    const isPortrait    = width <= height;

    // ── Columnas ──────────────────────────────────
    // Más columnas en tablet: el mesero necesita ver el salón
    // completo sin scroll. Antes tablet y celular tenían 3, que
    // es lo que hacía las tarjetas enormes.
    const columnasMesas     = isTabletLarge ? 5 : isTablet ? 4 : 3;
    const columnasArticulos = isTabletLarge ? 4 : isTablet ? 3 : 2;
    const columnasKDS       = isTabletLarge ? 3 : isTablet ? 2 : 1;

    // ── Escalas ───────────────────────────────────
    const fontSize = escalar(BASE_FONT, factor);
    const spacing  = escalar(BASE_SPACING, factor);

    // ── Grid de mesas ─────────────────────────────
    const gap     = Math.round(BASE_GRID.gap * factor);
    const padding = Math.round(BASE_GRID.padding * factor);

    const mesaCardSize = Math.floor(
      (shortSide - padding - gap * (columnasMesas - 1)) / columnasMesas
    );

    // Iconos, para no seguir quemando números en las pantallas
    const iconSize = {
      sm: Math.round(16 * factor),
      md: Math.round(20 * factor),
      lg: Math.round(26 * factor),
      xl: Math.round(34 * factor),
    };

    /** Escalador manual para valores sueltos que no calzan con ningún token */
    const s = (valor: number) => Math.round(valor * factor);

    // ── Áreas táctiles ────────────────────────────
    // En un POS el mesero toca de pie y rápido. 56dp de área
    // efectiva es el mínimo razonable; 44 es el mínimo absoluto
    // de las guías de accesibilidad.
    const touch = {
      min:  Math.round(44 * factor),
      comodo: Math.round(56 * factor),
      grande: Math.round(64 * factor),
    };

    /**
     * hitSlop que lleva un control pequeño hasta el área objetivo
     * sin cambiar su tamaño visual.
     *   hitSlopPara(32) -> 12  (32 + 12*2 = 56)
     */
    const hitSlopPara = (tamanoVisual: number, objetivo = touch.comodo) =>
      Math.max(0, Math.round((objetivo - tamanoVisual) / 2));

    return {
      width,
      height,
      shortSide,
      longSide,

      clase,
      factor,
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
      iconSize,
      touch,
      hitSlopPara,

      mesaCardSize,
      mesaGap: gap,
      mesaPadding: padding / 2,   // padding por lado

      s,
    };
  }, [width, height]);
}

export default useResponsive;