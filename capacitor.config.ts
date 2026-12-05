import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nailkhata.app',
  appName: 'NailKhata',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
