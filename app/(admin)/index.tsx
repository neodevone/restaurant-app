// app/(admin)/index.tsx

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView,
  RefreshControl, TouchableOpacity,
  AppState, AppStateStatus,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { telemetriaApi } from '../../src/api/telemetria.api';
import { useResponsive } from '../../src/hooks/useResponsive';
import { useSocketAdmin } from '../../src/hooks/useSocket';
import { MetricaCard } from '../../src/components/dashboard/MetricaCard';
import { GraficaHoras } from '../../src/components/dashboard/GraficaHoras';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { SemaforoBadge } from '../../src/components/ui/Badge';
import { LoadingScreen } from '../../src/components/ui/LoadingScreen';
import { CONFIG } from '../../src/constants/config';
import {
  MetricasHoy, VentaPorHora, RendimientoMesero,
  TopArticulo, EstadoMesasResumen, AlertaKDS,
} from '../../src/types';

export default function DashboardScreen() {
  const { isTablet, isLandscape, fontSize, columnasMesas } = useResponsive();

  // ── Estado ────────────────────────────────────────

  const [metricas,     setMetricas]     = useState<MetricasHoy | null>(null);
  const [porHora,      setPorHora]      = useState<VentaPorHora[]>([]);
  const [meseros,      setMeseros]      = useState<RendimientoMesero[]>([]);
  const [articulos,    setArticulos]    = useState<TopArticulo[]>([]);
  const [estadoMesas,  setEstadoMesas]  = useState<EstadoMesasResumen | null>(null);
  const [alertas,      setAlertas]      = useState<AlertaKDS[]>([]);
  const [semanal,      setSemanal]      = useState<any[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);
  const [ultimaActual, setUltimaActual] = useState<Date | null>(null);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appState    = useRef<AppStateStatus>(AppState.currentState);

  // ── WebSocket — alertas KDS en tiempo real ────────

  useSocketAdmin({
    onAlertaKDS: useCallback((data: any) => {
      setAlertas(prev => {
        const existe = prev.find(a => a.comandaID === data.comandaID);
        if (existe) return prev;
        return [data, ...prev];
      });
    }, []),
  });

  // ── Cargar dashboard ──────────────────────────────

  const cargarDashboard = useCallback(async (silencioso = false) => {
    if (!silencioso) setLoading(true);
    try {
      const data = await telemetriaApi.dashboard();
      setMetricas(data.metricas);
      setPorHora(data.porHora);
      setMeseros(data.porMesero);
      setArticulos(data.topArticulos);
      setEstadoMesas(data.mesas);
      setAlertas(data.alertas);
      setSemanal(data.semanal);
      setUltimaActual(new Date());
    } catch { /* silencioso */ }
    finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    cargarDashboard();

    // Auto-refresh cada 30 segundos
    intervalRef.current = setInterval(() => {
      cargarDashboard(true);
    }, CONFIG.DASHBOARD_REFRESH);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [cargarDashboard]);

  // Refrescar al volver del background
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (
        appState.current.match(/inactive|background/) &&
        next === 'active'
      ) {
        cargarDashboard(true);
      }
      appState.current = next;
    });
    return () => sub.remove();
  }, []);

  function handleRefresh() {
    setRefreshing(true);
    cargarDashboard();
  }

  // ── Render ────────────────────────────────────────

  if (loading) return <LoadingScreen mensaje="Cargando dashboard..." />;

  const isTabletLandscape = isTablet && isLandscape;

  return (
    <ScrollView
      className="flex-1 bg-neutral"
      contentContainerStyle={{ padding: 16 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          colors={['#1B4F72']}
          tintColor="#1B4F72"
        />
      }
    >
      {/* ── Fecha y última actualización ──────── */}
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-dark font-bold"
            style={{ fontSize: fontSize.xl }}
          >
            {format(new Date(), "EEEE d 'de' MMMM", { locale: es })}
          </Text>
          <Text className="text-gray-400"
            style={{ fontSize: fontSize.xs }}
          >
            Actualizado{' '}
            {ultimaActual
              ? format(ultimaActual, 'HH:mm:ss', { locale: es })
              : '...'
            }
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => cargarDashboard(true)}
          className="bg-primary/10 p-3 rounded-xl"
        >
          <Ionicons name="refresh" size={20} color="#1B4F72" />
        </TouchableOpacity>
      </View>

      {/* ── Alertas KDS — si hay comandas rojas ── */}
      {alertas.filter(a => a.semaforo === 'ROJO').length > 0 && (
        <Card variant="default"
          className="mb-4 border-2 border-danger bg-red-50"
        >
          <View className="flex-row items-center gap-2 mb-3">
            <Text style={{ fontSize: 20 }}>🚨</Text>
            <Text className="text-danger font-bold"
              style={{ fontSize: fontSize.base }}
            >
              {alertas.filter(a => a.semaforo === 'ROJO').length} comandas demoradas
            </Text>
          </View>

          {alertas
            .filter(a => a.semaforo === 'ROJO')
            .map(alerta => (
              <View
                key={alerta.comandaID}
                className="flex-row items-center justify-between
                           py-2 border-b border-red-100"
              >
                <View>
                  <Text className="text-dark font-semibold"
                    style={{ fontSize: fontSize.sm }}
                  >
                    {alerta.mesaAlias ?? 'Para llevar'} — Pedido #{alerta.numeroPedido}
                  </Text>
                  <Text className="text-gray-500"
                    style={{ fontSize: fontSize.xs }}
                  >
                    Estado: {alerta.estado}
                  </Text>
                </View>
                <SemaforoBadge
                  semaforo={alerta.semaforo}
                  minutos={alerta.minutosDesdeEnvio}
                />
              </View>
            ))
          }
        </Card>
      )}

      {/* ── Métricas principales ──────────────── */}
      {metricas && (
        <>
          {/* Fila 1 */}
          <View className="flex-row gap-3 mb-3">
            <MetricaCard
              titulo="Ventas hoy"
              valor={`$${(metricas.ventasHoy / 1000).toFixed(0)}k`}
              subtitulo={`${metricas.pedidosHoy} pedidos`}
              icono="💰"
              color="primary"
              tendencia="up"
            />
            <MetricaCard
              titulo="Ticket promedio"
              valor={`$${Math.round(metricas.ticketPromedio).toLocaleString()}`}
              subtitulo="por mesa"
              icono="🧾"
              color="secondary"
            />
          </View>

          {/* Fila 2 */}
          <View className="flex-row gap-3 mb-4">
            <MetricaCard
              titulo="Mesas activas"
              valor={metricas.mesasActivas}
              subtitulo={`${estadoMesas?.libres ?? 0} libres`}
              icono="🪑"
              color="success"
            />
            <MetricaCard
              titulo="Cocina"
              valor={metricas.comandasPendientes}
              subtitulo={`${metricas.promedioMinutosCocina.toFixed(1)}m promedio`}
              icono="👨‍🍳"
              color={metricas.comandasPendientes > 5 ? 'warning' : 'success'}
            />
          </View>

          {/* Fila 3 */}
          <View className="flex-row gap-3 mb-4">
            <MetricaCard
              titulo="Propinas"
              valor={`$${Math.round(metricas.totalPropinas).toLocaleString()}`}
              subtitulo="del día"
              icono="🤝"
              color="success"
            />
            <MetricaCard
              titulo="Alertas KDS"
              valor={alertas.filter(a => a.semaforo !== 'VERDE').length}
              subtitulo={`${alertas.filter(a => a.semaforo === 'ROJO').length} críticas`}
              icono="⚠️"
              color={
                alertas.filter(a => a.semaforo === 'ROJO').length > 0
                  ? 'danger'
                  : 'warning'
              }
            />
          </View>
        </>
      )}

      {/* ── Estado de mesas ───────────────────── */}
      {estadoMesas && (
        <Card variant="default" className="mb-4">
          <Text className="text-dark font-bold mb-4"
            style={{ fontSize: fontSize.lg }}
          >
            🪑 Estado del salón
          </Text>

          <View className="flex-row flex-wrap gap-3">
            {[
              { label: 'Libres',       value: estadoMesas.libres,       color: 'bg-success',       text: 'text-white' },
              { label: 'Ocupadas',     value: estadoMesas.ocupadas,     color: 'bg-primary',       text: 'text-white' },
              { label: 'Cuenta',       value: estadoMesas.cuentaPedida, color: 'bg-warning',       text: 'text-white' },
              { label: 'Sucias',       value: estadoMesas.sucias,       color: 'bg-gray-400',      text: 'text-white' },
              { label: 'Reservadas',   value: estadoMesas.reservadas,   color: 'bg-secondary',     text: 'text-white' },
            ].map(({ label, value, color, text }) => (
              <View
                key={label}
                className={`${color} rounded-xl px-4 py-3 items-center flex-1`}
              >
                <Text className={`${text} font-bold`}
                  style={{ fontSize: fontSize.xl }}
                >
                  {value}
                </Text>
                <Text className={`${text} opacity-80`}
                  style={{ fontSize: fontSize.xs }}
                >
                  {label}
                </Text>
              </View>
            ))}
          </View>

          {/* Barra de ocupación */}
          <View className="mt-4">
            <View className="flex-row justify-between mb-1">
              <Text className="text-gray-400"
                style={{ fontSize: fontSize.xs }}
              >
                Ocupación
              </Text>
              <Text className="text-primary font-semibold"
                style={{ fontSize: fontSize.xs }}
              >
                {estadoMesas.total > 0
                  ? Math.round(
                      (estadoMesas.ocupadas + estadoMesas.cuentaPedida) /
                      estadoMesas.total * 100
                    )
                  : 0
                }%
              </Text>
            </View>
            <View className="bg-gray-200 rounded-full h-3">
              <View
                className="bg-primary rounded-full h-3"
                style={{
                  width: estadoMesas.total > 0
                    ? `${Math.round(
                        (estadoMesas.ocupadas + estadoMesas.cuentaPedida) /
                        estadoMesas.total * 100
                      )}%`
                    : '0%',
                }}
              />
            </View>
          </View>
        </Card>
      )}

      {/* ── Gráfica ventas por hora ───────────── */}
      <Card variant="default" className="mb-4">
        <Text className="text-dark font-bold mb-4"
          style={{ fontSize: fontSize.lg }}
        >
          📈 Ventas por hora
        </Text>
        <GraficaHoras datos={porHora} />
      </Card>

      {/* ── Layout lado a lado en tablet ─────── */}
      <View className={`gap-4 ${isTabletLandscape ? 'flex-row' : 'flex-col'}`}>

        {/* Top artículos */}
        <Card variant="default"
          className={isTabletLandscape ? 'flex-1' : ''}
        >
          <Text className="text-dark font-bold mb-3"
            style={{ fontSize: fontSize.lg }}
          >
            🏆 Top artículos
          </Text>

          {articulos.slice(0, 6).map((art, idx) => (
            <View
              key={art.articuloID}
              className="flex-row items-center gap-3
                         py-2 border-b border-gray-50"
            >
              {/* Posición */}
              <View className={`
                w-7 h-7 rounded-full items-center justify-center
                ${idx === 0 ? 'bg-warning' :
                  idx === 1 ? 'bg-gray-300' :
                  idx === 2 ? 'bg-orange-300' :
                  'bg-neutral'
                }
              `}>
                <Text className="font-bold"
                  style={{ fontSize: fontSize.xs }}
                >
                  {idx + 1}
                </Text>
              </View>

              {/* Nombre */}
              <View className="flex-1">
                <Text className="text-dark font-semibold"
                  style={{ fontSize: fontSize.sm }}
                  numberOfLines={1}
                >
                  {art.articulo}
                </Text>
                <Text className="text-gray-400"
                  style={{ fontSize: fontSize.xs }}
                >
                  {art.cantidadVendida} unidades
                </Text>
              </View>

              {/* Total */}
              <Text className="text-primary font-bold"
                style={{ fontSize: fontSize.sm }}
              >
                ${art.totalVendido.toLocaleString()}
              </Text>
            </View>
          ))}
        </Card>

        {/* Rendimiento meseros */}
        <Card variant="default"
          className={isTabletLandscape ? 'flex-1' : ''}
        >
          <Text className="text-dark font-bold mb-3"
            style={{ fontSize: fontSize.lg }}
          >
            👨‍💼 Meseros hoy
          </Text>

          {meseros.length === 0 ? (
            <Text className="text-gray-400 py-4 text-center"
              style={{ fontSize: fontSize.sm }}
            >
              Sin datos de meseros
            </Text>
          ) : (
            meseros.map((mesero, idx) => (
              <View
                key={mesero.meseroID}
                className="flex-row items-center gap-3
                           py-2 border-b border-gray-50"
              >
                {/* Avatar */}
                <View className="bg-primary w-9 h-9 rounded-full
                                 items-center justify-center">
                  <Text className="text-white font-bold"
                    style={{ fontSize: fontSize.sm }}
                  >
                    {mesero.mesero.charAt(0)}
                  </Text>
                </View>

                {/* Nombre + pedidos */}
                <View className="flex-1">
                  <Text className="text-dark font-semibold"
                    style={{ fontSize: fontSize.sm }}
                    numberOfLines={1}
                  >
                    {mesero.mesero}
                  </Text>
                  <Text className="text-gray-400"
                    style={{ fontSize: fontSize.xs }}
                  >
                    {mesero.totalPedidos} pedidos
                  </Text>
                </View>

                {/* Ventas */}
                <Text className="text-primary font-bold"
                  style={{ fontSize: fontSize.sm }}
                >
                  ${mesero.totalVentas.toLocaleString()}
                </Text>
              </View>
            ))
          )}
        </Card>
      </View>

      {/* ── Comparativo semanal ───────────────── */}
      {semanal.length > 0 && (
        <Card variant="default" className="mt-4">
          <Text className="text-dark font-bold mb-3"
            style={{ fontSize: fontSize.lg }}
          >
            📅 Últimos 7 días
          </Text>

          {semanal.map((dia: any) => {
            const maxVentas = Math.max(...semanal.map((d: any) => d.totalVentas), 1);
            const pct = (dia.totalVentas / maxVentas) * 100;
            // La API manda el día local como DATE ("2026-11-25T00:00:00Z").
            // new Date() lo leería como medianoche UTC = 7 p. m. del día
            // anterior en Colombia; se toma solo 'YYYY-MM-DD' como día local.
            const fechaDia = parseISO(String(dia.fecha).slice(0, 10));
            const esHoy = format(new Date(), 'yyyy-MM-dd') ===
                          format(fechaDia, 'yyyy-MM-dd');

            return (
              <View key={dia.fecha} className="mb-3">
                <View className="flex-row items-center
                                 justify-between mb-1">
                  <View className="flex-row items-center gap-2">
                    <Text
                      className={`font-semibold ${
                        esHoy ? 'text-primary' : 'text-dark'
                      }`}
                      style={{ fontSize: fontSize.sm }}
                    >
                      {esHoy
                        ? 'Hoy'
                        : format(
                            fechaDia,
                            'EEEE d',
                            { locale: es }
                          )
                      }
                    </Text>
                    {esHoy && (
                      <Badge label="Hoy" variant="primary" size="sm" />
                    )}
                  </View>

                  <View className="items-end">
                    <Text
                      className="text-primary font-bold"
                      style={{ fontSize: fontSize.sm }}
                    >
                      ${dia.totalVentas.toLocaleString()}
                    </Text>
                    <Text className="text-gray-400"
                      style={{ fontSize: fontSize.xs }}
                    >
                      {dia.totalPedidos} pedidos
                    </Text>
                  </View>
                </View>

                {/* Barra de progreso */}
                <View className="bg-gray-100 rounded-full h-2.5">
                  <View
                    className={`rounded-full h-2.5 ${
                      esHoy ? 'bg-primary' : 'bg-secondary/50'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </View>
              </View>
            );
          })}
        </Card>
      )}

      {/* Padding final */}
      <View className="h-8" />
    </ScrollView>
  );
}
