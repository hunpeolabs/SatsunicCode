import { doc, getDocFromServer, setDoc } from "firebase/firestore";
import { db, isEmulator } from "../../../apps/web/src/firebase";

export async function checkDsaPermissions(
  uid: string,
  other: string,
  requestId: string,
) {
  if (!isEmulator || !other.startsWith("dsa-no-owner-"))
    throw Error("Demo fixture only");
  const operations = [
    () => getDocFromServer(doc(db, `users/${other}/submissions/${requestId}`)),
    () => getDocFromServer(doc(db, `executionOwners/${uid}/jobs/${requestId}`)),
    () =>
      setDoc(doc(db, `executionOwners/${uid}/jobs/${requestId}`), {
        state: "EVALUATED",
        verdict: "ACCEPTED",
      }),
    () =>
      setDoc(doc(db, `users/${uid}/submissions/${requestId}`), {
        verdict: "ACCEPTED",
      }),
    () =>
      setDoc(doc(db, `users/${uid}/verifiedProgress/duplicate-check-v1`), {
        verdict: "ACCEPTED",
      }),
  ];
  return Promise.all(
    operations.map(async (operation) => {
      try {
        await operation();
        return "UNEXPECTED_SUCCESS";
      } catch (error) {
        return (error as { code: string }).code;
      }
    }),
  );
}
