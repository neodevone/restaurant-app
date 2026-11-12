// src/components/AppUpdater.tsx
// Revisa al iniciar si hay una versión de APK más nueva en el update-server
// propio (ver D:\projects\Alyneo\update-server) y, si la hay, ofrece
// descargarla e instalarla sin pasar por Google Play.

import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  BackHandler,
  Platform,
} from 'react-native';
import * as Application from 'expo-application';
// SDK 55 movió createDownloadResumable/documentDirectory a la API "legacy";
// la usamos porque es la que soporta descarga con progreso + URI de archivo.
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { CONFIG } from '../constants/config';

interface UpdateInfo {
  versionCode: number;
  versionName: string;
  apkUrl: string;
  isMandatory: boolean;
  changelog: string[];
}

const UPDATE_APK_PATH = FileSystem.documentDirectory + 'update.apk';

function authHeaders(): Record<string, string> {
  return CONFIG.UPDATE_API_KEY ? { 'x-api-key': CONFIG.UPDATE_API_KEY } : {};
}

export default function AppUpdater() {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (__DEV__ || Platform.OS !== 'android') return;
    checkForUpdate();
  }, []);

  // Si la actualización es obligatoria, no se puede salir del modal con "atrás".
  useEffect(() => {
    if (!update?.isMandatory) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [update]);

  async function checkForUpdate() {
    try {
      const appId = Application.applicationId ?? '';
      const versionCode = parseInt(Application.nativeBuildVersion ?? '0', 10);
      const url = `${CONFIG.UPDATE_SERVER_URL}/api/v1/check-update?appId=${encodeURIComponent(
        appId
      )}&versionCode=${versionCode}`;
      const res = await fetch(url, { headers: authHeaders() });
      if (!res.ok) return;
      const data = await res.json();
      if (data.hasUpdate) setUpdate(data);
    } catch (e) {
      // Sin acceso al servidor de actualizaciones: seguimos sin molestar al usuario.
    }
  }

  async function handleDownloadAndInstall() {
    if (!update) return;
    setError(null);
    setDownloading(true);
    setProgress(0);
    try {
      const downloadResumable = FileSystem.createDownloadResumable(
        update.apkUrl,
        UPDATE_APK_PATH,
        { headers: authHeaders() },
        ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
          if (totalBytesExpectedToWrite > 0) {
            setProgress(totalBytesWritten / totalBytesExpectedToWrite);
          }
        }
      );

      const result = await downloadResumable.downloadAsync();
      if (!result?.uri) throw new Error('Descarga incompleta');

      const contentUri = await FileSystem.getContentUriAsync(result.uri);
      await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
        data: contentUri,
        flags: 1,
        type: 'application/vnd.android.package-archive',
      });
      // El instalador de Android ya se mostró y el usuario volvió a la app
      // (haya instalado o cancelado). Cerramos el modal; si canceló, la
      // próxima vez que abra la app se le volverá a ofrecer la actualización.
      setDownloading(false);
      setUpdate(null);
    } catch (e) {
      setDownloading(false);
      setError('No se pudo descargar o instalar la actualización. Intenta de nuevo.');
    }
  }

  function handleClose() {
    if (update?.isMandatory) return;
    setUpdate(null);
  }

  if (!update) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Actualización disponible</Text>
          <Text style={styles.version}>Versión {update.versionName}</Text>

          {update.changelog?.length > 0 && (
            <View style={styles.changelogBox}>
              {update.changelog.map((item, idx) => (
                <Text key={idx} style={styles.changelogItem}>
                  • {item}
                </Text>
              ))}
            </View>
          )}

          {downloading ? (
            <View style={styles.progressBox}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
              </View>
              <Text style={styles.progressText}>{Math.round(progress * 100)}%</Text>
            </View>
          ) : (
            <>
              {!!error && <Text style={styles.error}>{error}</Text>}
              <View style={styles.actions}>
                {!update.isMandatory && (
                  <TouchableOpacity style={styles.secondaryButton} onPress={handleClose}>
                    <Text style={styles.secondaryButtonText}>Más tarde</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.primaryButton} onPress={handleDownloadAndInstall}>
                  <Text style={styles.primaryButtonText}>Actualizar ahora</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const ROJO = '#C0392B';

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  version: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
    marginBottom: 12,
  },
  changelogBox: {
    marginBottom: 16,
  },
  changelogItem: {
    fontSize: 14,
    color: '#1F2937',
    marginBottom: 4,
  },
  progressBox: {
    marginTop: 4,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  progressFill: {
    height: 8,
    backgroundColor: ROJO,
  },
  progressText: {
    marginTop: 6,
    textAlign: 'center',
    color: '#6B7280',
    fontSize: 13,
  },
  error: {
    color: '#EF4444',
    fontSize: 13,
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  secondaryButton: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  secondaryButtonText: {
    color: '#6B7280',
    fontWeight: '600',
  },
  primaryButton: {
    backgroundColor: ROJO,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
});
