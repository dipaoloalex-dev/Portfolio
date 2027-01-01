/**
 * Runs every automated check in sequence.
 * Usage: npm test   (or node tests/run-all.mjs)
 */
import { spawnSync } from "node:child_process";

const suites = [
    "tests/smoke.mjs",
    "tests/check-previews.mjs",
    "tests/check-selfhosted.mjs",
    "tests/check-a11y-final.mjs",
    "tests/check-i18n.mjs",
    "tests/check-home.mjs",
    "tests/check-nav.mjs",
];

let failed = false;
for (const suite of suites) {
    console.log(`\n=== ${suite} ===`);
    const result = spawnSync(process.execPath, [suite], { stdio: "inherit" });
    if (result.status !== 0) failed = true;
}
process.exit(failed ? 1 : 0);
