/** Local-only settings. Call only in the emulator branch; never changes a production target. */
export function firebaseEmulatorConfig(env: Readonly<Record<string, unknown>>) {
  const projectId = env.VITE_FIREBASE_EMULATOR_PROJECT_ID ?? "demo-satsuniccode";
  if (typeof projectId !== "string" || !/^demo-[a-z0-9](?:[a-z0-9-]{0,23}[a-z0-9])?$/.test(projectId))
    throw new Error("Invalid Firebase demo emulator project");
  const port = (name: string, fallback: number) => {
    const value = env[name];
    if (value === undefined) return fallback;
    if (typeof value !== "string" || !/^[1-9][0-9]{0,4}$/.test(value) || Number(value) > 65535)
      throw new Error("Invalid Firebase emulator port");
    return Number(value);
  };
  return {
    projectId,
    host: "127.0.0.1",
    authPort: port("VITE_FIREBASE_AUTH_EMULATOR_PORT", 9099),
    firestorePort: port("VITE_FIREBASE_FIRESTORE_EMULATOR_PORT", 8080),
    functionsPort: port("VITE_FIREBASE_FUNCTIONS_EMULATOR_PORT", 5001),
    storagePort: port("VITE_FIREBASE_STORAGE_EMULATOR_PORT", 9199),
  } as const;
}
