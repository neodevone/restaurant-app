// src/components/kds/ComandaCard.tsx

import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity,
  Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Comanda, ItemComanda } from '../../types';
import { useResponsive } from '../../hooks/useResponsive';
import { comandasApi } from '../../api/comandas.api';
import { getErrorMessage } from '../../api/client';
import { SemaforoReloj } from './Semaforo';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface ComandaCardProps {
  comanda:      Comanda;
  items:        ItemComanda[];
  onActualizar: () => void;
}

export function ComandaCard({
  comanda,
  items,
  onActualizar,
}: ComandaCardProps) {
  const { isTablet, fontSize } = useResponsive();
  const [loading, setLoading] = useState(false);

  // ── Colores del card según semáforo ──────────────
  const cardConfig = {
    VERDE:    { bg: 'bg-gray-900',   border: 'border-gray-700', header: 'bg-gray-800'   },
    AMARILLO: { bg: 'bg-yellow-950', border: 'border-warning',  header: 'bg-yellow-900' },
    ROJO:     { bg: 'bg-red-950',    border: 'border-danger',   header: 'bg-red-900'    },
  };

  const c = cardConfig[comanda.semaforo] ?? cardConfig['VERDE'];

  // ── Handlers ──────────────────────────────────────

  async function handleIniciar() {
    setLoading(true);
    try {
      if (comanda.estado === 'Pendiente') {
        await comandasApi.marcarVista(comanda.comandaID);
      }
      await comandasApi.marcarEnPreparacion(comanda.comandaID);
      onActualizar();
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleLista() {
    Alert.alert(
      '✅ Comanda lista',
      `¿Todos los platos de ${comanda.mesaAlias ?? 'esta comanda'} están listos para servir?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí, está lista',
          onPress: async () => {
            setLoading(true);
            try {
              await comandasApi.marcarLista(comanda.comandaID);
              onActualizar();
            } catch (err) {
              Alert.alert('Error', getErrorMessage(err));
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  }

  // Cocina confirma que el mesero recogió los platos.
  // Este es el momento en que la comanda desaparece del KDS.
  async function handleDespachar() {
    Alert.alert(
      '🍽️ Despachar comanda',
      `¿El mesero ya recogió los platos de ${comanda.mesaAlias ?? 'esta comanda'}?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí, despachada',
          onPress: async () => {
            setLoading(true);
            try {
              await comandasApi.marcarDespachada(comanda.comandaID);
              onActualizar();
            } catch (err) {
              Alert.alert('Error', getErrorMessage(err));
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  }

  async function handleUrgente() {
    setLoading(true);
    try {
      await comandasApi.cambiarPrioridad(comanda.comandaID, 10);
      onActualizar();
    } catch {
      /* silencioso */
    } finally {
      setLoading(false);
    }
  }

  // ── Botón principal según estado ─────────────────
  // Lista queda sin botón principal — tiene su propio bloque abajo
  const accionPrincipal: Record<string, {
    label:   string;
    color:   string;
    handler: () => void;
  } | null> = {
    Pendiente:        { label: '▶  Iniciar preparación', color: 'bg-warning', handler: handleIniciar },
    Vista:            { label: '▶  Iniciar preparación', color: 'bg-warning', handler: handleIniciar },
    'En Preparacion': { label: '✅  Marcar como lista',  color: 'bg-success', handler: handleLista  },
    Lista:            null,
    Despachada:       null,
    Cancelada:        null,
  };

  const accion = accionPrincipal[comanda.estado];

  // ── Render ────────────────────────────────────────

  return (
    <View className={`
      ${c.bg} ${c.border}
      border-2 rounded-2xl overflow-hidden flex-1 m-2
    `}>

      {/* ── Header ───────────────────────────── */}
      <View className={`${c.header} px-4 py-3`}>
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-white font-bold" style={{ fontSize: fontSize.xl }}>
              {comanda.mesaAlias ?? 'Para llevar'}
            </Text>
            <Text className="text-gray-400" style={{ fontSize: fontSize.xs }}>
              Pedido #{comanda.numeroPedido} • Ronda {comanda.numeroRonda} • {comanda.zonaNombre ?? ''}
            </Text>
          </View>
          <SemaforoReloj
            semaforo={comanda.semaforo}
            segundos={comanda.segundosDesdeEnvio}
            minutos={comanda.minutosDesdeEnvio}
            size={isTablet ? 'lg' : 'md'}
          />
        </View>
        <Text className="text-gray-500 mt-1" style={{ fontSize: fontSize.xs }}>
          Enviada a las {format(new Date(comanda.horaEnviada), 'HH:mm:ss', { locale: es })}
        </Text>
      </View>

      {/* ── Ítems ────────────────────────────── */}
      <View className="flex-1 px-4 py-3">
        {items.length === 0 ? (
          <Text className="text-gray-500 text-center py-4" style={{ fontSize: fontSize.sm }}>
            Cargando ítems...
          </Text>
        ) : (
          items.map(item => (
            <View
              key={item.detalleID}
              className="flex-row items-start gap-3 py-2 border-b border-gray-700"
            >
              <View className="bg-primary w-9 h-9 rounded-xl items-center justify-center">
                <Text className="text-white font-bold" style={{ fontSize: fontSize.base }}>
                  {item.cantidad}
                </Text>
              </View>
              <View className="flex-1">
                <Text
                  className="text-white font-semibold"
                  style={{ fontSize: isTablet ? fontSize.lg : fontSize.base }}
                >
                  {item.articulo}
                </Text>
                <Text className="text-gray-400" style={{ fontSize: fontSize.xs }}>
                  {item.categoria}
                </Text>
                {item.notasEspeciales && (
                  <View className="bg-warning/20 rounded-lg px-2 py-1 mt-1 flex-row gap-1">
                    <Text style={{ fontSize: 12 }}>📝</Text>
                    <Text className="text-warning flex-1" style={{ fontSize: fontSize.xs }}>
                      {item.notasEspeciales}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          ))
        )}

        {/* Nota de cocina */}
        {comanda.notasCocina && (
          <View className="bg-yellow-900/50 rounded-xl px-3 py-2 mt-3 flex-row gap-2">
            <Text style={{ fontSize: 14 }}>⚠️</Text>
            <Text className="text-yellow-300 flex-1" style={{ fontSize: fontSize.sm }}>
              {comanda.notasCocina}
            </Text>
          </View>
        )}
      </View>

      {/* ── Footer — acciones ────────────────── */}
      <View className="px-4 pb-4 gap-2">

        {/* Urgente — solo en Pendiente */}
        {comanda.prioridad < 10 && comanda.estado === 'Pendiente' && (
          <TouchableOpacity
            onPress={handleUrgente}
            className="flex-row items-center justify-center gap-2 py-2 rounded-xl bg-gray-700"
          >
            <Ionicons name="flash" size={16} color="#B7950B" />
            <Text className="text-warning font-semibold" style={{ fontSize: fontSize.sm }}>
              Marcar urgente
            </Text>
          </TouchableOpacity>
        )}

        {/* Botón principal: Iniciar / Marcar lista */}
        {accion && (
          <TouchableOpacity
            onPress={accion.handler}
            disabled={loading}
            className={`
              ${accion.color}
              flex-row items-center justify-center gap-2 py-4 rounded-xl
              ${loading ? 'opacity-60' : 'opacity-100'}
            `}
          >
            {loading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Text
                className="text-white font-bold"
                style={{ fontSize: isTablet ? fontSize.lg : fontSize.base }}
              >
                {accion.label}
              </Text>
            )}
          </TouchableOpacity>
        )}

        {/* Estado Lista — dos acciones:
            1. Banner informativo (mesero aún no llegó)
            2. Botón Despachar (mesero recogió los platos) */}
        {comanda.estado === 'Lista' && (
          <>
            {/* Banner: platos listos en la ventana */}
            <View className="bg-success/20 rounded-xl py-3
                             items-center flex-row justify-center gap-2">
              <Ionicons name="checkmark-circle" size={20} color="#1E8449" />
              <Text className="text-success font-bold" style={{ fontSize: fontSize.base }}>
                Lista — esperando al mesero
              </Text>
            </View>

            {/* Botón despachar — cocina confirma que el mesero recogió */}
            <TouchableOpacity
              onPress={handleDespachar}
              disabled={loading}
              className={`
                bg-primary flex-row items-center justify-center
                gap-2 py-4 rounded-xl
                ${loading ? 'opacity-60' : 'opacity-100'}
              `}
            >
              {loading ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <>
                  <Ionicons name="arrow-forward-circle" size={22} color="white" />
                  <Text
                    className="text-white font-bold"
                    style={{ fontSize: isTablet ? fontSize.lg : fontSize.base }}
                  >
                    🍽️  Mesero recogió — Despachar
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}