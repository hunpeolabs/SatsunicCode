import { describe, it, expect } from "vitest";
import { firebaseEmulatorConfig } from "../../apps/web/src/firebase-emulator-config";
describe("loopback-only demo Firebase targets", () => {
  it("retains existing defaults", () => {
    expect(firebaseEmulatorConfig({})).toEqual({projectId:"demo-satsuniccode",host:"127.0.0.1",authPort:9099,firestorePort:8080,functionsPort:5001,storagePort:9199});
  });
  it("permits isolated demo ports without allowing a host override", () => {
    expect(firebaseEmulatorConfig({VITE_FIREBASE_EMULATOR_PROJECT_ID:"demo-dsa-ui-sdk",VITE_FIREBASE_AUTH_EMULATOR_PORT:"28611",VITE_FIREBASE_FIRESTORE_EMULATOR_PORT:"28613",VITE_FIREBASE_FUNCTIONS_EMULATOR_PORT:"28612",VITE_FIREBASE_STORAGE_EMULATOR_PORT:"28618",VITE_FIREBASE_EMULATOR_HOST:"example.com"})).toEqual({projectId:"demo-dsa-ui-sdk",host:"127.0.0.1",authPort:28611,firestorePort:28613,functionsPort:28612,storagePort:28618});
  });
  it.each(["satsuniccode","demo-","demo-../live","demo-owner-","demo-"+"x".repeat(26)])("rejects invalid or non-demo project %s", projectId => {
    expect(()=>firebaseEmulatorConfig({VITE_FIREBASE_EMULATOR_PROJECT_ID:projectId})).toThrow();
  });
  it.each(["0","65536","-1","1.5","8080abc","",8080])("rejects malformed or out-of-range port %s", value => {
    expect(()=>firebaseEmulatorConfig({VITE_FIREBASE_FIRESTORE_EMULATOR_PORT:value})).toThrow();
  });
  it("accepts both port bounds", () => {
    expect(firebaseEmulatorConfig({VITE_FIREBASE_AUTH_EMULATOR_PORT:"1",VITE_FIREBASE_STORAGE_EMULATOR_PORT:"65535"})).toMatchObject({authPort:1,storagePort:65535});
  });
});
