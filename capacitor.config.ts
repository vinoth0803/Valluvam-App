import type { CapacitorConfig } from '@capacitor/cli';

// Layer 4 — Android shell. Capacitor wraps the built PWA (`dist/`) in a native app.
const config: CapacitorConfig = {
  appId: 'com.trivara.valluvam', // change before publishing to Play Store if needed
  appName: 'VALLUVAM',
  webDir: 'dist',
  backgroundColor: '#2a1a0c',
  android: {
    backgroundColor: '#2a1a0c',
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      launchAutoHide: false, // hidden from JS once fonts + 3D scene are ready
      backgroundColor: '#2a1a0c',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
  },
};

export default config;
