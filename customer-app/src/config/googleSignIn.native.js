import Constants, { ExecutionEnvironment } from 'expo-constants';

const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

let googleSignInModule;

const getGoogleSignInModule = () => {
  if (isExpoGo) {
    return null;
  }

  if (!googleSignInModule) {
    googleSignInModule = require('@react-native-google-signin/google-signin');
  }

  return googleSignInModule;
};

export const isGoogleSignInAvailable = !isExpoGo;

const nativeStatusCodes = getGoogleSignInModule()?.statusCodes;

export const GoogleSignin = {
  configure(options) {
    getGoogleSignInModule()?.GoogleSignin.configure(options);
  },
  hasPlayServices(options) {
    return getGoogleSignInModule()?.GoogleSignin.hasPlayServices(options);
  },
  signOut() {
    return getGoogleSignInModule()?.GoogleSignin.signOut();
  },
  signIn() {
    return getGoogleSignInModule()?.GoogleSignin.signIn();
  },
};

export const statusCodes = nativeStatusCodes || {
  SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
  IN_PROGRESS: 'IN_PROGRESS',
  PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
};
