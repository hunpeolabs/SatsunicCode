import { httpsCallable } from "firebase/functions";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
} from "firebase/firestore";
import { functions, db, auth } from "../../firebase";
import type {
  Company,
  Contribution,
  PublicReview,
  SalaryInput,
  SalaryStats,
} from "../../../../../packages/contracts/src/community";
export { getProgress, changeProgress } from "../learner/api";
import { cohortKey } from "../../../../../packages/domain/src/compensation";
import {
  protectionAction,
  type ProtectionEnvelope,
} from "../../../../../packages/contracts/src/protection";
import { protectedCall, VerificationError } from "../../security/recaptcha";
const retryIds = new Map<string, string>();
const uploadRetries = new Set<string>();
export async function changeCommunity(
  input: Record<string, unknown>,
  options: {
    lookupOnly?: boolean;
    signal?: AbortSignal;
    requestId?: string;
  } = {},
) {
  const checkCancelled = () => {
    if (options.signal?.aborted)
      throw options.signal.reason instanceof VerificationError
        ? options.signal.reason
        : new VerificationError("cancelled");
  };
  checkCancelled();
  const uid = auth.currentUser?.uid,
    serialized = JSON.stringify(input),
    command = JSON.parse(serialized) as Record<string, unknown>;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(serialized),
  );
  checkCancelled();
  if (auth.currentUser?.uid !== uid)
    throw new VerificationError("session_changed");
  const key = `${uid}:${Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("")}`;
  if (retryIds.size >= 50 && !retryIds.has(key))
    retryIds.delete(retryIds.keys().next().value!);
  const requestId =
      options.requestId ?? retryIds.get(key) ?? crypto.randomUUID(),
    retry = retryIds.get(key) === requestId;
  retryIds.set(key, requestId);
  const send = async (protection?: ProtectionEnvelope) =>
    (
      await httpsCallable<
        Record<string, unknown>,
        { id: string; revision?: number; status?: string }
      >(functions, "changeCommunity", {
        timeout: command.action === "suggestCompanyProfile" ? 30000 : 70000,
      })({ ...command, requestId, ...(protection ? { protection } : {}) })
    ).data;
  const action = protectionAction(command);
  const result = action
    ? await protectedCall(
        action,
        retry,
        send,
        options.lookupOnly,
        options.signal,
      )
    : await send();
  if (retryIds.get(key) === requestId) retryIds.delete(key);
  return result;
}
export async function uploadCommunityLogo(
  uploadId: string,
  data: string,
  options: { lookupOnly?: boolean; signal?: AbortSignal } = {},
) {
  if (options.signal?.aborted)
    throw options.signal.reason instanceof VerificationError
      ? options.signal.reason
      : new VerificationError("cancelled");
  const uid = auth.currentUser?.uid,
    key = `${uid}:${uploadId}`,
    retry = uploadRetries.has(key);
  if (uploadRetries.size >= 50 && !retry)
    uploadRetries.delete(uploadRetries.values().next().value!);
  uploadRetries.add(key);
  return protectedCall(
    "community_logo_upload",
    retry,
    async (protection) =>
      (
        await httpsCallable<Record<string, unknown>, { uploadId: string }>(
          functions,
          "uploadCompanyLogo",
          { timeout: 30000 },
        )({ uploadId, data, ...(protection ? { protection } : {}) })
      ).data,
    options.lookupOnly,
    options.signal,
  );
}
export async function loadCompanies(cursor?: string) {
  const q = query(
    collection(db, "companies"),
    where("publicationState", "==", "PUBLISHED"),
    orderBy("__name__"),
    ...(cursor ? [startAfter(cursor)] : []),
    limit(30),
  );
  return (await getDocs(q)).docs.map(
    (d) => ({ ...d.data(), id: d.id }) as Company,
  );
}
export async function loadCompany(id: string) {
  const s = await getDoc(doc(db, "companies", id));
  return s.exists() ? ({ ...s.data(), id: s.id } as Company) : null;
}
export async function loadReviews(companyId: string, cursor?: string) {
  const q = query(
    collection(db, "publicReviews"),
    where("companyId", "==", companyId),
    orderBy("__name__"),
    ...(cursor ? [startAfter(cursor)] : []),
    limit(20),
  );
  return (await getDocs(q)).docs.map(
    (d) => ({ ...d.data(), id: d.id }) as PublicReview,
  );
}
export async function loadContributions(moderation = false, cursor?: string) {
  return (
    await httpsCallable<
      { moderation: boolean; cursor?: string },
      { items: Contribution[]; nextCursor: string | null }
    >(
      functions,
      "listCommunityContributions",
    )({ moderation, ...(cursor ? { cursor } : {}) })
  ).data;
}
export async function loadSalaryStats(
  input: Pick<
    SalaryInput,
    | "companyId"
    | "country"
    | "role"
    | "level"
    | "currency"
    | "basis"
    | "year"
    | "employmentType"
  >,
) {
  const s = await getDoc(doc(db, "salaryAggregates", cohortKey(input)));
  return s.exists() ? (s.data() as SalaryStats) : { available: false };
}

export async function loadCompanyStats(id: string) {
  const s = await getDoc(doc(db, "companyReviewStats", id));
  return s.exists()
    ? (s.data() as {
        employee: { count: number; sum: number; distribution: number[] };
        interview: { count: number; sum: number; distribution: number[] };
      })
    : null;
}

export async function getOwnContribution(input: Record<string, unknown>) {
  return (
    await httpsCallable<Record<string, unknown>, { item: Contribution | null }>(
      functions,
      "getOwnCommunityContribution",
    )(input)
  ).data.item;
}
