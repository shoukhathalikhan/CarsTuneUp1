import { browserLocalPersistence, initializeAuth } from 'firebase/auth';

export function createAuth(app) {
  return initializeAuth(app, {
    persistence: browserLocalPersistence,
  });
}
