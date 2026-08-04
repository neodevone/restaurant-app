// ============================================================
//  src/theme/responsive.ts
//
//  Sistema de medidas que se adapta al tamaño de pantalla SIN
//  romper lo que ya funciona en celular.
//
//  Regla de oro: en celular el factor es 1.0 EXACTO. Todo lo que
//  hoy se ve bien en un telefono queda idéntico. El escalado solo
//  entra a partir de 600dp de ancho menor, que es el umbral con
//  el que Android define "tablet".
//
//  Uso:
//    import { f, sp, sz, layout } from '../theme/responsive';
//
//    fontSize: f.body        en vez de   fontSize: 14
//    padding:  sp.md         en vez de   padding: 16
//    height:   sz.input      en vez de   height: 48
// ============================================================

import { Dimensions, PixelRatio } from 'react-native';

const { width, height } = Dimensions.get('window');

// El ancho MENOR de la pantalla es lo que define la clase de
// dispositivo, sin importar la orientación. Es el mismo criterio
// que usa Android con sw600dp.
const anchoMenor = Math.min(width, height);

export type ClaseDispositivo = 'phone' | 'tablet' | 'tabletLg';

export function clasificar(ancho: number = anchoMenor): ClaseDispositivo {
  if (ancho < 600) return 'phone';
  if (ancho < 840) return 'tablet';
  return 'tabletLg';
}

export const clase: ClaseDispositivo = clasificar();

export const FACTORES: Record<ClaseDispositivo, number> = {
  phone: 1.0,     // NO TOCAR. Es la garantía de que nada se deforma.
  tablet: 1.35,   // PRITOM TAB7 y similares de 7-8"
  tabletLg: 1.5,  // 10" en adelante
};

export const factor = FACTORES[clase];

export const esTablet = clase !== 'phone';

/**
 * Escala un valor según la clase de dispositivo.
 * Redondea a píxel físico para que no queden bordes borrosos.
 */
export function ms(valor: number): number {
  return PixelRatio.roundToNearestPixel(valor * factor);
}

/**
 * Escala solo en tablet, y con un factor propio.
 * Útil cuando algo necesita crecer más o menos que el resto.
 *   msx(16, 2)  -> 16 en celular, 32 en tablet
 */
export function msx(valor: number, factorTablet: number): number {
  if (clase === 'phone') return valor;
  return PixelRatio.roundToNearestPixel(valor * factorTablet);
}

// ------------------------------------------------------------
//  TIPOGRAFÍA
// ------------------------------------------------------------
export const f = {
  micro:    ms(10),
  caption:  ms(12),
  body:     ms(14),
  bodyLg:   ms(16),
  subtitle: ms(18),
  title:    ms(22),
  h2:       ms(28),
  h1:       ms(34),
  display:  ms(44),
};

// ------------------------------------------------------------
//  ESPACIADO
// ------------------------------------------------------------
export const sp = {
  xxs: ms(2),
  xs:  ms(4),
  sm:  ms(8),
  md:  ms(12),
  lg:  ms(16),
  xl:  ms(24),
  xxl: ms(32),
  huge: ms(48),
};

// ------------------------------------------------------------
//  COMPONENTES
//  Los targets táctiles crecen MÁS que el texto: en un POS la
//  gente toca rápido, de pie y a veces con las manos mojadas.
// ------------------------------------------------------------
export const sz = {
  input:       msx(48, 1.4),
  button:      msx(50, 1.5),
  buttonSm:    msx(38, 1.4),
  touchMin:    msx(44, 1.4),
  tab:         msx(42, 1.4),
  icon:        ms(24),
  iconLg:      ms(40),
  radius:      ms(10),
  radiusLg:    ms(18),
  border:      1,
};

// ------------------------------------------------------------
//  TECLADO NUMÉRICO
//
//  El PIN pad no puede tener tamaño fijo: son 4 filas y siempre
//  van a desbordar en la pantalla más baja del parque. Se calcula
//  a partir de la altura REAL, con un tope máximo para que no se
//  vuelva gigante en pantallas muy altas.
//
//  Presupuesto: el teclado ocupa como máximo el 40% del alto.
//  El 60% restante es para header, pestañas y puntos del PIN.
// ------------------------------------------------------------
const TECLADO_FILAS = 4;
const TECLADO_FRACCION = 0.40;
const gapTeclado = ms(12);

const teclaTope = msx(72, 1.35);
const teclaPorAltura =
  (height * TECLADO_FRACCION - gapTeclado * (TECLADO_FILAS - 1)) / TECLADO_FILAS;

export const teclado = {
  gap: gapTeclado,
  /** Lado de cada tecla. Es cuadrada. */
  tecla: Math.floor(Math.max(48, Math.min(teclaTope, teclaPorAltura))),
  /** Tamaño de fuente proporcional a la tecla */
  get fuente() {
    return Math.round(this.tecla * 0.36);
  },
};

// ------------------------------------------------------------
//  LAYOUT
//  En tablet no dejes que el contenido se estire de borde a
//  borde: un formulario de 600dp de ancho se lee horrible.
//  Se centra una columna con ancho máximo.
// ------------------------------------------------------------
export const layout = {
  ancho: width,
  alto: height,
  anchoMenor,
  esHorizontal: width > height,

  /** Ancho máximo de un formulario o tarjeta centrada */
  maxFormulario: clase === 'phone' ? undefined : ms(400),

  /** Ancho máximo de contenido general */
  maxContenido: clase === 'phone' ? undefined : ms(640),

  /** Padding lateral de pantalla */
  padH: clase === 'phone' ? 20 : ms(28),
};

// ------------------------------------------------------------
//  DEBUG
//  Llámalo una vez al arrancar para confirmar qué detectó.
// ------------------------------------------------------------
export function debugResponsive() {
  return {
    clase,
    factor,
    ancho: width,
    alto: height,
    anchoMenor,
    pixelRatio: PixelRatio.get(),
    fontScale: PixelRatio.getFontScale(),
    ejemploBody: f.body,
    ejemploBoton: sz.button,
  };
}