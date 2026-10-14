import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
if (
  process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080" ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099"
)
  throw Error("Explicit local emulators required");
const app = initializeApp({ projectId: "demo-satsuniccode" }),
  auth = getAuth(app),
  db = getFirestore(app);
for (const [name, roles] of [
  ["author", ["editor"]],
  ["reviewer", ["reviewer"]],
  ["publisher", ["publisher"]],
]) {
  const email = `studio-${name}@example.test`;
  let user;
  try {
    user = await auth.getUserByEmail(email);
  } catch (e) {
    if (e.code !== "auth/user-not-found") throw e;
    user = await auth.createUser({ email, password: "local-studio-test-123" });
  }
  await db.doc(`studioAccess/${user.uid}`).set({
    active: true,
    roles,
    tracks: ["*"],
    expiresAtMs: Date.now() + 86400000,
  });
}
console.log(
  "Three synthetic Studio identities ready in demo-satsuniccode emulators.",
);
