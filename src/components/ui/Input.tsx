// src/components/ui/Input.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../hooks/useResponsive';

interface InputProps extends TextInputProps {
  label?:       string;
  error?:       string;
  hint?:        string;
  icon?:        keyof typeof Ionicons.glyphMap;
  iconRight?:   keyof typeof Ionicons.glyphMap;
  onIconRight?: () => void;
  isPassword?:  boolean;
}

export function Input({
  label,
  error,
  hint,
  icon,
  iconRight,
  onIconRight,
  isPassword = false,
  ...props
}: InputProps) {
  const { isTablet, fontSize } = useResponsive();
  const [mostrarPassword, setMostrarPassword] = useState(false);

  const inputSize = isTablet ? 'text-lg py-4 px-4' : 'text-base py-3 px-3';
  const hasError  = !!error;

  return (
    <View className="w-full mb-4">
      {label && (
        <Text className="text-dark font-semibold mb-1.5 text-base">
          {label}
        </Text>
      )}

      <View className={`
        flex-row items-center
        bg-white border-2 rounded-xl
        ${hasError ? 'border-danger' : 'border-gray-200'}
      `}>
        {/* Ícono izquierdo */}
        {icon && (
          <View className="pl-4">
            <Ionicons
              name={icon}
              size={isTablet ? 22 : 20}
              color={hasError ? '#922B21' : '#6B7280'}
            />
          </View>
        )}

        {/* Input */}
        <TextInput
          className={`flex-1 ${inputSize} text-dark`}
          placeholderTextColor="#9CA3AF"
          secureTextEntry={isPassword && !mostrarPassword}
          style={{ fontSize: fontSize.base }}
          {...props}
        />

        {/* Ícono derecho / toggle password */}
        {(iconRight || isPassword) && (
          <TouchableOpacity
            className="pr-4"
            onPress={isPassword
              ? () => setMostrarPassword(!mostrarPassword)
              : onIconRight
            }
          >
            <Ionicons
              name={isPassword
                ? mostrarPassword ? 'eye-off' : 'eye'
                : iconRight!
              }
              size={isTablet ? 22 : 20}
              color="#6B7280"
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Error */}
      {error && (
        <Text className="text-danger text-sm mt-1 ml-1">
          ⚠ {error}
        </Text>
      )}

      {/* Hint */}
      {hint && !error && (
        <Text className="text-gray-400 text-sm mt-1 ml-1">
          {hint}
        </Text>
      )}
    </View>
  );
}

// Input especial para PIN — muestra 4 círculos
export function PINInput({
  value,
  onChange,
  error,
}: {
  value:    string;
  onChange: (val: string) => void;
  error?:   string;
}) {
  const { isTablet } = useResponsive();
  const circleSize   = isTablet ? 'w-16 h-16' : 'w-12 h-12';

  return (
    <View className="items-center w-full">
      {/* Visualización de los puntos */}
      <View className="flex-row gap-4 mb-6">
        {[0, 1, 2, 3].map(i => (
          <View
            key={i}
            className={`
              ${circleSize} rounded-full border-2
              ${value.length > i
                ? 'bg-primary border-primary'
                : 'bg-white border-gray-300'
              }
            `}
          />
        ))}
      </View>

      {/* Input oculto que recibe el valor real */}
      <TextInput
        value={value}
        onChangeText={(t) => {
          if (t.length <= 4) onChange(t);
        }}
        keyboardType="numeric"
        maxLength={4}
        secureTextEntry
        autoFocus
        className="opacity-0 absolute w-0 h-0"
      />

      {error && (
        <Text className="text-danger text-sm text-center mt-2">
          {error}
        </Text>
      )}
    </View>
  );
}