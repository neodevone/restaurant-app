// src/components/pedido/CategoriaTab.tsx

import React, { useMemo } from 'react';
import { ScrollView, TouchableOpacity, Text } from 'react-native';
import { Categoria } from '../../types';
import { useResponsive } from '../../hooks/useResponsive';

interface CategoriaTabProps {
  categorias:    Categoria[];
  seleccionada:  number | null;
  onSeleccionar: (categoriaID: number | null) => void;
}

export function CategoriaTab({
  categorias,
  seleccionada,
  onSeleccionar,
}: CategoriaTabProps) {
  const { fontSize, spacing, touch, s } = useResponsive();

  // useMemo: sin esto los objetos de estilo se recrean en cada
  // render y fuerzan re-render de todas las pastillas.
  const estilos = useMemo(() => {
    // El problema anterior: paddingVertical: 5 fijo. Con el texto
    // escalado a 18px en tablet, la pastilla quedaba de ~28px de
    // alto dentro de un contenedor de 52 — por eso se veían
    // cortadas por abajo. Ahora la altura la define el token.
    const base = {
      height: touch.min,
      paddingHorizontal: spacing.md,
      borderRadius: touch.min / 2,
      borderWidth: 1.5,
      marginRight: spacing.sm,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    };

    return {
      activo:   { ...base, backgroundColor: '#C0392B', borderColor: '#C0392B' },
      inactivo: { ...base, backgroundColor: '#fff',    borderColor: '#e0e0e0' },
      texto:    { fontSize: fontSize.sm, fontWeight: '600' as const },
    };
  }, [fontSize.sm, spacing.md, spacing.sm, touch.min]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        alignItems: 'center',
      }}
    >
      {/* Tab Todos */}
      <TouchableOpacity
        onPress={() => onSeleccionar(null)}
        style={seleccionada === null ? estilos.activo : estilos.inactivo}
      >
        <Text
          allowFontScaling={false}
          style={[estilos.texto, { color: seleccionada === null ? '#fff' : '#555' }]}
        >
          🍽️ Todos
        </Text>
      </TouchableOpacity>

      {/* Tabs categorías */}
      {categorias.map(cat => {
        const activa = seleccionada === cat.categoriaID;
        return (
          <TouchableOpacity
            key={cat.categoriaID}
            onPress={() => onSeleccionar(cat.categoriaID)}
            style={activa ? estilos.activo : estilos.inactivo}
          >
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[estilos.texto, { color: activa ? '#fff' : '#555' }]}
            >
              {cat.nombre}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}