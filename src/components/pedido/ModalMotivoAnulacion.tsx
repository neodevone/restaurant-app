// src/components/pedido/ModalMotivoAnulacion.tsx

import React, { useState } from 'react';
import {
  Modal, View, Text, TouchableOpacity,
  TextInput, Pressable,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../hooks/useResponsive';

const ROJO  = '#C0392B';
const TEXTO = '#1C2833';
const GRIS  = '#6B7280';
const LINEA = '#EEF0F3';

// Motivos cerrados en vez de texto libre: tres toques y ya, igual
// que en el escritorio — mismo listado que usa la caja, así los
// informes de anulaciones no terminan con dos vocabularios distintos.
const MOTIVOS = [
  'Cliente cambió de opinión',
  'Error al tomar el pedido',
  'Producto agotado',
  'Producto en mal estado',
  'Otro',
];

interface ModalMotivoAnulacionProps {
  visible:     boolean;
  articulo:    string;
  monto:       number;
  loading:     boolean;
  onCerrar:    () => void;
  onConfirmar: (motivo: string) => void;
}

export function ModalMotivoAnulacion(props: ModalMotivoAnulacionProps) {
  return (
    <Modal
      visible={props.visible}
      transparent
      animationType="slide"
      onRequestClose={props.onCerrar}
      statusBarTranslucent
    >
      <SafeAreaProvider>
        <Contenido {...props} />
      </SafeAreaProvider>
    </Modal>
  );
}

function Contenido({
  articulo, monto, loading, onCerrar, onConfirmar,
}: ModalMotivoAnulacionProps) {
  const { fontSize, spacing, iconSize, s } = useResponsive();
  const insets = useSafeAreaInsets();

  const [motivo, setMotivo] = useState('');
  const [otro, setOtro]     = useState('');

  const esOtro    = motivo === 'Otro';
  const motivoFinal = esOtro ? otro.trim() : motivo;
  const puedeQuitar = motivoFinal.length >= 4 && !loading;

  const espacioInferior = Math.max(insets.bottom, s(16)) + spacing.md;

  // Se resetea cada vez que el modal se vuelve a abrir con otro artículo.
  React.useEffect(() => {
    setMotivo('');
    setOtro('');
  }, [articulo]);

  return (
    // "padding" en las dos plataformas — ver la nota en ModalCarrito.tsx:
    // agrega relleno abajo sin reposicionar nada, así la hoja se acorta
    // en su lugar en vez de flotar o desaparecer.
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }}
      behavior="padding"
    >
      <Pressable style={{ flex: 1 }} onPress={onCerrar} />

      <View style={{
        backgroundColor: '#fff',
        borderTopLeftRadius: s(24),
        borderTopRightRadius: s(24),
      }}>
        {/* Handle */}
        <View style={{ alignItems: 'center', paddingTop: spacing.sm, paddingBottom: spacing.xs }}>
          <View style={{ width: s(40), height: s(4), borderRadius: s(2), backgroundColor: '#e0e0e0' }} />
        </View>

        {/* Header */}
        <View style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
          borderBottomWidth: 1, borderBottomColor: LINEA,
        }}>
          <Text style={{ fontSize: fontSize.lg, fontWeight: 'bold', color: TEXTO }} allowFontScaling={false}>
            Quitar artículo
          </Text>
          <TouchableOpacity onPress={onCerrar} hitSlop={16}>
            <Ionicons name="close" size={iconSize.lg} color="#888" />
          </TouchableOpacity>
        </View>

        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
          <Text style={{ fontSize: fontSize.sm, color: GRIS }} allowFontScaling={false}>
            Se va a retirar del pedido:
          </Text>
          <Text
            style={{ fontSize: fontSize.md, fontWeight: 'bold', color: TEXTO, marginTop: 2 }}
            numberOfLines={2}
            allowFontScaling={false}
          >
            {articulo}
          </Text>
          <Text
            style={{ fontSize: fontSize.sm, fontWeight: '700', color: ROJO, marginTop: spacing.xs }}
            allowFontScaling={false}
          >
            El total del pedido bajará ${monto.toLocaleString()}
          </Text>

          <Text style={{
            fontSize: fontSize.xs, fontWeight: '700', color: GRIS,
            letterSpacing: 0.5, marginTop: spacing.lg, marginBottom: spacing.xs,
          }} allowFontScaling={false}>
            MOTIVO DE LA ANULACIÓN
          </Text>

          {MOTIVOS.map(m => {
            const seleccionado = motivo === m;
            return (
              <TouchableOpacity
                key={m}
                onPress={() => setMotivo(m)}
                style={{
                  flexDirection: 'row', alignItems: 'center',
                  paddingVertical: spacing.sm,
                  paddingHorizontal: spacing.sm,
                  borderRadius: s(10),
                  backgroundColor: seleccionado ? '#FDF3F2' : 'transparent',
                  marginBottom: spacing.xs / 2,
                }}
              >
                <Ionicons
                  name={seleccionado ? 'radio-button-on' : 'radio-button-off'}
                  size={iconSize.sm}
                  color={seleccionado ? ROJO : GRIS}
                />
                <Text style={{
                  marginLeft: spacing.sm, fontSize: fontSize.sm, color: TEXTO,
                }} allowFontScaling={false}>
                  {m}
                </Text>
              </TouchableOpacity>
            );
          })}

          {esOtro && (
            <TextInput
              value={otro}
              onChangeText={setOtro}
              placeholder="Escribe el motivo…"
              placeholderTextColor={GRIS}
              maxLength={180}
              style={{
                borderWidth: 1, borderColor: LINEA, borderRadius: s(10),
                paddingHorizontal: spacing.sm, paddingVertical: spacing.sm,
                fontSize: fontSize.sm, color: TEXTO, marginTop: spacing.xs,
              }}
            />
          )}
        </View>

        <View style={{
          flexDirection: 'row', gap: spacing.sm,
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.lg,
          paddingBottom: espacioInferior,
        }}>
          <TouchableOpacity
            onPress={onCerrar}
            style={{
              flex: 1, borderRadius: s(14), borderWidth: 1, borderColor: LINEA,
              alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.md,
            }}
          >
            <Text style={{ color: TEXTO, fontSize: fontSize.md, fontWeight: '600' }} allowFontScaling={false}>
              Volver
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => puedeQuitar && onConfirmar(motivoFinal)}
            disabled={!puedeQuitar}
            style={{
              flex: 1.4, borderRadius: s(14), backgroundColor: ROJO,
              alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.md,
              opacity: puedeQuitar ? 1 : 0.5,
            }}
          >
            <Text style={{ color: '#fff', fontSize: fontSize.md, fontWeight: 'bold' }} allowFontScaling={false}>
              {loading ? 'Quitando…' : 'Quitar artículo'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
