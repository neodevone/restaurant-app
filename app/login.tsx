import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert,
  ScrollView, StatusBar
} from 'react-native';
import { useAuthStore } from '../src/store/auth.store';
import { authApi } from '../src/api/auth.api';
import { getErrorMessage } from '../src/api/client';
import { LoadingOverlay } from '../src/components/ui/LoadingScreen';

export default function LoginScreen() {
  const { setAuth } = useAuthStore();

  const [modo,     setModo]     = useState<'credenciales' | 'pin'>('credenciales');
  const [usuario,  setUsuario]  = useState('');
  const [password, setPassword] = useState('');
  const [pin,      setPin]      = useState('');
  const [verPass,  setVerPass]  = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  // ── Login credenciales ────────────────────────────
  async function handleLogin() {
    if (!usuario.trim() || !password.trim()) {
      setError('Completa todos los campos');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await authApi.login(usuario.trim(), password);
      await setAuth(result.token, result.usuario);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  // ── Login PIN ─────────────────────────────────────
  async function handleLoginPIN() {
    if (pin.length !== 4) return;
    setError('');
    setLoading(true);
    try {
      const result = await authApi.loginPIN(pin);
      await setAuth(result.token, result.usuario);
    } catch (err) {
      setPin('');
      setError('PIN incorrecto');
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    if (pin.length === 4) handleLoginPIN();
  }, [pin]);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" backgroundColor="#C0392B" />
      <LoadingOverlay visible={loading} />

      <ScrollView
        style={{ flex: 1, backgroundColor: '#fff' }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        {/* ── Header rojo con curva ─────────────── */}
        <View style={{
          backgroundColor: '#C0392B',
          paddingTop: 70,
          paddingBottom: 80,
          paddingHorizontal: 30,
          borderBottomLeftRadius: 0,
          borderBottomRightRadius: 120,
        }}>
          <Text style={{ fontSize: 42, marginBottom: 8 }}>🍽️</Text>
          <Text style={{
            fontSize: 32, fontWeight: 'bold',
            color: '#fff', marginBottom: 4
          }}>
            Bienvenido
          </Text>
          <Text style={{ fontSize: 15, color: 'rgba(255,255,255,0.8)' }}>
            {modo === 'credenciales'
              ? 'Ingresa tus credenciales para continuar'
              : 'Ingresa tu PIN de 4 dígitos'}
          </Text>
        </View>

        {/* ── Formulario blanco ─────────────────── */}
        <View style={{
          flex: 1,
          backgroundColor: '#fff',
          paddingHorizontal: 30,
          paddingTop: 40,
          paddingBottom: 40,
        }}>

          {/* Selector modo */}
          <View style={{
            flexDirection: 'row',
            backgroundColor: '#f5f5f5',
            borderRadius: 12,
            padding: 4,
            marginBottom: 32,
          }}>
            {(['credenciales', 'pin'] as const).map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => { setModo(m); setError(''); setPin(''); }}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 10,
                  alignItems: 'center',
                  backgroundColor: modo === m ? '#C0392B' : 'transparent',
                }}
              >
                <Text style={{
                  fontWeight: '600',
                  fontSize: 14,
                  color: modo === m ? '#fff' : '#888',
                }}>
                  {m === 'credenciales' ? 'Usuario' : 'PIN Rápido'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── Formulario credenciales ───────────── */}
          {modo === 'credenciales' && (
            <View>
              {/* Usuario */}
              <Text style={{
                fontSize: 12, fontWeight: '600',
                color: '#888', marginBottom: 6,
                textTransform: 'uppercase', letterSpacing: 1
              }}>
                Usuario
              </Text>
              <TextInput
                value={usuario}
                onChangeText={setUsuario}
                placeholder="Ingresa tu usuario"
                placeholderTextColor="#ccc"
                autoCapitalize="none"
                returnKeyType="next"
                style={{
                  borderWidth: 1.5,
                  borderColor: '#e0e0e0',
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  fontSize: 16,
                  marginBottom: 20,
                  color: '#222',
                }}
              />

              {/* Contraseña */}
              <Text style={{
                fontSize: 12, fontWeight: '600',
                color: '#888', marginBottom: 6,
                textTransform: 'uppercase', letterSpacing: 1
              }}>
                Contraseña
              </Text>
              <View style={{ position: 'relative', marginBottom: 8 }}>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Ingresa tu contraseña"
                  placeholderTextColor="#ccc"
                  secureTextEntry={!verPass}
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                  style={{
                    borderWidth: 1.5,
                    borderColor: '#e0e0e0',
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    paddingRight: 50,
                    fontSize: 16,
                    color: '#222',
                  }}
                />
                <TouchableOpacity
                  onPress={() => setVerPass(!verPass)}
                  style={{
                    position: 'absolute', right: 16,
                    top: 0, bottom: 0, justifyContent: 'center'
                  }}
                >
                  <Text style={{ fontSize: 18 }}>
                    {verPass ? '🙈' : '👁️'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Error */}
              {error ? (
                <Text style={{
                  color: '#C0392B', fontSize: 13,
                  marginBottom: 16, marginTop: 8
                }}>
                  ❌ {error}
                </Text>
              ) : <View style={{ height: 24 }} />}

              {/* Botón */}
              <TouchableOpacity
                onPress={handleLogin}
                disabled={loading}
                style={{
                  backgroundColor: '#C0392B',
                  borderRadius: 14,
                  paddingVertical: 16,
                  alignItems: 'center',
                  marginTop: 8,
                  shadowColor: '#C0392B',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                  elevation: 5,
                }}
              >
                <Text style={{
                  color: '#fff', fontSize: 16,
                  fontWeight: 'bold', letterSpacing: 0.5
                }}>
                  Ingresar al sistema
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── Formulario PIN ────────────────────── */}
          {modo === 'pin' && (
            <View style={{ alignItems: 'center' }}>

              {/* Puntos del PIN */}
              <View style={{
                flexDirection: 'row', gap: 16,
                marginBottom: 40, marginTop: 10
              }}>
                {[0, 1, 2, 3].map((i) => (
                  <View key={i} style={{
                    width: 18, height: 18,
                    borderRadius: 9,
                    backgroundColor: pin.length > i ? '#C0392B' : '#e0e0e0',
                  }} />
                ))}
              </View>

              {/* Teclado numérico */}
              {[
                ['1','2','3'],
                ['4','5','6'],
                ['7','8','9'],
                ['','0','⌫'],
              ].map((fila, fi) => (
                <View key={fi} style={{
                  flexDirection: 'row', gap: 20,
                  marginBottom: 16
                }}>
                  {fila.map((tecla, ti) => (
                    <TouchableOpacity
                      key={ti}
                      disabled={tecla === ''}
                      onPress={() => {
                        if (tecla === '⌫') {
                          setPin(p => p.slice(0, -1));
                          setError('');
                        } else if (tecla && pin.length < 4) {
                          setPin(p => p + tecla);
                        }
                      }}
                      style={{
                        width: 75, height: 75,
                        borderRadius: 38,
                        backgroundColor: tecla === '' ? 'transparent' : '#f5f5f5',
                        alignItems: 'center',
                        justifyContent: 'center',
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 1 },
                        shadowOpacity: tecla === '' ? 0 : 0.08,
                        shadowRadius: 3,
                        elevation: tecla === '' ? 0 : 2,
                      }}
                    >
                      <Text style={{
                        fontSize: tecla === '⌫' ? 20 : 24,
                        fontWeight: '500',
                        color: '#222',
                      }}>
                        {tecla}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ))}

              {error ? (
                <Text style={{
                  color: '#C0392B', fontSize: 13, marginTop: 8
                }}>
                  ❌ {error}
                </Text>
              ) : null}
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}