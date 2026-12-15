import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.walkscan.app',
  appName: 'WalkScan',
  webDir: 'dist',
  backgroundColor: '#080c10',
  ios: {
    contentInset: 'never',
    backgroundColor: '#080c10',
  },
  plugins: {
    StatusBar: {
      backgroundColor: '#080c10',
      style: 'DARK',
      overlaysWebView: true,
    },
  },
};

export default config;
