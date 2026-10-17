import { signOut, deleteUser, signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "../../../../apps/web/src/firebase";
export async function logoutFixture() {
  if (auth.app.options.projectId !== "demo-satsuniccode")
    throw new Error("Local synthetic fixture only");
  await signOut(auth);
}

export async function removeFixture(email: string) {
  if (
    auth.app.options.projectId !== "demo-satsuniccode" ||
    location.hostname !== "127.0.0.1" ||
    !/^recaptcha-s1-ui-[a-zA-Z0-9-]+@example\.test$/.test(email)
  )
    throw new Error("Cleanup fixture scope mismatch");
  if (auth.currentUser?.email !== email) {
    try {
      await signInWithEmailAndPassword(
        auth,
        email,
        "synthetic-emulator-only-123",
      );
    } catch (error) {
      if (
        ["auth/user-not-found", "auth/invalid-credential"].includes(
          (error as { code: string }).code,
        )
      )
        return;
      throw error;
    }
  }
  if (auth.currentUser?.email !== email)
    throw new Error("Cleanup user mismatch");
  await deleteUser(auth.currentUser);
}

export async function checkProtectionDenied() {
  if (
    auth.app.options.projectId !== "demo-satsuniccode" ||
    location.hostname !== "127.0.0.1" ||
    !/^recaptcha-s1-ui-[a-zA-Z0-9-]+@example\.test$/.test(
      auth.currentUser?.email ?? "",
    )
  )
    throw new Error("Named local fixture required");
  const result: Record<string, string> = {};
  for (const collection of [
    "protectionAttempts",
    "protectionRate",
    "protectionBudget",
    "protectionTokens",
  ]) {
    const ref = doc(db, collection, `recaptcha-s1-ui-${auth.currentUser!.uid}`);
    for (const operation of ["get", "write"]) {
      try {
        if (operation === "get") await getDoc(ref);
        else await setDoc(ref, { fixture: true });
        result[`${collection}:${operation}`] = "UNEXPECTED_ALLOWED";
      } catch (error) {
        result[`${collection}:${operation}`] = (error as { code: string }).code;
      }
    }
  }
  return result;
}
