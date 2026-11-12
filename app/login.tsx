import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform,
  ScrollView, StatusBar,
} from 'react-native';
import * as Application from 'expo-application';
import { useAuthStore, RolNoPermitidoError } from '../src/store/auth.store';
import { authApi } from '../src/api/auth.api';
import { getErrorMessage } from '../src/api/client';
import { LoadingOverlay } from '../src/components/ui/LoadingScreen';
import { f, sp, sz, layout, esTablet, teclado } from '../src/theme/responsive';

const ROJO = '#C0392B';

export default function LoginScreen() {
  const { setAuth } = useAuthStore();

  // PIN primero: es el modo que usan los meseros 30 veces por turno.
  const [modo, setModo] = useState<'pin' | 'credenciales'>('pin');
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [verPass, setVerPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
      // El rol rechazado no es un error de credenciales: el usuario
      // y la clave estaban bien, simplemente no puede usar esta app.
      setError(err instanceof RolNoPermitidoError
        ? err.message
        : getErrorMessage(err));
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
      setError(err instanceof RolNoPermitidoError
        ? err.message
        : 'PIN incorrecto');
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
      <StatusBar hidden />
      <LoadingOverlay visible={loading} />

      <ScrollView
        style={{ flex: 1, backgroundColor: '#fff' }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        {/* ── Header rojo con curva ─────────────── */}
        <View style={{
          backgroundColor: ROJO,
          paddingTop: sp.xxl,
          paddingBottom: sp.xl,
          paddingHorizontal: layout.padH,
          borderBottomRightRadius: sz.radiusLg * 6,
        }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: sp.sm,
            marginBottom: sp.sm,
          }}>
            <Text style={{ fontSize: sz.iconLg }}>🍽️</Text>
            <Text style={{
              fontSize: f.caption,
              color: 'rgba(255,255,255,0.7)',
            }} allowFontScaling={false}>
              v{Application.nativeApplicationVersion} ({Application.nativeBuildVersion})
            </Text>
          </View>

          <Text style={{
            fontSize: f.h2, fontWeight: 'bold',
            color: '#fff', marginBottom: sp.xs,
          }} allowFontScaling={false}>
            Bienvenido
          </Text>
          <Text style={{
            fontSize: f.bodyLg,
            color: 'rgba(255,255,255,0.85)',
          }} allowFontScaling={false}>
            {modo === 'pin'
              ? 'Ingresa tu PIN de 4 dígitos'
              : 'Ingresa tus credenciales para continuar'}
          </Text>
        </View>

        {/* ── Formulario blanco ─────────────────── */}
        <View style={{
          flex: 1,
          backgroundColor: '#fff',
          paddingHorizontal: layout.padH,
          paddingTop: sp.xl,
          paddingBottom: sp.xl,
          alignItems: esTablet ? 'center' : 'stretch',
        }}>
          <View style={{ width: '100%', maxWidth: layout.maxFormulario }}>

            {/* Selector modo — PIN primero */}
            <View style={{
              flexDirection: 'row',
              backgroundColor: '#f5f5f5',
              borderRadius: sz.radius,
              padding: sp.xs,
              marginBottom: sp.xl,
            }}>
              {(['pin', 'credenciales'] as const).map((m) => (
                <TouchableOpacity
                  key={m}
                  onPress={() => { setModo(m); setError(''); setPin(''); }}
                  style={{
                    flex: 1,
                    height: sz.tab,
                    borderRadius: sz.radius - 2,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: modo === m ? ROJO : 'transparent',
                  }}
                >
                  <Text style={{
                    fontWeight: '600',
                    fontSize: f.bodyLg,
                    color: modo === m ? '#fff' : '#888',
                  }} allowFontScaling={false}>
                    {m === 'pin' ? 'PIN Rápido' : 'Usuario'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* ── Formulario PIN ────────────────────── */}
            {modo === 'pin' && (
              <View style={{ alignItems: 'center' }}>

                {/* Puntos del PIN */}
                <View style={{
                  flexDirection: 'row', gap: sp.lg,
                  marginBottom: sp.xl, marginTop: sp.xs,
                }}>
                  {[0, 1, 2, 3].map((i) => (
                    <View key={i} style={{
                      width: sz.icon, height: sz.icon,
                      borderRadius: sz.icon / 2,
                      backgroundColor: pin.length > i ? ROJO : '#e0e0e0',
                    }} />
                  ))}
                </View>

                {/* Teclado numérico */}
                {[
                  ['1', '2', '3'],
                  ['4', '5', '6'],
                  ['7', '8', '9'],
                  ['', '0', '⌫'],
                ].map((fila, fi) => (
                  <View key={fi} style={{
                    flexDirection: 'row', gap: teclado.gap,
                    marginBottom: teclado.gap,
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
                          width: teclado.tecla,
                          height: teclado.tecla,
                          borderRadius: teclado.tecla / 2,
                          backgroundColor: tecla === '' ? 'transparent' : '#f5f5f5',
                          alignItems: 'center',
                          justifyContent: 'center',
                          // En Android shadow* no hace nada y cuesta.
                          // elevation es lo unico que rinde.
                          elevation: tecla === '' ? 0 : 2,
                        }}
                      >
                        <Text style={{
                          fontSize: tecla === '⌫'
                            ? teclado.fuente * 0.85
                            : teclado.fuente,
                          fontWeight: '500',
                          color: '#222',
                        }} allowFontScaling={false}>
                          {tecla}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ))}

                {error ? (
                  <Text style={{
                    color: ROJO, fontSize: f.body, marginTop: sp.sm,
                    textAlign: 'center', paddingHorizontal: sp.xl,
                  }} allowFontScaling={false}>
                    ❌ {error}
                  </Text>
                ) : null}
              </View>
            )}

            {/* ── Formulario credenciales ───────────── */}
            {modo === 'credenciales' && (
              <View>
                {/* Usuario */}
                <Text style={{
                  fontSize: f.caption, fontWeight: '600',
                  color: '#888', marginBottom: sp.sm,
                  textTransform: 'uppercase', letterSpacing: 1,
                }} allowFontScaling={false}>
                  Usuario
                </Text>
                <TextInput
                  value={usuario}
                  onChangeText={setUsuario}
                  placeholder="Ingresa tu usuario"
                  placeholderTextColor="#ccc"
                  autoCapitalize="none"
                  returnKeyType="next"
                  allowFontScaling={false}
                  style={{
                    borderWidth: 1.5,
                    borderColor: '#e0e0e0',
                    borderRadius: sz.radius,
                    paddingHorizontal: sp.lg,
                    height: sz.input,
                    fontSize: f.bodyLg,
                    marginBottom: sp.xl,
                    color: '#222',
                  }}
                />

                {/* Contraseña */}
                <Text style={{
                  fontSize: f.caption, fontWeight: '600',
                  color: '#888', marginBottom: sp.sm,
                  textTransform: 'uppercase', letterSpacing: 1,
                }} allowFontScaling={false}>
                  Contraseña
                </Text>
                <View style={{ position: 'relative', marginBottom: sp.sm }}>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Ingresa tu contraseña"
                    placeholderTextColor="#ccc"
                    secureTextEntry={!verPass}
                    returnKeyType="done"
                    onSubmitEditing={handleLogin}
                    allowFontScaling={false}
                    style={{
                      borderWidth: 1.5,
                      borderColor: '#e0e0e0',
                      borderRadius: sz.radius,
                      paddingHorizontal: sp.lg,
                      paddingRight: sz.touchMin + sp.md,
                      height: sz.input,
                      fontSize: f.bodyLg,
                      color: '#222',
                    }}
                  />
                  <TouchableOpacity
                    onPress={() => setVerPass(!verPass)}
                    hitSlop={12}
                    style={{
                      position: 'absolute', right: sp.lg,
                      top: 0, bottom: 0, justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontSize: f.subtitle }}>
                      {verPass ? '🙈' : '👁️'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Error */}
                {error ? (
                  <Text style={{
                    color: ROJO, fontSize: f.body,
                    marginBottom: sp.lg, marginTop: sp.sm,
                  }} allowFontScaling={false}>
                    ❌ {error}
                  </Text>
                ) : <View style={{ height: sz.touchMin / 2 }} />}

                {/* Botón */}
                <TouchableOpacity
                  onPress={handleLogin}
                  disabled={loading}
                  style={{
                    backgroundColor: ROJO,
                    borderRadius: sz.radius,
                    height: sz.button,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: sp.sm,
                    elevation: 4,
                  }}
                >
                  <Text style={{
                    color: '#fff', fontSize: f.bodyLg,
                    fontWeight: 'bold', letterSpacing: 0.5,
                  }} allowFontScaling={false}>
                    Ingresar al sistema
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}