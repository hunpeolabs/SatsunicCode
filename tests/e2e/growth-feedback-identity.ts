// Test-only local helper; never imported by the product.
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut,
  updateProfile,
} from "firebase/auth";
import { auth, authReady } from "../../apps/web/src/firebase";
function local() {
  if (
    auth.app.options.projectId !== "demo-feedcode-growth" ||
    location.hostname !== "127.0.0.1"
  )
    throw Error("ISOLATED_EMULATOR_ONLY");
}
export async function browserStaff() {
  local();
  await authReady;
  try {
    await signInWithEmailAndPassword(
      auth,
      "growth-browser-staff@example.test",
      "Emulator-only-123!",
    );
  } catch {
    await createUserWithEmailAndPassword(
      auth,
      "growth-browser-staff@example.test",
      "Emulator-only-123!",
    );
  }
  await updateProfile(auth.currentUser!, { displayName: "Studio Demo" });
  return auth.currentUser!.uid;
}
export async function browserLogout() {
  local();
  await signOut(auth);
}
export async function browserAnonymous() {
  local();
  await authReady;
  return (await signInAnonymously(auth)).user.uid;
}

export async function browserLearner() {
  local();
  await authReady;
  const u = await createUserWithEmailAndPassword(
    auth,
    `growth-browser-${crypto.randomUUID()}@example.test`,
    "Emulator-only-123!",
  );
  return u.user.uid;
}
