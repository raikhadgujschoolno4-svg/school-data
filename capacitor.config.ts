export interface CapacitorSplashConfig {
  launchShowDuration?: number;
  launchAutoHide?: boolean;
  backgroundColor?: string;
  androidSplashResourceName?: string;
  androidScaleType?: string;
  showSpinner?: boolean;
  spinnerColor?: string;
}

export interface CapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  server?: {
    androidScheme?: string;
  };
  plugins?: {
    SplashScreen?: CapacitorSplashConfig;
    StatusBar?: {
      style?: string;
      backgroundColor?: string;
    };
  };
}

const config: CapacitorConfig = {
  appId: 'com.schoolinfo.gujarati',
  appName: 'School Information App',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      launchAutoHide: true,
      backgroundColor: '#173B65',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: true,
      spinnerColor: '#FFFFFF',
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#173B65',
    },
  },
};

export default config;
