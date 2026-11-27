// app/(mesero)/pedido/[id].tsx

import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, Alert, RefreshControl,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pedidosApi } from '../../../src/api/pedidos.api';
import { comandasApi } from '../../../src/api/comandas.api';
import { getErrorMessage } from '../../../src/api/client';
import { useResponsive } from '../../../src/hooks/useResponsive';
import { useAuthStore } from '../../../src/store/auth.store';
import { useMesasStore } from '../../../src/store/mesas.store';
import { usePedidoStore } from '../../../src/store/pedido.store';
import { useSocketStore, EVENTOS } from '../../../src/store/socket.store';
import { Badge } from '../../../src/components/ui/Badge';
import { Button } from '../../../src/components/ui/Button';
import { LoadingScreen, LoadingOverlay } from '../../../src/components/ui/LoadingScreen';
import { ModalMotivoAnulacion } from '../../../src/components/pedido/ModalMotivoAnulacion';
import { Pedido, DetallePedido, Comanda } from '../../../src/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { mostrarAviso } from '../../../src/utils/mensajes';

// ══════════════════════════════════════════════════════
//  PALETA
//
//  El rojo se reserva para el total y las acciones. Todo lo
//  demás va en grises: antes había rojo en el número de ronda,
//  rojo en la cantidad, rojo en el total y ámbar en dos sitios
//  más, y la pantalla competía consigo misma.
// ══════════════════════════════════════════════════════
const ROJO      = '#C0392B';
const TEXTO     = '#1C2833';
const GRIS      = '#6B7280';
const GRIS_SUAVE = '#9CA3AF';
const LINEA     = '#EEF0F3';
const AMBAR     = '#B45309';
const VERDE     = '#15803D';

const ESTADO_PEDIDO_CONFIG: Record<string, {
  label:   string;
  variant: 'success' | 'warning' | 'primary' | 'danger' | 'neutral';
}> = {
  Abierto:     { label: 'Abierto',   variant: 'primary' },
  'Por Pagar': { label: 'Por Pagar', variant: 'warning' },
  Pagado:      { label: 'Pagado',    variant: 'success' },
  Fiado:       { label: 'Fiado',     variant: 'warning' },
  Cancelado:   { label: 'Cancelado', variant: 'danger'  },
};

export default function VerPedidoScreen() {
  const { id }   = useLocalSearchParams<{ id: string }>();
  const router   = useRouter();
  const insets   = useSafeAreaInsets();
  const {
    isTablet, isLandscape,
    fontSize, spacing, iconSize, s,
  } = useResponsive();

  const { usuario } = useAuthStore();
  const { cargarMesas, cambiarEstadoLocal } = useMesasStore();
  const { seleccionarMesa, limpiarCarrito } = usePedidoStore();

  const [pedido,        setPedido]        = useState<Pedido | null>(null);
  const [detalle,       setDetalle]       = useState<DetallePedido[]>([]);
  const [comandas,      setComandas]      = useState<Comanda[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [refreshing,    setRefreshing]    = useState(false);
  const [loadingAccion, setLoadingAccion] = useState(false);
  const [itemAAnular,   setItemAAnular]   = useState<DetallePedido | null>(null);
  const [anulandoItem,  setAnulandoItem]  = useState(false);

  // ── Cargar datos ──────────────────────────────────

  const cargarDatos = useCallback(async () => {
    if (!id) return;
    try {
      const [p, d, c] = await Promise.all([
        pedidosApi.obtener(id),
        pedidosApi.detalle(id),
        comandasApi.historialPedido(id),
      ]);
      setPedido(p);
      setDetalle(d);
      setComandas(c);
    } catch (err) {
      mostrarAviso(err, { titulo: 'No se pudo cargar el pedido' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  // Recargar cada vez que la pantalla toma el foco, no solo al montarse.
  // Al volver del carrito de una ronda nueva la pantalla ya estaba
  // montada, así que con useEffect los ítems nuevos no aparecían hasta
  // refrescar a mano. También sirve si el cajero canceló un artículo
  // mientras el mesero estaba en otra pantalla.
  useFocusEffect(
    useCallback(() => {
      cargarDatos();
    }, [cargarDatos])
  );

  // Recargar al instante si el pedido cambia desde otro lado: por
  // ejemplo, la caja marcó la entrega porque al mesero se le olvidó.
  // Sin esto la pantalla seguía diciendo "Sin entregar" hasta refrescar.
  const socket = useSocketStore((st) => st.socket);
  useEffect(() => {
    if (!socket || !id) return;
    const alActualizar = (data: { pedidoID?: string }) => {
      if (data?.pedidoID && data.pedidoID.toLowerCase() === String(id).toLowerCase())
        cargarDatos();
    };
    socket.on(EVENTOS.MESA_ACTUALIZADA, alActualizar);
    return () => { socket.off(EVENTOS.MESA_ACTUALIZADA, alActualizar); };
  }, [socket, id, cargarDatos]);

  function handleRefresh() {
    setRefreshing(true);
    cargarDatos();
  }

  // ── Agregar ronda ─────────────────────────────────

  async function handleAgregarRonda() {
    if (!pedido) return;
    limpiarCarrito();
    seleccionarMesa({
      mesaID:     pedido.mesaID ?? '',
      zonaID:     '',
      zonaNombre: '',
      alias:      pedido.mesaAlias ?? 'Mesa',
      capacidad:  1,
      estado:     'Ocupada',
      posicionX:  0,
      posicionY:  0,
      activa:     true,
      pedidoID:   pedido.pedidoID,
    });
    router.push('/(mesero)/pedido/nuevo' as any);
  }

  // ══════════════════════════════════════════════════
  //  ENTREGA EN LA MESA
  //
  //  Es el paso que habilita el cobro. Mientras el mesero no
  //  confirme que llevó la comida, el cajero ve el pedido pero
  //  el botón de pagar está bloqueado — y el backend rechaza el
  //  cobro aunque alguien intente saltarse la pantalla.
  // ══════════════════════════════════════════════════

  async function handleMarcarEntregado(pendientes: number) {
    if (!pedido) return;

    const mensaje = pendientes > 1
      ? `Se marcarán ${pendientes} rondas como entregadas en la mesa.`
      : '¿Ya entregaste el pedido en la mesa?';

    Alert.alert(
      'Confirmar entrega',
      `${mensaje}\n\nDespués de esto la caja podrá cobrar.`,
      [
        { text: 'Todavía no', style: 'cancel' },
        {
          text: 'Sí, ya entregué',
          onPress: async () => {
            setLoadingAccion(true);
            try {
              await comandasApi.marcarPedidoEntregado(pedido.pedidoID);
              await cargarDatos();
              cargarMesas();
            } catch (err) {
              // La caja pudo haberlo marcado mientras tanto: no es un error.
              if (/ya está entregado/i.test(getErrorMessage(err))) {
                Alert.alert('Ya estaba entregado',
                  'La caja ya marcó este pedido como entregado. Ya se puede cobrar.');
                await cargarDatos();
                cargarMesas();
              } else {
                mostrarAviso(err);
              }
            } finally {
              setLoadingAccion(false);
            }
          },
        },
      ]
    );
  }

  // Entrega de una sola ronda: cuando lleva la bebida primero
  // y la comida después.
  async function handleEntregarRonda(comandaID: string, numeroRonda: number) {
    Alert.alert(
      `Entregar ronda ${numeroRonda}`,
      '¿Ya llevaste estos artículos a la mesa?',
      [
        { text: 'Todavía no', style: 'cancel' },
        {
          text: 'Sí, entregada',
          onPress: async () => {
            setLoadingAccion(true);
            try {
              await comandasApi.marcarDespachada(comandaID);
              await cargarDatos();
              cargarMesas();
            } catch (err) {
              mostrarAviso(err);
            } finally {
              setLoadingAccion(false);
            }
          },
        },
      ]
    );
  }

  // ── Cancelar pedido ───────────────────────────────

  async function handleCancelar() {
    if (!pedido) return;
    Alert.alert(
      'Cancelar pedido',
      '¿Estás seguro? Esta acción no se puede deshacer.',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí, cancelar',
          style: 'destructive',
          onPress: async () => {
            setLoadingAccion(true);
            try {
              await pedidosApi.cancelar(pedido.pedidoID);
              if (pedido.mesaID) {
                cambiarEstadoLocal(pedido.mesaID, 'Sucia');
              }
              cargarMesas();
              router.replace('/(mesero)');
            } catch (err) {
              mostrarAviso(err);
            } finally {
              setLoadingAccion(false);
            }
          },
        },
      ]
    );
  }

  // ── Quitar un artículo ─────────────────────────────
  //
  // No borra la fila: el backend la marca Cancelada, guarda quién y
  // por qué, y recalcula el total del pedido. Es el mismo mecanismo
  // que ya usa la caja desde el escritorio — el mesero solo necesita
  // un atajo para su propio error al tomar el pedido.

  async function handleConfirmarAnulacion(motivo: string) {
    if (!itemAAnular || !pedido) return;
    setAnulandoItem(true);
    try {
      await pedidosApi.cancelarItem(pedido.pedidoID, itemAAnular.detalleID, motivo);
      setItemAAnular(null);
      await cargarDatos();
    } catch (err) {
      Alert.alert('No se pudo quitar el artículo', getErrorMessage(err));
    } finally {
      setAnulandoItem(false);
    }
  }

  // ── Loading ───────────────────────────────────────

  if (loading) return <LoadingScreen mensaje="Cargando pedido..." />;
  if (!pedido) return <LoadingScreen mensaje="Pedido no encontrado" />;

  const estadoConf =
    ESTADO_PEDIDO_CONFIG[pedido.estadoPedido] ?? ESTADO_PEDIDO_CONFIG['Abierto'];

  // Solo el mesero que abrió el pedido puede agregar rondas o
  // cancelarlo. Otro mesero solo consulta.
  const esDueno = !!usuario && usuario.usuarioID === pedido.meseroID;

  const puedeAgregarRonda = pedido.estadoPedido === 'Abierto' && esDueno;
  const puedeCancelar     = pedido.estadoPedido === 'Abierto' && esDueno;
  const puedeQuitarItems  = pedido.estadoPedido === 'Abierto' && esDueno;
  const soloLectura       = pedido.estadoPedido === 'Abierto' && !esDueno;

  const showSideBySide = isTablet && isLandscape;

  // ── Estado de entrega ──────────────────────────────
  const rondasPendientes = comandas.filter(c => c.estado !== 'Despachada').length;
  const todoEntregado = comandas.length > 0 && rondasPendientes === 0;

  // Cualquier mesero puede confirmar la entrega, no solo el dueño:
  // en la práctica quien está libre es quien lleva la bandeja.
  const puedeEntregar = pedido.estadoPedido === 'Abierto' && rondasPendientes > 0;

  // ── Agrupar ítems por ronda ────────────────────────
  // DetallePedido no trae comandaID, así que la única forma de
  // saber a qué ronda pertenece un ítem es acotar su horaPedido
  // entre la horaEnviada de ESTA comanda y la de la SIGUIENTE.
  const comandasOrdenadas = [...comandas].sort(
    (a, b) => new Date(a.horaEnviada).getTime() - new Date(b.horaEnviada).getTime()
  );

  // El índice corre a lo largo de TODO el pedido, no se reinicia por
  // ronda: así el mesero puede contar cuántos artículos lleva la mesa.
  let indice = 0;
  const gruposRonda = comandasOrdenadas.map((comanda, idx) => {
    const inicio = new Date(comanda.horaEnviada).getTime();
    const fin = idx + 1 < comandasOrdenadas.length
      ? new Date(comandasOrdenadas[idx + 1].horaEnviada).getTime()
      : Infinity;

    const itemsRonda = detalle
      .filter(item => {
        const t = new Date(item.horaPedido).getTime();
        return t >= inicio && t < fin;
      })
      .map(item => ({
        item,
        // Los cancelados no consumen número: el conteo debe reflejar
        // lo que la mesa realmente tiene.
        numero: item.estadoItem === 'Cancelado' ? null : ++indice,
      }));

    return { comanda, itemsRonda };
  });

  const totalArticulos = indice;
  const hayVariasRondas = gruposRonda.length > 1;

  const espacioInferior = Math.max(insets.bottom, s(16)) + spacing.md;

  return (
    <View style={{ flex: 1, backgroundColor: '#F7F8FA' }}>
      <LoadingOverlay visible={loadingAccion} />

      <ModalMotivoAnulacion
        visible={!!itemAAnular}
        articulo={itemAAnular?.articulo ?? ''}
        monto={itemAAnular?.subtotal ?? 0}
        loading={anulandoItem}
        onCerrar={() => setItemAAnular(null)}
        onConfirmar={handleConfirmarAnulacion}
      />

      {/* ══ Encabezado ══════════════════════════ */}
      <View
        style={{
          backgroundColor: '#fff',
          borderBottomWidth: 1, borderBottomColor: LINEA,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={12}
            style={{ backgroundColor: '#F5F5F5', padding: spacing.sm, borderRadius: s(12) }}
          >
            <Ionicons name="arrow-back" size={iconSize.md} color={TEXTO} />
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <Text
                style={{ fontSize: fontSize.lg, fontWeight: 'bold', color: TEXTO }}
                allowFontScaling={false}
              >
                Pedido #{pedido.numeroPedido}
              </Text>
              <Badge label={estadoConf.label} variant={estadoConf.variant} size="sm" />
            </View>
            <Text style={{ fontSize: fontSize.xs, color: GRIS_SUAVE }} allowFontScaling={false}>
              {pedido.mesaAlias ?? 'Para llevar'} • {pedido.mesero} •{' '}
              {format(new Date(pedido.fechaApertura), "HH:mm · dd/MM", { locale: es })}
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleRefresh}
            hitSlop={12}
            style={{ backgroundColor: '#F5F5F5', padding: spacing.sm, borderRadius: s(12) }}
          >
            <Ionicons name="refresh" size={iconSize.md} color={GRIS} />
          </TouchableOpacity>
        </View>

        {/* Nota general que el mesero escribió al tomar el pedido —
            alergias, aclaraciones. Se ve primero: es la que puede
            importar más que cualquier otro aviso de esta pantalla. */}
        {pedido.notasGenerales && (
          <View style={{
            flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs,
            backgroundColor: '#FEF3C7', borderRadius: s(10),
            paddingHorizontal: spacing.sm, paddingVertical: spacing.xs,
            marginTop: spacing.sm,
          }}>
            <Ionicons name="alert-circle" size={iconSize.sm} color={AMBAR} />
            <Text style={{ fontSize: fontSize.xs, color: AMBAR, flex: 1, fontWeight: '600' }} allowFontScaling={false}>
              {pedido.notasGenerales}
            </Text>
          </View>
        )}

        {soloLectura && (
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
            backgroundColor: '#FEF3C7', borderRadius: s(10),
            paddingHorizontal: spacing.sm, paddingVertical: spacing.xs,
            marginTop: spacing.sm,
          }}>
            <Ionicons name="eye-outline" size={iconSize.sm} color="#92400E" />
            <Text style={{ fontSize: fontSize.xs, color: '#92400E', flex: 1 }} allowFontScaling={false}>
              Este pedido es de {pedido.mesero}. Solo puedes consultarlo.
            </Text>
          </View>
        )}

        {/* Estado de entrega — lo primero que el mesero necesita saber */}
        {pedido.estadoPedido === 'Abierto' && comandas.length > 0 && (
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
            marginTop: spacing.sm,
          }}>
            <Ionicons
              name={todoEntregado ? 'checkmark-circle' : 'time-outline'}
              size={iconSize.sm}
              color={todoEntregado ? VERDE : AMBAR}
            />
            <Text
              style={{
                fontSize: fontSize.xs,
                color: todoEntregado ? VERDE : AMBAR,
                flex: 1,
                fontWeight: '600',
              }}
              allowFontScaling={false}
            >
              {todoEntregado
                ? 'Entregado en la mesa · la caja ya puede cobrar'
                : rondasPendientes > 1
                  ? `${rondasPendientes} rondas sin entregar`
                  : 'Sin entregar · la caja no puede cobrar todavía'}
            </Text>
          </View>
        )}
      </View>

      {/* ══ Contenido ═══════════════════════════ */}
      {(() => {

        // ── Lista de artículos ───────────────────
        // Una sola tarjeta blanca con líneas finas entre ítems.
        // Los separadores de ronda son texto gris, no cajas.
        const listaItems = (
          <View style={{
            backgroundColor: '#fff',
            borderRadius: s(14),
            borderWidth: 1, borderColor: LINEA,
            overflow: 'hidden',
          }}>
            {/* Cabecera de la lista */}
            <View style={{
              flexDirection: 'row', alignItems: 'center',
              paddingHorizontal: spacing.md,
              paddingTop: spacing.md, paddingBottom: spacing.sm,
            }}>
              <Text
                style={{
                  fontSize: fontSize.xs, color: GRIS_SUAVE,
                  fontWeight: '700', letterSpacing: 0.5, flex: 1,
                }}
                allowFontScaling={false}
              >
                ARTÍCULOS
              </Text>
              <Text
                style={{ fontSize: fontSize.xs, color: GRIS_SUAVE }}
                allowFontScaling={false}
              >
                {totalArticulos} en la mesa
              </Text>
            </View>

            {/* Sin artículos vigentes: se quitaron todos. Nada más que
                mostrar aquí — la acción que queda es cancelar el pedido
                y liberar la mesa, abajo en "acciones". */}
            {totalArticulos === 0 && (
              <View style={{
                alignItems: 'center',
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.lg,
                borderTopWidth: 1, borderTopColor: LINEA,
              }}>
                <Ionicons name="file-tray-outline" size={iconSize.lg} color={GRIS_SUAVE} />
                <Text style={{
                  color: GRIS, fontSize: fontSize.sm, marginTop: spacing.xs, textAlign: 'center',
                }} allowFontScaling={false}>
                  Este pedido se quedó sin artículos.
                </Text>
              </View>
            )}

            {gruposRonda.map(({ comanda, itemsRonda }, gi) => {
              const entregada = comanda.estado === 'Despachada';

              return (
                <View key={comanda.comandaID}>

                  {/* Separador de ronda — solo si hay más de una.
                      Con una sola ronda no aporta nada y estorba. */}
                  {hayVariasRondas && (
                    <View style={{
                      flexDirection: 'row', alignItems: 'center',
                      gap: spacing.xs,
                      backgroundColor: '#FAFBFC',
                      borderTopWidth: gi === 0 ? 1 : 1,
                      borderBottomWidth: 1,
                      borderColor: LINEA,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.xs,
                    }}>
                      <Text
                        style={{
                          fontSize: fontSize.xs, color: GRIS,
                          fontWeight: '600', flex: 1,
                        }}
                        allowFontScaling={false}
                      >
                        Ronda {comanda.numeroRonda} ·{' '}
                        {format(new Date(comanda.horaEnviada), 'HH:mm', { locale: es })}
                      </Text>

                      {entregada ? (
                        <Text
                          style={{ fontSize: fontSize.xs, color: VERDE, fontWeight: '600' }}
                          allowFontScaling={false}
                        >
                          Entregada
                        </Text>
                      ) : pedido.estadoPedido === 'Abierto' ? (
                        <TouchableOpacity
                          onPress={() => handleEntregarRonda(
                            comanda.comandaID, comanda.numeroRonda)}
                          hitSlop={10}
                        >
                          <Text
                            style={{ fontSize: fontSize.xs, color: AMBAR, fontWeight: '700' }}
                            allowFontScaling={false}
                          >
                            Entregar
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  )}

                  {/* Ítems */}
                  {itemsRonda.map(({ item, numero }, ii) => {
                    const cancelado = item.estadoItem === 'Cancelado';
                    return (
                      <View
                        key={item.detalleID}
                        style={{
                          flexDirection: 'row', alignItems: 'center',
                          paddingHorizontal: spacing.md,
                          paddingVertical: spacing.sm,
                          borderTopWidth: ii === 0 && !hayVariasRondas && gi === 0 ? 0 : 1,
                          borderTopColor: LINEA,
                          gap: spacing.sm,
                        }}
                      >
                        {/* Número del artículo dentro del pedido */}
                        <Text
                          style={{
                            width: s(22),
                            fontSize: fontSize.xs,
                            color: GRIS_SUAVE,
                            fontWeight: '600',
                          }}
                          allowFontScaling={false}
                        >
                          {numero ?? '—'}
                        </Text>

                        <View style={{ flex: 1 }}>
                          <Text
                            style={{
                              color: cancelado ? GRIS_SUAVE : TEXTO,
                              fontWeight: '600', fontSize: fontSize.sm,
                              textDecorationLine: cancelado ? 'line-through' : 'none',
                            }}
                            numberOfLines={2}
                            allowFontScaling={false}
                          >
                            {item.articulo}
                          </Text>

                          <Text
                            style={{
                              color: GRIS_SUAVE, fontSize: fontSize.xs, marginTop: 1,
                            }}
                            allowFontScaling={false}
                          >
                            {item.cantidad} × ${item.precioUnitario.toLocaleString()}
                            {cancelado ? '  ·  cancelado por caja' : ''}
                          </Text>

                          {item.notasEspeciales && (
                            <Text
                              style={{ color: AMBAR, marginTop: 2, fontSize: fontSize.xs }}
                              allowFontScaling={false}
                            >
                              {item.notasEspeciales}
                            </Text>
                          )}
                        </View>

                        <Text
                          style={{
                            color: cancelado ? GRIS_SUAVE : TEXTO,
                            fontWeight: '700', fontSize: fontSize.sm,
                            textDecorationLine: cancelado ? 'line-through' : 'none',
                          }}
                          allowFontScaling={false}
                        >
                          ${item.subtotal.toLocaleString()}
                        </Text>

                        {puedeQuitarItems && !cancelado && (
                          <TouchableOpacity
                            onPress={() => setItemAAnular(item)}
                            hitSlop={10}
                            style={{ paddingLeft: spacing.xs }}
                          >
                            <Ionicons name="close-circle" size={iconSize.md} color={ROJO} />
                          </TouchableOpacity>
                        )}
                      </View>
                    );
                  })}
                </View>
              );
            })}

            {/* Total dentro de la misma tarjeta: es el cierre natural
                de la lista, no un bloque aparte. */}
            <View style={{
              flexDirection: 'row', alignItems: 'baseline',
              justifyContent: 'space-between',
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.md,
              borderTopWidth: 1, borderTopColor: '#E5E7EB',
              backgroundColor: '#FAFBFC',
            }}>
              <Text
                style={{ color: TEXTO, fontWeight: '700', fontSize: fontSize.base }}
                allowFontScaling={false}
              >
                Total
              </Text>
              <Text
                style={{ color: ROJO, fontWeight: 'bold', fontSize: fontSize.xl }}
                allowFontScaling={false}
              >
                ${pedido.totalCuenta.toLocaleString()}
              </Text>
            </View>
          </View>
        );

        // ── Acciones ─────────────────────────────
        const acciones = (puedeAgregarRonda || puedeCancelar || puedeEntregar) && (
          <View style={{
            paddingHorizontal: spacing.md,
            paddingTop: spacing.md,
            paddingBottom: espacioInferior,
            borderTopWidth: 1, borderTopColor: LINEA,
            backgroundColor: '#fff',
            gap: spacing.sm,
          }}>
            {/* Va de primero: es la acción más frecuente al abrir
                esta pantalla. */}
            {puedeEntregar && (
              <Button
                label={
                  rondasPendientes > 1
                    ? `Ya entregué todo (${rondasPendientes} rondas)`
                    : 'Ya entregué en la mesa'
                }
                variant="primary"
                size="lg"
                fullWidth
                onPress={() => handleMarcarEntregado(rondasPendientes)}
              />
            )}

            {puedeAgregarRonda && (
              <Button
                label="Agregar más items"
                variant="secondary"
                size="lg"
                fullWidth
                onPress={handleAgregarRonda}
              />
            )}

            {/* Sin artículos no hay nada más que hacer acá: se
                promueve a botón para que sea obvio que es la única
                salida, igual que en el escritorio. */}
            {puedeCancelar && totalArticulos === 0 ? (
              <Button
                label="Cancelar pedido y liberar mesa"
                variant="danger"
                size="lg"
                fullWidth
                onPress={handleCancelar}
              />
            ) : puedeCancelar && (
              <TouchableOpacity
                onPress={handleCancelar}
                style={{ alignItems: 'center', paddingVertical: spacing.sm }}
                hitSlop={8}
              >
                <Text
                  style={{ color: GRIS, fontSize: fontSize.sm, fontWeight: '600' }}
                  allowFontScaling={false}
                >
                  Cancelar pedido
                </Text>
              </TouchableOpacity>
            )}
          </View>
        );

        if (showSideBySide) {
          return (
            <View style={{ flex: 1, flexDirection: 'row' }}>
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ padding: spacing.md }}
                refreshControl={
                  <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[ROJO]} />
                }
              >
                {listaItems}
              </ScrollView>

              <View style={{
                backgroundColor: '#fff',
                borderLeftWidth: 1, borderColor: LINEA,
                width: s(300),
                justifyContent: 'flex-end',
              }}>
                {acciones}
              </View>
            </View>
          );
        }

        return (
          <View style={{ flex: 1 }}>
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ padding: spacing.md }}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[ROJO]} />
              }
            >
              {listaItems}
            </ScrollView>
            {acciones}
          </View>
        );
      })()}
    </View>
  );
}