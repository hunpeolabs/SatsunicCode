/* Accelerated local invocation of the real scheduled handler. Not Cloud Scheduler proof. */
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:18427";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:19427";
process.env.GCLOUD_PROJECT = "demo-feedcode-growth";
process.env.FUNCTIONS_EMULATOR = "true";
require("firebase-admin/app").initializeApp({
  projectId: "demo-feedcode-growth",
});
const {
  continueGrowthReports,
} = require("/private/tmp/feedcode-growth-v2/functions/lib/functions/src/growth/reports");
(async () => {
  const deadline = Date.now() + 300000;
  let ticks = 0;
  while (Date.now() < deadline) {
    await continueGrowthReports.run({
      scheduleTime: new Date().toISOString(),
      jobName: "isolated-demo-test",
    });
    console.log("report tick", ++ticks);
    await new Promise((r) => setTimeout(r, 5000));
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
