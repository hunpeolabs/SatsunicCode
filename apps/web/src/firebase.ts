import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from "firebase/app-check";
import { getStorage, connectStorageEmulator } from "firebase/storage";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  setPersistence,
  browserSessionPersistence,
} from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import {
  getFirestore as getFirestoreLite,
  connectFirestoreEmulator as connectFirestoreLiteEmulator,
} from "firebase/firestore/lite";
import { getFunctions, connectFunctionsEmulator } from "firebase/functions";
import { firebaseEmulatorConfig } from "./firebase-emulator-config";
export const isEmulator = import.meta.env.VITE_FIREBASE_ENV !== "production";
const emulator = isEmulator
  ? firebaseEmulatorConfig({
      VITE_FIREBASE_EMULATOR_PROJECT_ID: import.meta.env.VITE_FIREBASE_EMULATOR_PROJECT_ID,
      VITE_FIREBASE_AUTH_EMULATOR_PORT: import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_PORT,
      VITE_FIREBASE_FIRESTORE_EMULATOR_PORT: import.meta.env.VITE_FIREBASE_FIRESTORE_EMULATOR_PORT,
      VITE_FIREBASE_FUNCTIONS_EMULATOR_PORT: import.meta.env.VITE_FIREBASE_FUNCTIONS_EMULATOR_PORT,
      VITE_FIREBASE_STORAGE_EMULATOR_PORT: import.meta.env.VITE_FIREBASE_STORAGE_EMULATOR_PORT,
    })
  : undefined;
const productionConfig = {
  projectId: "satsuniccode",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  authDomain: "satsuniccode.firebaseapp.com",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: "295420145391",
};
if (!isEmulator && (!productionConfig.apiKey || !productionConfig.appId))
  throw new Error("Firebase production web configuration missing");
export const app = initializeApp(
  isEmulator
    ? {
        projectId: emulator!.projectId,
        apiKey: "demo-not-a-secret",
        authDomain: `${emulator!.projectId}.firebaseapp.com`,
        storageBucket: `${emulator!.projectId}.appspot.com`,
      }
    : productionConfig,
);
const appCheckSiteKey = import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY as
  string | undefined;
export const studioAppCheckConfigured = isEmulator || !!appCheckSiteKey;
if (!isEmulator && appCheckSiteKey)
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
export const auth = getAuth(app),
  db = getFirestore(app),
  functions = getFunctions(app, "us-central1");
export const litePublicDb = getFirestoreLite(app);
if (emulator) {
  connectAuthEmulator(auth, `http://${emulator.host}:${emulator.authPort}`, { disableWarnings: true });
  connectFirestoreEmulator(db, emulator.host, emulator.firestorePort);
  connectFirestoreLiteEmulator(litePublicDb, emulator.host, emulator.firestorePort);
  connectFunctionsEmulator(functions, emulator.host, emulator.functionsPort);
}
export const storage = getStorage(app);
if (emulator) connectStorageEmulator(storage, emulator.host, emulator.storagePort);
export const googleClientId: string =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";
export const googleOneTapReady =
  !isEmulator &&
  /^295420145391-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(
    googleClientId,
  );
export const authReady = setPersistence(auth, browserSessionPersistence);
