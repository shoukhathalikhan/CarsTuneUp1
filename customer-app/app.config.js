const apiUrl =
  typeof process.env.EXPO_PUBLIC_API_URL === 'string'
    ? process.env.EXPO_PUBLIC_API_URL.trim() || null
    : null;

export default {
  expo: {
    name: "CarsTuneUp",
    slug: "carstuneup-customer",
    version: "1.0.0",
    orientation: "portrait",
    userInterfaceStyle: "light",
    splash: {
      resizeMode: "contain",
      backgroundColor: "#007BFF"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.carstuneup.customer",
      googleServicesFile: "./GoogleService-Info.plist"
    },
    android: {
      googleServicesFile: "./google-services.json",
      config: {
        googleMaps: {
          apiKey: "AIzaSyArrDEz9QzOAj8-Jz8zePlT8or7C6wORwk"
        },
      },
      adaptiveIcon: {
        backgroundColor: "#007BFF"
      },
      package: "com.carstuneup.customer",
      permissions: [
        "ACCESS_FINE_LOCATION",
        "ACCESS_COARSE_LOCATION",
        "NOTIFICATIONS"
      ]
    },
    web: {
      bundler: "metro",
      build: {
        serviceWorker: false
      }
    },
    plugins: [
      "@react-native-google-signin/google-signin",
      "expo-font",
      "expo-notifications",
      "expo-location",
      "expo-video",
      "expo-image"
    ],
    extra: {
      apiUrl,
      eas: {
        projectId: "02acf4e2-4894-415f-ab90-e78e6b49d0d0"
      }
    }
  }
};
