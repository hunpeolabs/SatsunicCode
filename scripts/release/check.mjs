import { readFile, appendFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { assert, evidenceDir, safeCode } from "./core.mjs";

try {
  if (process.argv[2] === "summary") {
    let journal;
    try {
      journal = JSON.parse(
        await readFile(path.join(evidenceDir(), "journal.json"), "utf8"),
      );
    } catch {
      journal = { status: "BLOCKED_BEFORE_DEPLOYMENT", steps: [] };
    }
    if (process.env.GITHUB_STEP_SUMMARY)
      await appendFile(
        process.env.GITHUB_STEP_SUMMARY,
        `\nFinal production result: **${/^[A-Z_]+$/.test(journal.status) ? journal.status : "UNKNOWN"}**\n\n` +
          "Provider deployment, browser smoke and whole-product acceptance are separate evidence. See the release journal artifact.\n",
      );
  } else {
    // Never print a matched line: secret findings identify only the condition.
    const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
      .split("\0")
      .filter(Boolean);
    for (const file of files) {
      let bytes;
      try {
        bytes = await readFile(file);
      } catch {
        continue;
      } // Tracked deletion is allowed.
      if (bytes.includes(0) || bytes.length > 2 * 1024 * 1024) continue;
      const text = bytes.toString("utf8");
      assert(
        !/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text),
        "PRIVATE_KEY_IN_TRACKED_SOURCE",
      );
      assert(
        !/\b(?:ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{70,}|AKIA[A-Z0-9]{16})\b/.test(
          text,
        ),
        "CREDENTIAL_PATTERN_IN_TRACKED_SOURCE",
      );
    }
    for (const file of execFileSync(
      "git",
      ["ls-files", "scripts/release/*.mjs"],
      { encoding: "utf8" },
    )
      .trim()
      .split("\n")
      .filter(Boolean))
      execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
  }
  console.log("RELEASE_CHECK_PASSED");
} catch (error) {
  console.error(safeCode(error));
  process.exitCode = 1;
}
