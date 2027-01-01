import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'dev.uccare.app',
  appName: 'Bloop',
  webDir: 'dist',
  android: {
    backgroundColor: '#FAFDFB',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
