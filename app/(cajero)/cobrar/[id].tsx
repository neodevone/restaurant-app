// app/(cajero)/cobrar/[id].tsx
//
// Esta pantalla se abre DESPUÉS de que el cajero ejecutó iniciarCobro.
// La mesa ya está en Sucia desde ese momento.
// Aquí solo se registra el pago (puede ser parcial o mixto).

import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView,
  TouchableOpacity, TextInput,
  Alert, Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { pedidosApi } from '../../../src/api/pedidos.api';
import { pagosApi } from '../../../src/api/pagos.api';
import { getErrorMessage } from '../../../src/api/client';
import { useResponsive } from '../../../src/hooks/useResponsive';
import { Card } from '../../../src/components/ui/Card';
import { Badge } from '../../../src/components/ui/Badge';
import { Button } from '../../../src/components/ui/Button';
import { LoadingScreen, LoadingOverlay } from '../../../src/components/ui/LoadingScreen';
import { Pedido, DetallePedido, ResumenPago, MetodoPago } from '../../../src/types';

export default function CobrarScreen() {
  const { id }   = useLocalSearchParams<{ id: string }>();
  const router   = useRouter();
  const { isTablet, isLandscape, fontSize } = useResponsive();

  // ── Estado ────────────────────────────────────────

  const [pedido,       setPedido]       = useState<Pedido | null>(null);
  const [detalle,      setDetalle]      = useState<DetallePedido[]>([]);
  const [resumenPago,  setResumenPago]  = useState<ResumenPago | null>(null);
  const [metodos,      setMetodos]      = useState<MetodoPago[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [loadingPago,  setLoadingPago]  = useState(false);

  // Formulario de pago
  const [metodoSelec,  setMetodoSelec]  = useState<MetodoPago | null>(null);
  const [montoPagado,  setMontoPagado]  = useState('');
  const [propina,      setPropina]      = useState('');
  const [referencia,   setReferencia]   = useState('');
  const [modalVisible, setModalVisible] = useState(false);

  // ── Cargar datos ──────────────────────────────────

  const cargarDatos = useCallback(async () => {
    if (!id) return;
    try {
      const [p, d, r, m] = await Promise.all([
        pedidosApi.obtener(id),
        pedidosApi.detalle(id),
        pagosApi.resumenPedido(id),
        pagosApi.metodos(),
      ]);
      setPedido(p);
      setDetalle(d);
      setResumenPago(r);
      setMetodos(m);
      // Pre-llenar con el saldo pendiente
      setMontoPagado(r.saldoPendiente.toString());
    } catch {
      Alert.alert('Error', 'No se pudo cargar el pedido');
      router.back();
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  // ── Helpers ───────────────────────────────────────

  const montoNum   = parseFloat(montoPagado) || 0;
  const propinaNum = parseFloat(propina)     || 0;
  const saldo      = resumenPago?.saldoPendiente ?? 0;
  const vuelto     = Math.max(0, montoNum - saldo);

  const iconoMetodo: Record<string, string> = {
    Efectivo: '💵',
    Tarjeta:  '💳',
    Digital:  '📱',
    Otro:     '🏦',
  };

  // ── Registrar pago ────────────────────────────────
  // La mesa ya está en Sucia — aquí solo entra el dinero.

  async function handlePagar() {
    if (!pedido || !metodoSelec) {
      Alert.alert('Método de pago', 'Selecciona un método de pago');
      return;
    }
    if (montoNum <= 0) {
      Alert.alert('Monto inválido', 'Ingresa un monto mayor a 0');
      return;
    }

    setLoadingPago(true);
    try {
      const result = await pagosApi.registrar({
        pedidoID:          pedido.pedidoID,
        metodoID:          metodoSelec.metodoID,
        montoPagado:       montoNum,
        propina:           propinaNum || undefined,
        referenciaExterna: referencia || undefined,
      });

      setModalVisible(false);

      if (result.resumen.pagadoCompletamente) {
        Alert.alert(
          '✅ Pago completado',
          vuelto > 0
            ? `Vuelto: $${vuelto.toLocaleString()}`
            : 'Cuenta cerrada correctamente',
          [{
            text: 'OK',
            onPress: () => router.replace('/(cajero)'),
          }]
        );
      } else {
        // Pago parcial — recargar y esperar el siguiente pago
        await cargarDatos();
        setMontoPagado(result.resumen.saldoPendiente.toString());
        Alert.alert(
          '💳 Pago parcial registrado',
          `Saldo pendiente: $${result.resumen.saldoPendiente.toLocaleString()}`
        );
      }
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setLoadingPago(false);
    }
  }

  // ── Modal de pago ─────────────────────────────────

  function renderModalPago() {
    return (
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-3xl p-6">
            <LoadingOverlay visible={loadingPago} />

            {/* Handle */}
            <View className="w-12 h-1 bg-gray-300 rounded-full
                             self-center mb-5" />

            <Text
              className="text-dark font-bold mb-4"
              style={{ fontSize: fontSize.xl }}
            >
              Registrar pago
            </Text>

            {/* Saldo a pagar */}
            <Card variant="flat" className="mb-4">
              <View className="flex-row justify-between items-center">
                <Text className="text-gray-500" style={{ fontSize: fontSize.sm }}>
                  Saldo pendiente
                </Text>
                <Text
                  className="text-primary font-bold"
                  style={{ fontSize: fontSize.xl }}
                >
                  ${saldo.toLocaleString()}
                </Text>
              </View>
            </Card>

            {/* Métodos de pago */}
            <Text
              className="text-dark font-semibold mb-3"
              style={{ fontSize: fontSize.base }}
            >
              Método de pago
            </Text>
            <View className="flex-row flex-wrap gap-2 mb-4">
              {metodos.map(metodo => (
                <TouchableOpacity
                  key={metodo.metodoID}
                  onPress={() => setMetodoSelec(metodo)}
                  className={`
                    flex-row items-center gap-2 px-4 py-3
                    rounded-xl border-2
                    ${metodoSelec?.metodoID === metodo.metodoID
                      ? 'bg-primary border-primary'
                      : 'bg-white border-gray-200'
                    }
                  `}
                >
                  <Text style={{ fontSize: 18 }}>
                    {iconoMetodo[metodo.tipo] ?? '💰'}
                  </Text>
                  <Text
                    className={`font-semibold ${
                      metodoSelec?.metodoID === metodo.metodoID
                        ? 'text-white'
                        : 'text-dark'
                    }`}
                    style={{ fontSize: fontSize.sm }}
                  >
                    {metodo.nombre}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Monto recibido */}
            <Text
              className="text-dark font-semibold mb-2"
              style={{ fontSize: fontSize.base }}
            >
              Monto recibido
            </Text>
            <View className="flex-row items-center bg-neutral
                             border-2 border-primary rounded-xl px-4 mb-2">
              <Text
                className="text-primary font-bold mr-2"
                style={{ fontSize: fontSize.xl }}
              >
                $
              </Text>
              <TextInput
                className="flex-1 text-dark font-bold py-4"
                style={{ fontSize: fontSize.xl }}
                value={montoPagado}
                onChangeText={setMontoPagado}
                keyboardType="numeric"
                selectTextOnFocus
              />
            </View>

            {/* Vuelto */}
            {vuelto > 0 && (
              <View className="bg-success/10 rounded-xl px-4 py-3
                               mb-3 flex-row justify-between">
                <Text
                  className="text-success font-semibold"
                  style={{ fontSize: fontSize.base }}
                >
                  Vuelto
                </Text>
                <Text
                  className="text-success font-bold"
                  style={{ fontSize: fontSize.xl }}
                >
                  ${vuelto.toLocaleString()}
                </Text>
              </View>
            )}

            {/* Propina */}
            <View className="flex-row items-center gap-3 mb-4">
              <Text className="text-gray-500" style={{ fontSize: fontSize.sm }}>
                Propina (opcional)
              </Text>
              <View className="flex-row items-center bg-white
                               border border-gray-200 rounded-xl px-3 flex-1">
                <Text className="text-gray-400 mr-1">$</Text>
                <TextInput
                  className="flex-1 py-2 text-dark"
                  style={{ fontSize: fontSize.base }}
                  value={propina}
                  onChangeText={setPropina}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            </View>

            {/* Referencia para tarjeta/digital */}
            {metodoSelec &&
             ['Tarjeta', 'Digital'].includes(metodoSelec.tipo) && (
              <View className="mb-4">
                <Text
                  className="text-gray-500 mb-2"
                  style={{ fontSize: fontSize.sm }}
                >
                  # Referencia / Aprobación
                </Text>
                <TextInput
                  className="bg-white border border-gray-200
                             rounded-xl px-4 py-3 text-dark"
                  style={{ fontSize: fontSize.base }}
                  value={referencia}
                  onChangeText={setReferencia}
                  placeholder="Opcional"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            )}

            {/* Botones */}
            <View className="gap-3">
              <Button
                label={`Cobrar $${Math.min(montoNum, saldo).toLocaleString()}`}
                variant="success"
                size="xl"
                fullWidth
                loading={loadingPago}
                onPress={handlePagar}
              />
              <Button
                label="Cancelar"
                variant="ghost"
                size="lg"
                fullWidth
                onPress={() => setModalVisible(false)}
              />
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  // ── Render ────────────────────────────────────────

  if (loading) return <LoadingScreen mensaje="Cargando cuenta..." />;
  if (!pedido || !resumenPago) return null;

  const showSideBySide = isTablet && isLandscape;

  return (
    <View className="flex-1 bg-neutral">

      {/* ── Header ───────────────────────────── */}
      <View className="bg-white border-b border-gray-100 px-4 py-3">
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            onPress={() => router.back()}
            className="bg-neutral p-2 rounded-xl"
          >
            <Ionicons name="arrow-back" size={22} color="#1C2833" />
          </TouchableOpacity>

          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text
                className="text-dark font-bold"
                style={{ fontSize: fontSize.lg }}
              >
                {pedido.mesaAlias ?? 'Para llevar'}
              </Text>
              <Text className="text-gray-400" style={{ fontSize: fontSize.sm }}>
                Pedido #{pedido.numeroPedido}
              </Text>
            </View>
            <Text className="text-gray-400" style={{ fontSize: fontSize.xs }}>
              {pedido.mesero} • {pedido.numeroPersonas} personas
            </Text>
          </View>

          <Badge
            label={pedido.estadoPedido}
            variant={
              pedido.estadoPedido === 'Por Pagar' ? 'warning' :
              pedido.estadoPedido === 'Pagado'    ? 'success' :
              'primary'
            }
            size="md"
          />
        </View>
      </View>

      <View className={`flex-1 ${showSideBySide ? 'flex-row' : 'flex-col'}`}>

        {/* ── Panel izquierdo — detalle ─────── */}
        <ScrollView
          className={showSideBySide ? 'flex-1' : 'flex-1'}
          contentContainerStyle={{ padding: 16 }}
        >
          {!!pedido?.notasGenerales && (
            <View className="flex-row items-start gap-2 bg-warning/10
                             rounded-xl px-3 py-2 mb-4">
              <Ionicons name="alert-circle" size={16} color="#B45309" />
              <Text className="text-warning font-semibold flex-1" style={{ fontSize: fontSize.xs }}>
                {pedido.notasGenerales}
              </Text>
            </View>
          )}

          <Card variant="default" className="mb-4">
            <Text
              className="text-dark font-bold mb-3"
              style={{ fontSize: fontSize.base }}
            >
              Detalle del pedido
            </Text>

            {detalle.map(item => (
              <View
                key={item.detalleID}
                className="flex-row items-center gap-3
                           py-2 border-b border-gray-50"
              >
                <View className="bg-primary/10 w-8 h-8 rounded-lg
                                 items-center justify-center">
                  <Text
                    className="text-primary font-bold"
                    style={{ fontSize: fontSize.xs }}
                  >
                    {item.cantidad}
                  </Text>
                </View>

                <View className="flex-1">
                  <Text
                    className="text-dark font-semibold"
                    style={{ fontSize: fontSize.sm }}
                    numberOfLines={1}
                  >
                    {item.articulo}
                  </Text>
                  {item.notasEspeciales && (
                    <Text
                      className="text-gray-400"
                      style={{ fontSize: fontSize.xs }}
                    >
                      {item.notasEspeciales}
                    </Text>
                  )}
                </View>

                <Text
                  className="text-dark font-semibold"
                  style={{ fontSize: fontSize.sm }}
                >
                  ${item.subtotal.toLocaleString()}
                </Text>
              </View>
            ))}
          </Card>

          {/* Pagos ya registrados (pago mixto / parcial) */}
          {resumenPago.pagosRegistrados.length > 0 && (
            <Card variant="default" className="mb-4">
              <Text
                className="text-dark font-bold mb-3"
                style={{ fontSize: fontSize.base }}
              >
                Pagos registrados
              </Text>
              {resumenPago.pagosRegistrados.map(pago => (
                <View
                  key={pago.pagoID}
                  className="flex-row items-center justify-between
                             py-2 border-b border-gray-50"
                >
                  <View className="flex-row items-center gap-2">
                    <Text style={{ fontSize: 18 }}>
                      {iconoMetodo[pago.metodoTipo] ?? '💰'}
                    </Text>
                    <Text className="text-dark" style={{ fontSize: fontSize.sm }}>
                      {pago.metodoNombre}
                    </Text>
                  </View>
                  <Text
                    className="text-success font-bold"
                    style={{ fontSize: fontSize.base }}
                  >
                    ${pago.montoPagado.toLocaleString()}
                  </Text>
                </View>
              ))}
            </Card>
          )}
        </ScrollView>

        {/* ── Panel derecho — totales + cobrar ─ */}
        <View className={`
          bg-white border-t border-gray-100 p-4
          ${showSideBySide ? 'w-80 border-l border-t-0' : ''}
        `}>
          {/* Totales */}
          <View className="gap-2 mb-4">
            {[
              { label: 'Subtotal',  value: pedido.subtotal,        color: 'text-dark'    },
              { label: 'IVA 19%',   value: pedido.totalImpuestos,  color: 'text-dark'    },
              { label: 'Descuento', value: -pedido.totalDescuento, color: 'text-success' },
            ].map(({ label, value, color }) => (
              <View key={label} className="flex-row justify-between">
                <Text className="text-gray-400" style={{ fontSize: fontSize.sm }}>
                  {label}
                </Text>
                <Text className={color} style={{ fontSize: fontSize.sm }}>
                  ${Math.abs(value).toLocaleString()}
                </Text>
              </View>
            ))}

            <View className="flex-row justify-between
                             pt-2 border-t border-gray-200">
              <Text
                className="text-dark font-bold"
                style={{ fontSize: fontSize.lg }}
              >
                Total
              </Text>
              <Text
                className="text-primary font-bold"
                style={{ fontSize: fontSize.lg }}
              >
                ${pedido.totalCuenta.toLocaleString()}
              </Text>
            </View>

            {/* Saldo pendiente */}
            {!resumenPago.pagadoCompletamente && (
              <View className="flex-row justify-between bg-warning/10
                               rounded-xl px-3 py-2 mt-1">
                <Text
                  className="text-warning font-bold"
                  style={{ fontSize: fontSize.base }}
                >
                  Pendiente
                </Text>
                <Text
                  className="text-warning font-bold"
                  style={{ fontSize: fontSize.lg }}
                >
                  ${resumenPago.saldoPendiente.toLocaleString()}
                </Text>
              </View>
            )}
          </View>

          {/* Botón cobrar */}
          {!resumenPago.pagadoCompletamente ? (
            <Button
              label="💳  Registrar pago"
              variant="primary"
              size="xl"
              fullWidth
              onPress={() => setModalVisible(true)}
            />
          ) : (
            <View className="bg-success/10 rounded-2xl p-4 items-center">
              <Ionicons name="checkmark-circle" size={40} color="#1E8449" />
              <Text
                className="text-success font-bold mt-2"
                style={{ fontSize: fontSize.lg }}
              >
                Cuenta pagada ✅
              </Text>
            </View>
          )}
        </View>
      </View>

      {renderModalPago()}
    </View>
  );
}