// eval/run.ts: placeholder for `bun run eval`, installed by the defense kit (B0).
// The real runner is written in B7 (docs/case/FABLE_KICKOFF.md): it evaluates every gold case
// with the engine, in DE and FR, and reports accuracy, safety errors and latency.
// Until then this script measures NOTHING and says so. It never prints a number it did not measure.
// Run locally with bun only: it is not part of the app bundle (the app runs on a Worker, no `fs`).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const casesDir = join(root, "eval", "cases");
const engineEntry = join(root, "src", "engine", "evaluate.ts");

const caseFiles = existsSync(casesDir)
  ? readdirSync(casesDir)
      .filter((name) => name.endsWith(".json"))
      .sort()
  : [];

let unreadable = 0;
for (const name of caseFiles) {
  try {
    JSON.parse(readFileSync(join(casesDir, name), "utf8"));
  } catch (error) {
    unreadable += 1;
    console.error(`unreadable case ${name}: ${(error as Error).message}`);
  }
}

console.log(
  `gold cases found:  ${caseFiles.length} (eval/cases/*.json), unreadable: ${unreadable}`,
);
console.log("accuracy:          NOT MEASURED (runner not written yet, B7)");
console.log("p50 latency:       NOT MEASURED");
console.log("valid-JSON rate:   NOT MEASURED (booklet reader eval, B4)");

if (existsSync(engineEntry)) {
  console.error(
    "src/engine/evaluate.ts exists but eval/run.ts is still the B0 placeholder: write the real runner (B7).",
  );
  process.exit(1);
}
process.exit(unreadable > 0 ? 1 : 0);
