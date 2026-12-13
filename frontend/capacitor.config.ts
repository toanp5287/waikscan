import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.walkscan.app',
  appName: 'WalkScan',
  webDir: 'dist',
  plugins: {
    StatusBar: {
      backgroundColor: '#09090b',
      style: 'DARK',
      overlaysWebView: false,
    },
  },
};

export default config;
