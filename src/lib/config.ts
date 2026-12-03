import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Expo reemplaza `process.env.EXPO_PUBLIC_*` al compilar solo si se escribe así, completo: no usar alias.

function defaultApiUrl() {
  // El emulador de Android ve el host como 10.0.2.2; en un teléfono real hay que definir EXPO_PUBLIC_API_URL.
  if (Platform.OS === 'android') return 'http://10.0.2.2:8787';
  return 'http://localhost:8787';
}

export const config = {
  apiUrl: (process.env.EXPO_PUBLIC_API_URL || defaultApiUrl()).replace(/\/+$/, ''),
  githubRepo: process.env.EXPO_PUBLIC_GITHUB_REPO || 'luiscruzga/betel-plus',
  updateManifestUrl: process.env.EXPO_PUBLIC_UPDATE_URL || '',
  appVersion: Constants.expoConfig?.version ?? '1.0.0',
  appName: 'Betel+',
} as const;
