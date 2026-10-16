import { initializeApp } from "firebase-admin/app";
import { configureReleaseRuntime } from "./release-runtime";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import {
  onCall,
  HttpsError,
  onCallGenkit,
  type CallableRequest,
} from "firebase-functions/https";
import { learnerActor, admitLearnerRead } from "./learner-access";
import { genkit, z } from "genkit";
import {
  enrollSchema,
  executionInputSchema,
} from "../../packages/contracts/src";
import { dsaNodes } from "../../packages/domain/src/catalog";
import { nextActions } from "../../packages/domain/src/learning";
initializeApp();
const db = getFirestore();
const local = process.env.FUNCTIONS_EMULATOR === "true";
configureReleaseRuntime(local);
const opts = {
  region: "us-central1",
  enforceAppCheck: !local,
  maxInstances: 2,
};
function requireLearner(request: Pick<CallableRequest, "auth" | "app">) {
  return learnerActor(request);
}
export const enrollRoadmap = onCall(opts, async (request) => {
  const uid = requireLearner(request);
  const parsed = enrollSchema.safeParse(request.data);
  if (!parsed.success)
    throw new HttpsError("invalid-argument", "Invalid enrollment.");
  const input = parsed.data;
  if (input.trackSlug !== "dsa" || input.roadmapVersion !== "dsa-v1")
    throw new HttpsError(
      "failed-precondition",
      "This roadmap is not available yet.",
    );
  const userRef = db.doc(`users/${uid}`),
    ref = userRef.collection("enrollments").doc(input.roadmapVersion);
  return db.runTransaction(async (tx) => {
    const [existing, catalog, user] = await Promise.all([
      tx.get(ref),
      tx.get(db.doc("catalog/dsa-v1")),
      tx.get(userRef),
    ]);
    if (!catalog.exists || catalog.data()?.publicationState !== "PUBLISHED")
      throw new HttpsError("failed-precondition", "Roadmap unavailable.");
    if (!existing.exists)
      tx.create(ref, {
        ownerUid: uid,
        trackSlug: input.trackSlug,
        roadmapVersion: input.roadmapVersion,
        requestId: input.requestId,
        createdBy: uid,
        changedBy: uid,
        createdDate: FieldValue.serverTimestamp(),
        changedDate: FieldValue.serverTimestamp(),
        schemaVersion: 1,
      });
    tx.set(
      userRef,
      {
        activePlan: input.roadmapVersion,
        createdBy: uid,
        createdDate: user.exists
          ? user.data()?.createdDate
          : FieldValue.serverTimestamp(),
        changedBy: uid,
        changedDate: FieldValue.serverTimestamp(),
        schemaVersion: 1,
      },
      { merge: true },
    );
    return { enrollmentId: input.roadmapVersion };
  });
});
export const getNextActions = onCall(opts, async (request) => {
  const uid = requireLearner(request);
  await admitLearnerRead(uid);
  const user = await db.doc(`users/${uid}`).get();
  if (user.data()?.activePlan !== "dsa-v1") return { actions: [] };
  // No verified progress can be minted until a trusted evaluator exists.
  return { actions: nextActions(dsaNodes, {}) };
});
export const createSubmission = onCall(opts, async (request) => {
  requireLearner(request);
  const parsed = executionInputSchema.safeParse(request.data);
  if (!parsed.success || parsed.data.mode !== "submit")
    throw new HttpsError("invalid-argument", "Invalid submission.");
  throw new HttpsError(
    "unavailable",
    "Code execution requires an approved isolated runner. No verdict has been recorded.",
  );
});
// The actual exported streaming callable is fail-closed until quota, assessment,
// App Check and approved model/project evidence are complete. No canned response.
const ai = genkit({ plugins: [] });
const assistantFlow = ai.defineFlow(
  {
    name: "sendAssistantMessage",
    inputSchema: z
      .object({
        message: z.string().min(1).max(8000),
        clientRequestId: z.string().uuid(),
        locale: z.enum(["vi", "en"]),
      })
      .strict(),
    outputSchema: z.string(),
    streamSchema: z.string(),
  },
  async () => {
    throw new HttpsError(
      "unavailable",
      "Ask Satsunic has no approved Gemini configuration yet.",
    );
  },
);
export const sendAssistantMessage = onCallGenkit(
  { ...opts, authPolicy: (auth) => !!auth },
  assistantFlow,
);

// Availability exposes no secrets and never creates jobs or graded evidence.
export const getExecutionCapabilities = onCall(opts, async () => ({
  available: false,
  reason: "RUNNER_NOT_CONFIGURED",
  runtimes: [],
  gradingAvailable: false,
}));

export const createRun = onCall(opts, async (request) => {
  requireLearner(request);
  const parsed = executionInputSchema.safeParse(request.data);
  if (!parsed.success || parsed.data.mode !== "run")
    throw new HttpsError("invalid-argument", "Invalid run request.");
  throw new HttpsError(
    "unavailable",
    "No approved isolated runner is configured. Code was not executed.",
  );
});
export {
  uploadCompanyLogo,
  discardCompanyLogo,
  changeCommunity,
  listCommunityContributions,
  getOwnCommunityContribution,
} from "./community";
export { changeLearningProgress, getLearningProgress } from "./progress";
export {
  getStudioSession,
  listStudioContent,
  getStudioContent,
  changeStudioContent,
  getStudioOverview,
} from "./studio";

export { listStudioCatalog } from "./studio";

export {
  getStudioCapabilities,
  listAssignableStudioStaff,
} from "./studio-capabilities";
export {
  changeOwnProjectWork,
  listOwnProjectWork,
  getOwnProjectWork,
  listProjectAttempts,
  assignProjectReviewer,
  getProjectAttempt,
  reviewProjectAttempt,
} from "./studio-projects";
export {
  uploadStudioAsset,
  getScopedAsset,
  listStudioAssets,
} from "./studio-assets";
export {
  listInterviewMaterials,
  getInterviewMaterial,
  changeInterviewMaterial,
} from "./studio-interviews";
export {
  openOwnSupportCase,
  listSupportTriage,
  assignSupportCase,
  listAssignedSupportCases,
  listOwnSupportCases,
  getSupportCase,
  changeSupportCase,
} from "./studio-support";
export {
  changeOwnPublishedProgress,
  getOwnVersionedProgress,
} from "./studio-progress";
export { getStudioSiteConfig, changeStudioSiteConfig } from "./studio-site";
export {
  revalidateStudioImport,
  dryRunStudioImport,
  getStudioImport,
  listStudioImports,
  applyStudioImportBatch,
} from "./studio-import";
export {
  lookupStudioAccount,
  listStudioStaff,
  listStudioAccessRequests,
  proposeStudioAccess,
  decideStudioAccess,
  createStudioAccessLink,
  revokeStudioAccessLink,
  redeemStudioAccessLink,
} from "./studio-access";
export {
  listStudioCommunity,
  getStudioCommunityCase,
  changeStudioCommunity,
} from "./studio-community";
export {
  listStudioAudit,
  getStudioOperations,
  getStudioManagementOverview,
} from "./studio-operations";
export { getLearnerProfile, changeLearnerProfile } from "./learner-profile";
export { getLearnerDashboard } from "./progress";
export { getPublishedDsaV1, getDsaExecutionCapabilitiesV1, createDsaRunV1,
  createDsaSubmissionV1, getDsaExecutionJobV1, cancelDsaExecutionV1 } from "./dsa-callables";
export { dispatchDsaExecutionV1, recoverDsaExecutionsV1 } from "./dsa-runtime-workers";

// Public read-only HTML/discovery endpoint. Its adapter enforces the public data boundary.
export { publicDiscovery } from "./discovery/http";

export { getStudioCurriculum, changeStudioCurriculum } from "./studio-curriculum";

// Consent-aware growth, private feedback and server-verified achievements (default off).
export {createGrowthSession,ingestGrowthEvents,linkGrowthAccount,revokeGrowthSession,projectGrowthEvents,reconcileGrowthEvents} from "./growth/ingest";
export {getGrowthSnapshot,getGrowthReportStatus,startGrowthReport,continueGrowthReports,listGrowthLearners,getGrowthLearner,getGrowthHealth} from "./growth/reports";
export {observeGrowthRegistration,observeGrowthLearning,observeGrowthRoadmap,observeGrowthProject,observeGrowthExecutionFailure,observeGrowthDeletion,startGrowthDeletion,maintainGrowthData} from "./growth/lifecycle";
export {issueFeedbackCapability,submitFeedback,getFeedbackReceipt,listFeedback,getFeedback,changeFeedback,listFeedbackAssignees,getFeedbackStats} from "./feedback";
export {awardDsaAchievement,getOwnAchievements,changeAchievementPreferences} from "./achievements/awards";
export {getLeaderboard,refreshAchievementRanking} from "./achievements/ranking";

export {collectGrowthBaseline,excludeGrowthStaff} from "./growth/baseline";
