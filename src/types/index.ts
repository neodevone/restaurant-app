// src/types/index.ts

// ── Auth ─────────────────────────────────────────────

export type RolSistema = 'Administrador' | 'Cajero' | 'Mesero' | 'Cocina';

export interface Usuario {
  usuarioID: string;
  nombre: string;
  apellido: string;
  usuario: string;
  rol: RolSistema;
}

export interface AuthState {
  token: string;
  usuario: Usuario;
}

// ── Mesas ─────────────────────────────────────────────
// Máquina de estados: Libre → Ocupada → Sucia → Libre
// El cajero maneja el cobro internamente — el mesero
// nunca ve estados intermedios del pago.

export type EstadoMesa =
  | 'Libre'
  | 'Ocupada'
  | 'Sucia'
  | 'Reservada';   // reservas futuras

export type EstadoServicio = 'Libre' | 'Tomado' | 'Entregado';
  

export interface Zona {
  zonaID: string;
  nombre: string;
  activa: boolean;
  orden: number;
}

export interface Mesa {
  mesaID:    string;
  zonaID:    string;
  zonaNombre: string;
  alias:     string;
  capacidad: number;
  estado:    EstadoMesa;
  posicionX: number;
  posicionY: number;
  activa:    boolean;
  // Campos del pedido activo (cuando conPedido=true)
  pedidoID?:       string | null;
  numeroPedido?:   number | null;
  numeroPersonas?: number | null;
  mesero?:         string | null;
  minutosOcupada?: number | null;
  totalCuenta?:    number | null;
  estadoPedido?:   string | null;   // ← nuevo: 'Abierto' | 'Por Pagar'
  fechaApertura?:  string | null;   // ← nuevo: ISO string

  // ── Estado de servicio (backend lo deriva de las comandas) ──
  estadoServicio?:     EstadoServicio;
  rondas?:             number;
  rondasPendientes?:   number;
  minutosSinEntregar?: number | null;
  demorado?:           boolean;
  puedeCobrar?:        boolean;
}

// ── Artículos ─────────────────────────────────────────

export interface Categoria {
  categoriaID: number;
  nombre: string;
  icono: string | null;
  color: string | null;
  orden: number;
  activa: boolean;
}

export interface Articulo {
  articuloID: number;       // ← era string, ahora INT
  categoriaID: number;      // ← era string, ahora INT
  categoriaNombre: string;
  nombre: string;
  descripcion: string | null;
  imagenURL: string | null;
  codigoBarras: string | null;  // ← agregar
  estado: string;
  precioVenta: number;
  precioCosto: number | null;   // ← agregar
  porcentajeIVA: number;
}

// ── Pedidos ───────────────────────────────────────────

export type EstadoPedido =
  | 'Abierto'
  | 'Por Pagar'
  | 'Pagado'
  | 'Cancelado';

export type TipoPedido = 'Mesa' | 'Para Llevar' | 'Domicilio';

export interface Pedido {
  pedidoID: string;
  turnoID: string;
  mesaID: string | null;
  mesaAlias: string | null;
  meseroID: string;
  mesero: string;
  numeroPedido: number;
  tipoPedido: TipoPedido;
  nombreCliente: string | null;
  numeroPersonas: number;
  fechaApertura: string;
  fechaCierre: string | null;
  estadoPedido: EstadoPedido;
  subtotal: number;
  totalImpuestos: number;
  totalDescuento: number;
  totalCuenta: number;
  notasGenerales: string | null;
}

export interface DetallePedido {
  detalleID: string;
  articuloID: number;   // ← era string, ahora INT
  articulo: string;
  categoria: string;
  cantidad: number;
  precioUnitario: number;
  montoIVA: number;
  subtotal: number;
  estadoItem: string;
  notasEspeciales: string | null;
  horaPedido: string;
}

// ── Carrito (estado local antes de enviar) ────────────

export interface ItemCarrito {
  articuloID: number;   // ← era string, ahora INT
  nombre: string;
  precioVenta: number;
  cantidad: number;
  notasEspeciales?: string;
}

// ── Comandas / KDS ────────────────────────────────────

export type EstadoComanda =
  | 'Pendiente'
  | 'Vista'
  | 'En Preparacion'
  | 'Lista'
  | 'Despachada'
  | 'Cancelada';

export type Semaforo = 'VERDE' | 'AMARILLO' | 'ROJO';

export interface Comanda {
  comandaID: string;
  pedidoID: string;
  numeroPedido: number;
  mesaAlias: string | null;
  zonaNombre: string | null;
  numeroRonda: number;
  estado: EstadoComanda;
  prioridad: number;
  horaEnviada: string;
  horaVista: string | null;
  horaIniciada: string | null;
  horaLista: string | null;
  horaDespachada: string | null;
  tiempoReaccion: number | null;
  tiempoPrep: number | null;
  tiempoTotal: number | null;
  notasCocina: string | null;
  segundosDesdeEnvio: number;
  minutosDesdeEnvio: number;
  semaforo: Semaforo;
  // nuevos campos para ESTADO DE SERVICIO
  despachadaPor?:     string | null;
  minutosEnEntregar?: number | null;
  entregada?:         boolean;
  demorada?:          boolean;
}

export interface ItemComanda {
  detalleID: string;
  articuloID: string;
  articulo: string;
  categoria: string;
  cantidad: number;
  estadoItem: string;
  notasEspeciales: string | null;
  horaPedido: string;
}

// ── Pagos ─────────────────────────────────────────────

export interface MetodoPago {
  metodoID: string;
  nombre: string;
  tipo: string;
  activo: boolean;
}

export interface Pago {
  pagoID: string;
  pedidoID: string;
  numeroPedido: number;
  mesaAlias: string | null;
  metodoNombre: string;
  metodoTipo: string;
  cajero: string;
  montoPagado: number;
  montoEsperado: number;
  vuelto: number;
  propina: number;
  fechaTransaccion: string;
  anulado: boolean;
}

export interface ResumenPago {
  totalPagado: number;
  totalEsperado: number;
  saldoPendiente: number;
  pagosRegistrados: Pago[];
  pagadoCompletamente: boolean;
}

// ── Telemetría ────────────────────────────────────────

export interface MetricasHoy {
  pedidosHoy: number;
  ventasHoy: number;
  ticketPromedio: number;
  mesasActivas: number;
  comandasPendientes: number;
  promedioMinutosCocina: number;
  totalPropinas: number;
}

export interface VentaPorHora {
  hora: number;
  totalPedidos: number;
  totalVentas: number;
}

export interface RendimientoMesero {
  meseroID: string;
  mesero: string;
  totalPedidos: number;
  totalVentas: number;
  ticketPromedio: number;
}

export interface TopArticulo {
  articuloID: string;
  articulo: string;
  categoria: string;
  cantidadVendida: number;
  totalVendido: number;
}

export interface EstadoMesasResumen {
  libres: number;
  ocupadas: number;
  reservadas: number;
  sucias: number;
  cuentaPedida: number;
  total: number;
}

export interface AlertaKDS {
  comandaID: string;
  numeroPedido: number;
  mesaAlias: string | null;
  minutosDesdeEnvio: number;
  semaforo: Semaforo;
  estado: string;
}

// ── API Response ──────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}