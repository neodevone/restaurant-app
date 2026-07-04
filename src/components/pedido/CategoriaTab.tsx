import React from 'react';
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
  const { fontSize } = useResponsive();

  const tabActivo = {
    backgroundColor: '#C0392B',
    borderColor:     '#C0392B',
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1.5,
    marginRight: 8,
  };

  const tabInactivo = {
    backgroundColor: '#fff',
    borderColor:     '#e0e0e0',
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1.5,
    marginRight: 8,
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingVertical: 10,
        alignItems: 'center',
      }}
    >
      {/* Tab Todos */}
      <TouchableOpacity
        onPress={() => onSeleccionar(null)}
        style={seleccionada === null ? tabActivo : tabInactivo}
      >
        <Text style={{
          fontSize: fontSize.sm,
          fontWeight: '600',
          color: seleccionada === null ? '#fff' : '#555',
        }}>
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
            style={activa ? tabActivo : tabInactivo}
          >
            <Text style={{
              fontSize: fontSize.sm,
              fontWeight: '600',
              color: activa ? '#fff' : '#555',
            }}
              numberOfLines={1}
            >
              {cat.nombre}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}