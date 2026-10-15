import { getApp, applicationDefault } from "firebase-admin/app";
import type {
  ProtectionAction,
  AssessmentEnvelope,
} from "../../packages/contracts/src/protection";

export type RecaptchaConfig = {
  mode: "off" | "observe" | "enforce";
  project: "satsuniccode";
  scoreKey: string;
  challengeKey: string;
  hosts: string[];
  threshold: number;
  monthlyLimit: number;
};
export function recaptchaConfig(): RecaptchaConfig {
  const value = process.env.RECAPTCHA_MODE ?? "off";
  if (!["off", "observe", "enforce"].includes(value))
    throw new Error("RECAPTCHA_CONFIG_INVALID");
  if (value === "off")
    return {
      mode: "off",
      project: "satsuniccode",
      scoreKey: "",
      challengeKey: "",
      hosts: [],
      threshold: 0.3,
      monthlyLimit: 1000,
    };
  const threshold = Number(process.env.RECAPTCHA_THRESHOLD ?? "0.3");
  const monthlyLimit = Number(process.env.RECAPTCHA_MONTHLY_LIMIT ?? "1000");
  if (
    !Number.isFinite(threshold) ||
    threshold < 0 ||
    threshold > 1 ||
    !Number.isSafeInteger(monthlyLimit) ||
    monthlyLimit < 1 ||
    monthlyLimit > 1000
  )
    throw new Error("RECAPTCHA_CONFIG_INVALID");
  return {
    mode: value as RecaptchaConfig["mode"],
    project: "satsuniccode",
    scoreKey: process.env.RECAPTCHA_SCORE_SITE_KEY ?? "",
    challengeKey: process.env.RECAPTCHA_CHALLENGE_SITE_KEY ?? "",
    hosts: (process.env.RECAPTCHA_ALLOWED_HOSTS ?? "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
    threshold,
    monthlyLimit,
  };
}
export type Assessment = {
  valid: boolean;
  score: number | null;
  challenge: string;
};
export function assessmentResult(
  data: unknown,
  action: ProtectionAction,
  config: RecaptchaConfig,
): Assessment {
  const value = data as {
    tokenProperties?: { valid?: unknown; action?: unknown; hostname?: unknown };
    riskAnalysis?: { score?: unknown; challenge?: unknown };
  } | null;
  const props = value?.tokenProperties,
    score = value?.riskAnalysis?.score;
  return {
    valid:
      props?.valid === true &&
      props.action === action &&
      typeof props.hostname === "string" &&
      config.hosts.includes(props.hostname),
    score:
      typeof score === "number" &&
      Number.isFinite(score) &&
      score >= 0 &&
      score <= 1
        ? score
        : null,
    challenge:
      typeof value?.riskAnalysis?.challenge === "string"
        ? value.riskAnalysis.challenge
        : "UNKNOWN",
  };
}
/** No fixture bypass. Local tests replace the adapter; real I/O requires separate live admission. */
export async function assessRecaptcha(
  envelope: AssessmentEnvelope,
  action: ProtectionAction,
  config: RecaptchaConfig,
): Promise<Assessment> {
  if (
    process.env.RECAPTCHA_LIVE_ENABLED !== "true" ||
    !config.scoreKey ||
    !config.challengeKey ||
    !config.hosts.length
  )
    throw new Error("RECAPTCHA_LIVE_NOT_ADMITTED");
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const work = async () => {
      const credential = getApp().options.credential ?? applicationDefault();
      const access = await credential.getAccessToken();
      if (controller.signal.aborted) throw new Error("RECAPTCHA_TIMEOUT");
      const response = await fetch(
        `https://recaptchaenterprise.googleapis.com/v1/projects/${config.project}/assessments`,
        {
          method: "POST",
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${access.access_token}`,
            "Content-Type": "application/json",
            "x-goog-user-project": config.project,
          },
          body: JSON.stringify({
            event: {
              token: envelope.token,
              siteKey:
                envelope.stage === "score"
                  ? config.scoreKey
                  : config.challengeKey,
              expectedAction: action,
            },
          }),
        },
      );
      if (!response.ok) {
        // Release the provider connection even when its error body is not used.
        await response.body?.cancel().catch(() => {});
        throw new Error("RECAPTCHA_PROVIDER_UNAVAILABLE");
      }
      if (!response.body) throw new Error("RECAPTCHA_RESPONSE_INVALID");
      const reader = response.body.getReader(),
        decoder = new TextDecoder();
      let text = "",
        bytes = 0;
      try {
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          bytes += chunk.value.byteLength;
          if (bytes > 65536) {
            await reader.cancel();
            throw new Error("RECAPTCHA_RESPONSE_INVALID");
          }
          text += decoder.decode(chunk.value, { stream: true });
        }
        text += decoder.decode();
      } finally {
        reader.releaseLock();
      }
      return assessmentResult(JSON.parse(text), action, config);
    };
    return await Promise.race([
      work(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error("RECAPTCHA_TIMEOUT"));
        }, 8000);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
