import { trackAction, trackOutcome } from "./analytics";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { auth, authReady } from "./firebase";
import { startGooglePopup, stopGoogleAutoSignIn } from "./google-one-tap";
const Session = createContext<User | null>(null);
const Controls = createContext({
  ready: false,
  failed: false,
  promptVersion: 0,
  suppressed: false,
  googlePending: false,
  googleError: null as "blocked" | "failed" | null,
  requestGoogle: () => {},
  logout: async () => {},
});
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null),
    [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false),
    [promptVersion] = useState(0),
    [suppressed, setSuppressed] = useState(() => {
      try {
        return (
          sessionStorage.getItem("satsuniccode.one-tap-suppressed") === "true"
        );
      } catch {
        return false;
      }
    });
  const pendingRef = useRef(false);
  const [googlePending, setGooglePending] = useState(false);
  const [googleError, setGoogleError] = useState<"blocked" | "failed" | null>(
    null,
  );
  useEffect(() => {
    let live = true;
    let stop: (() => void) | undefined;
    let observed = false,
      signedIn = false;
    void authReady
      .then(() => {
        if (live)
          stop = onAuthStateChanged(auth, (u) => {
            const next = !!u && !u.isAnonymous;
            if (
              observed &&
              !signedIn &&
              next &&
              u?.providerData.some((p) => p.providerId === "google.com")
            )
              trackOutcome("login", "google");
            observed = true;
            signedIn = next;
            setUser(u);
            setReady(true);
          });
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
      stop?.();
    };
  }, []);
  return (
    <Controls.Provider
      value={{
        ready,
        failed,
        promptVersion,
        suppressed,
        googlePending,
        googleError,
        requestGoogle: () => {
          if (pendingRef.current || !ready || failed) return;
          pendingRef.current = true;
          setGooglePending(true);
          setGoogleError(null);
          trackAction("login_intent");
          // A deliberate click must not compete with automatic One Tap.
          setSuppressed(true);
          try {
            sessionStorage.setItem("satsuniccode.one-tap-suppressed", "true");
          } catch {}
          void startGooglePopup(auth)
            .catch((error: unknown) => {
              setGoogleError(
                (error as { code?: string } | null)?.code ===
                  "auth/popup-blocked"
                  ? "blocked"
                  : "failed",
              );
            })
            .finally(() => {
              pendingRef.current = false;
              setGooglePending(false);
            });
        },
        logout: async () => {
          setSuppressed(true);
          try {
            sessionStorage.setItem("satsuniccode.one-tap-suppressed", "true");
          } catch {}
          stopGoogleAutoSignIn();
          await signOut(auth);
        },
      }}
    >
      <Session.Provider value={user}>
        <div key={user && !user.isAnonymous ? user.uid : "guest"}>
          {children}
        </div>
      </Session.Provider>
    </Controls.Provider>
  );
}
export const useSession = () => useContext(Session);
export const useAccountControls = () => useContext(Controls);
