// app/(cajero)/turno.tsx

import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView,
  TextInput, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { turnosApi } from '../../src/api/turnos.api';
import { getErrorMessage } from '../../src/api/client';
import { useResponsive } from '../../src/hooks/useResponsive';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { Badge } from '../../src/components/ui/Badge';
import { LoadingScreen, LoadingOverlay } from '../../src/components/ui/LoadingScreen';
import { Turno } from '../../src/types';

export default function TurnoScreen() {
  const { isTablet, fontSize } = useResponsive();

  const [turno,          setTurno]          = useState<Turno | null>(null);
  const [resumen,        setResumen]        = useState<any>(null);
  const [loading,        setLoading]        = useState(true);
  const [loadingAccion,  setLoadingAccion]  = useState(false);

  // Formulario apertura
  const [montoInicial,   setMontoInicial]   = useState('');

  // Formulario cierre
  const [montoFinal,     setMontoFinal]     = useState('');
  const [observaciones,  setObservaciones]  = useState('');

  // ── Cargar turno ──────────────────────────────────

  const cargarTurno = useCallback(async () => {
    try {
      const t = await turnosApi.activo();
      setTurno(t);
      if (t) {
        const r = await turnosApi.resumen(t.turnoID);
        setResumen(r);
      }
    } catch {
      /* silencioso */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarTurno();
  }, [cargarTurno]);

  // ── Abrir turno ───────────────────────────────────

  async function handleAbrirTurno() {
    const monto = parseFloat(montoInicial) || 0;
    Alert.alert(
      'Abrir turno',
      `¿Confirmas abrir turno con $${monto.toLocaleString()} en caja?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Abrir turno',
          onPress: async () => {
            setLoadingAccion(true);
            try {
              const t = await turnosApi.abrir(monto);
              setTurno(t);
              setMontoInicial('');
              Alert.alert('✅ Turno abierto', 'El turno fue abierto correctamente');
            } catch (err) {
              Alert.alert('Error', getErrorMessage(err));
            } finally {
              setLoadingAccion(false);
            }
          },
        },
      ]
    );
  }

  // ── Cerrar turno ──────────────────────────────────

  async function handleCerrarTurno() {
    if (!turno) return;
    const monto = parseFloat(montoFinal) || 0;

    Alert.alert(
      'Cerrar turno',
      `¿Confirmas el cierre con $${monto.toLocaleString()} contados en caja?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar turno',
          style: 'destructive',
          onPress: async () => {
            setLoadingAccion(true);
            try {
              const t = await turnosApi.cerrar(
                turno.turnoID,
                monto,
                observaciones || undefined
              );
              setTurno(null);
              setResumen(null);

              const dif = t.diferencia ?? 0;
              Alert.alert(
                '🏦 Turno cerrado',
                [
                  `Ventas totales: $${t.totalVentas.toLocaleString()}`,
                  `Efectivo: $${t.totalEfectivo.toLocaleString()}`,
                  `Tarjeta: $${t.totalTarjeta.toLocaleString()}`,
                  `Diferencia: ${dif >= 0 ? '+' : ''}$${dif.toLocaleString()}`,
                ].join('\n')
              );
            } catch (err) {
              Alert.alert('Error', getErrorMessage(err));
            } finally {
              setLoadingAccion(false);
            }
          },
        },
      ]
    );
  }

  // ── Render ────────────────────────────────────────

  if (loading) return <LoadingScreen mensaje="Cargando turno..." />;

  return (
    <ScrollView className="flex-1 bg-neutral"
      contentContainerStyle={{ padding: 16 }}
    >
      <LoadingOverlay visible={loadingAccion} />

      {!turno ? (
        /* ── Sin turno — formulario apertura ── */
        <Card variant="elevated" className="max-w-lg self-center w-full">
          <View className="items-center mb-6">
            <Text style={{ fontSize: 64 }}>🏦</Text>
            <Text className="text-dark font-bold mt-3"
              style={{ fontSize: fontSize.xl }}
            >
              Abrir turno de caja
            </Text>
            <Text className="text-gray-400 text-center mt-1"
              style={{ fontSize: fontSize.sm }}
            >
              Ingresa el efectivo con que inicia la caja hoy
            </Text>
          </View>

          <Text className="text-dark font-semibold mb-2"
            style={{ fontSize: fontSize.base }}
          >
            Monto inicial en caja
          </Text>

          <View className="flex-row items-center bg-neutral
                           border-2 border-primary rounded-xl
                           px-4 mb-6">
            <Text className="text-primary font-bold mr-2"
              style={{ fontSize: fontSize.xl }}
            >
              $
            </Text>
            <TextInput
              className="flex-1 text-dark font-bold py-4"
              style={{ fontSize: fontSize.xl }}
              value={montoInicial}
              onChangeText={setMontoInicial}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor="#9CA3AF"
            />
          </View>

          <Button
            label="Abrir turno"
            variant="primary"
            size="xl"
            fullWidth
            loading={loadingAccion}
            onPress={handleAbrirTurno}
          />
        </Card>

      ) : (
        /* ── Con turno — resumen y cierre ─────── */
        <>
          {/* Estado del turno */}
          <Card variant="elevated" className="mb-4">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-dark font-bold"
                style={{ fontSize: fontSize.xl }}
              >
                Turno activo
              </Text>
              <Badge label="Abierto" variant="success" size="lg" dot />
            </View>

            <View className="flex-row flex-wrap gap-3">
              {[
                {
                  icono: '🕐',
                  label: 'Apertura',
                  value: format(
                    new Date(turno.fechaApertura),
                    'HH:mm dd/MM',
                    { locale: es }
                  ),
                },
                {
                  icono: '💵',
                  label: 'Monto inicial',
                  value: `$${turno.montoInicial.toLocaleString()}`,
                },
              ].map(({ icono, label, value }) => (
                <View key={label}
                  className="bg-neutral rounded-xl px-4 py-3 flex-1"
                >
                  <Text style={{ fontSize: 24 }}>{icono}</Text>
                  <Text className="text-gray-400 mt-1"
                    style={{ fontSize: fontSize.xs }}
                  >
                    {label}
                  </Text>
                  <Text className="text-dark font-bold"
                    style={{ fontSize: fontSize.base }}
                  >
                    {value}
                  </Text>
                </View>
              ))}
            </View>
          </Card>

          {/* Resumen de ventas del turno */}
          {resumen && (
            <Card variant="default" className="mb-4">
              <Text className="text-dark font-bold mb-3"
                style={{ fontSize: fontSize.lg }}
              >
                Ventas del turno
              </Text>

              <View className="flex-row flex-wrap gap-3 mb-4">
                {[
                  {
                    label: 'Total ventas',
                    value: `$${turno.totalVentas.toLocaleString()}`,
                    color: 'bg-primary text-white',
                    big:   true,
                  },
                  {
                    label: 'Pedidos',
                    value: resumen.resumen?.totalPedidos ?? 0,
                    color: 'bg-secondary/20 text-secondary',
                    big:   false,
                  },
                  {
                    label: 'Ticket promedio',
                    value: `$${Math.round(
                      resumen.resumen?.ticketPromedio ?? 0
                    ).toLocaleString()}`,
                    color: 'bg-neutral text-dark',
                    big:   false,
                  },
                ].map(({ label, value, color, big }) => (
                  <View
                    key={label}
                    className={`
                      ${color.split(' ')[0]}
                      rounded-xl px-4 py-3
                      ${big ? 'w-full' : 'flex-1'}
                    `}
                  >
                    <Text className={`${color.split(' ')[1]} font-bold`}
                      style={{ fontSize: big ? fontSize.xxl : fontSize.lg }}
                    >
                      {value}
                    </Text>
                    <Text className={`${color.split(' ')[1]} opacity-70`}
                      style={{ fontSize: fontSize.xs }}
                    >
                      {label}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Por método de pago */}
              {resumen.porMetodo?.map((m: any) => (
                <View key={m.metodo}
                  className="flex-row items-center justify-between
                             py-2 border-b border-gray-50"
                >
                  <Text className="text-gray-500"
                    style={{ fontSize: fontSize.sm }}
                  >
                    {m.metodo}
                  </Text>
                  <Text className="text-dark font-semibold"
                    style={{ fontSize: fontSize.sm }}
                  >
                    ${m.totalMonto.toLocaleString()}
                  </Text>
                </View>
              ))}
            </Card>
          )}

          {/* Formulario cierre */}
          <Card variant="elevated">
            <Text className="text-dark font-bold mb-1"
              style={{ fontSize: fontSize.lg }}
            >
              Cerrar turno
            </Text>
            <Text className="text-gray-400 mb-4"
              style={{ fontSize: fontSize.sm }}
            >
              Cuenta el efectivo en caja e ingresa el total
            </Text>

            <Text className="text-dark font-semibold mb-2"
              style={{ fontSize: fontSize.base }}
            >
              Efectivo contado en caja
            </Text>

            <View className="flex-row items-center bg-neutral
                             border-2 border-primary rounded-xl
                             px-4 mb-4">
              <Text className="text-primary font-bold mr-2"
                style={{ fontSize: fontSize.xl }}
              >
                $
              </Text>
              <TextInput
                className="flex-1 text-dark font-bold py-4"
                style={{ fontSize: fontSize.xl }}
                value={montoFinal}
                onChangeText={setMontoFinal}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <Text className="text-dark font-semibold mb-2"
              style={{ fontSize: fontSize.base }}
            >
              Observaciones (opcional)
            </Text>
            <TextInput
              className="bg-neutral border border-gray-200
                         rounded-xl px-4 py-3 text-dark mb-6"
              style={{ fontSize: fontSize.sm }}
              value={observaciones}
              onChangeText={setObservaciones}
              placeholder="Novedades del turno..."
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={3}
            />

            <Button
              label="Cerrar turno y cuadrar caja"
              variant="danger"
              size="xl"
              fullWidth
              loading={loadingAccion}
              onPress={handleCerrarTurno}
            />
          </Card>
        </>
      )}
    </ScrollView>
  );
}
