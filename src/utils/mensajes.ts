// src/utils/mensajes.ts
//
// Traduce cualquier falla (respuesta del servidor, timeout, sin señal) a
// un mensaje para el mesero o el cajero: un título corto y una
// explicación de qué pasó y qué hacer. Nunca muestra códigos (409, 500…)
// ni la palabra "Error"; el detalle técnico va solo a la consola.

import axios from 'axios';
import { Alert, AlertButton } from 'react-native';

export type TipoAviso =
  | 'yaRegistrado'   // el servidor ya tenía ese envío: es un éxito, no una falla
  | 'mesaOcupada'
  | 'cuentaCerrada'
  | 'sinConexion'
  | 'sesion'
  | 'aviso'
  | 'falla';

export interface Aviso {
  tipo:    TipoAviso;
  titulo:  string;
  mensaje: string;
}

// Mensaje del servidor → aviso amable. Se compara en minúsculas y por
// fragmentos, para que un cambio menor de redacción en la API no lo rompa.
const REGLAS: { si: RegExp; aviso: Aviso }[] = [
  {
    si: /ya qued[oó] registrad|ya estaba registrad/,
    aviso: { tipo: 'yaRegistrado', titulo: 'Ya estaba enviado',
      mensaje: 'Estos productos ya habían llegado a caja. No hace falta enviarlos otra vez.' },
  },
  {
    si: /mesa ya tiene un pedido activo/,
    aviso: { tipo: 'mesaOcupada', titulo: 'Mesa ocupada',
      mensaje: 'Esta mesa ya tiene un pedido abierto. Para sumar productos, entra a la mesa y toca "Agregar más items".' },
  },
  {
    si: /no se pueden agregar .*no est[aá] abierto|no se puede modificar un pedido en estado|no est[aá] en estado abierto/,
    aviso: { tipo: 'cuentaCerrada', titulo: 'Cuenta cerrada',
      mensaje: 'Esta mesa ya pidió la cuenta o ya pagó, así que no se le pueden agregar ni cambiar productos. Si el cliente quiere algo más, avísale a caja.' },
  },
  {
    si: /envío ya se registró en otro pedido|envio ya se registro en otro pedido/,
    aviso: { tipo: 'aviso', titulo: 'Revisa la mesa',
      mensaje: 'Este envío ya se había registrado en otra mesa. Actualiza la pantalla antes de volver a enviar.' },
  },
  {
    si: /todav[ií]a no se ha entregado|ronda\(s\) por entregar/,
    aviso: { tipo: 'aviso', titulo: 'Falta entregar',
      mensaje: 'Antes de cobrar, el mesero debe marcar como entregados los productos que ya llevó a la mesa.' },
  },
  {
    si: /completamente pagado|no est[aá] disponible para (pago|fiar)/,
    aviso: { tipo: 'aviso', titulo: 'Cuenta ya pagada',
      mensaje: 'Este pedido ya está pagado. Actualiza la pantalla para ver su estado.' },
  },
  {
    si: /no se puede cancelar un pedido ya pagado/,
    aviso: { tipo: 'aviso', titulo: 'No se puede cancelar',
      mensaje: 'Este pedido ya está pagado.' },
  },
  {
    si: /tiene pagos registrados/,
    aviso: { tipo: 'aviso', titulo: 'No se puede cancelar',
      mensaje: 'Este pedido ya tiene pagos. Pídele a caja que los anule primero.' },
  },
  {
    si: /no existe o est[aá] inactivo/,
    aviso: { tipo: 'aviso', titulo: 'Producto no disponible',
      mensaje: 'Uno de los productos ya no está disponible en la carta. Quítalo del pedido e inténtalo de nuevo.' },
  },
  {
    si: /ya fue marcada como entregada|ya est[aá] entregado completo/,
    aviso: { tipo: 'yaRegistrado', titulo: 'Ya estaba entregado',
      mensaje: 'Esto ya estaba marcado como entregado.' },
  },
  {
    si: /mesa no encontrada/,
    aviso: { tipo: 'aviso', titulo: 'Mesa no disponible',
      mensaje: 'Esta mesa ya no está disponible. Actualiza el mapa de mesas.' },
  },
  {
    si: /pedido no encontrado|comanda no encontrada/,
    aviso: { tipo: 'aviso', titulo: 'Pedido no disponible',
      mensaje: 'Este pedido ya no está disponible. Actualiza la pantalla.' },
  },
  {
    si: /pin incorrecto|usuario o contrase[ñn]a incorrectos/,
    aviso: { tipo: 'aviso', titulo: 'Datos incorrectos',
      mensaje: 'El PIN o la contraseña no coinciden. Inténtalo de nuevo.' },
  },
  {
    si: /usuario desactivado/,
    aviso: { tipo: 'aviso', titulo: 'Usuario inactivo',
      mensaje: 'Tu usuario está desactivado. Habla con el administrador.' },
  },
];

const SIN_CONEXION: Aviso = {
  tipo: 'sinConexion', titulo: 'Sin conexión',
  mensaje: 'No pudimos comunicarnos con el sistema. Revisa la señal del wifi e inténtalo de nuevo. Si ya había llegado, no se registrará dos veces.',
};
const FALLA: Aviso = {
  tipo: 'falla', titulo: 'No se pudo completar',
  mensaje: 'El sistema no pudo terminar la acción. Espera un momento e inténtalo otra vez.',
};

/** Mensaje técnico para la consola (nunca para el usuario). */
function registrarEnConsola(error: unknown) {
  if (axios.isAxiosError(error)) {
    const st  = error.response?.status ?? 'sin respuesta';
    const url = `${error.config?.method?.toUpperCase() ?? ''} ${error.config?.url ?? ''}`;
    console.warn(`[api] ${st} ${url} → ${error.response?.data?.message ?? error.message}`);
  } else {
    console.warn('[app]', error);
  }
}

/** ¿La petición nunca obtuvo respuesta? (timeout, sin señal, servidor caído) */
export function esFallaDeRed(error: unknown): boolean {
  return axios.isAxiosError(error) && !error.response;
}

export function explicarError(error: unknown): Aviso {
  registrarEnConsola(error);

  if (!axios.isAxiosError(error)) return FALLA;
  if (!error.response) return SIN_CONEXION;

  const status = error.response.status;
  const msg    = String(error.response.data?.message ?? '').toLowerCase();

  for (const r of REGLAS) if (r.si.test(msg)) return r.aviso;

  if (status === 401)
    return { tipo: 'sesion', titulo: 'Sesión cerrada', mensaje: 'Por seguridad tu sesión se cerró. Vuelve a ingresar.' };
  if (status === 403)
    return { tipo: 'aviso', titulo: 'Sin permiso', mensaje: 'Tu usuario no tiene permiso para hacer esto.' };
  if (status >= 500) return FALLA;
  if (status === 400 && /["_]|must|required|valid/.test(msg))
    // Validación técnica (Joi): no se le muestra al usuario tal cual
    return { tipo: 'aviso', titulo: 'Revisa los datos', mensaje: 'Algún dato no es válido. Revísalo e inténtalo de nuevo.' };

  // Mensaje del servidor que no está en la lista: ya viene en español
  // para el usuario; se muestra con un título neutro.
  const original = String(error.response.data?.message ?? '').trim();
  return original ? { tipo: 'aviso', titulo: 'Atención', mensaje: original } : FALLA;
}

/**
 * Muestra el aviso. `titulo` da contexto ("No se pudo cobrar") y solo
 * reemplaza al título neutro "Atención"; los títulos específicos se respetan.
 */
export function mostrarAviso(error: unknown, opciones?: { titulo?: string; botones?: AlertButton[] }) {
  const a = explicarError(error);
  const titulo = opciones?.titulo && a.titulo === 'Atención' ? opciones.titulo : a.titulo;
  Alert.alert(titulo, a.mensaje, opciones?.botones);
  return a;
}
