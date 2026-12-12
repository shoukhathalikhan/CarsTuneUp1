export const isGoogleSignInAvailable = false;

export const GoogleSignin = {
  configure() {},
  hasPlayServices() {
    return Promise.reject(new Error('Google Sign-In is unavailable on web'));
  },
  signOut() {
    return Promise.resolve();
  },
  signIn() {
    return Promise.reject(new Error('Google Sign-In is unavailable on web'));
  },
};

export const statusCodes = {
  SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
  IN_PROGRESS: 'IN_PROGRESS',
  PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
};
