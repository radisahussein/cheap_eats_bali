/**
 * Weekly readout: bun scripts/growth-readout.ts growth-weeks.json
 * The file holds one object per finished week, numbers copied from PostHog (see docs/growth/plan.md):
 * { "weeks": [{ "visits": 0, "placeOpens": 0, "directions": 0, "signups": 0, "contributors": 0 }],
 *   "homeView": { "map": { "n": 0, "hits": 0 }, "list": { "n": 0, "hits": 0 } },
 *   "shareButton": { "icon": { "n": 0, "hits": 0 }, "whatsapp": { "n": 0, "hits": 0 } } }
 */
import { readFileSync } from "node:fs";
import {
  type Arm,
  type Counts,
  funnel,
  readTest,
  sampleSizePerArm,
} from "../lib/growth-readout";

type Input = {
  weeks: Counts[];
  homeView?: { map: Arm; list: Arm };
  shareButton?: { icon: Arm; whatsapp: Arm };
};
const pct = (x: number | null) =>
  x === null ? "-" : `${(x * 100).toFixed(1)}%`;

const input: Input = JSON.parse(
  readFileSync(process.argv[2] ?? "growth-weeks.json", "utf8"),
);
console.log(`## Readout after week ${input.weeks.length} of 6\n`);
console.log(
  "| Stage | Total | Target | Share of previous stage | Pace |\n|---|---|---|---|---|",
);
for (const row of funnel(input.weeks)) {
  console.log(
    `| ${row.stage} | ${row.total} | ${row.target} | ${pct(row.rateOfPrevious)} | ${row.onPace ? "on pace" : "behind"} |`,
  );
}
const tests = [
  {
    name: "Phone map page: map first (a) or list first (b)",
    arms:
      input.homeView && ([input.homeView.map, input.homeView.list] as const),
    need: sampleSizePerArm(0.25, 0.31),
  },
  {
    name: "Place page: share icon (a) or WhatsApp button (b)",
    arms:
      input.shareButton &&
      ([input.shareButton.icon, input.shareButton.whatsapp] as const),
    need: sampleSizePerArm(0.02, 0.05),
  },
];
for (const t of tests) {
  if (!t.arms) continue;
  const r = readTest(t.arms[0], t.arms[1], t.need);
  const line =
    r.verdict === "wait"
      ? `wait: ${r.have} of ${r.needPerArm} per version`
      : `${r.verdict} (p = ${r.p.toFixed(3)})`;
  console.log(`\n**${t.name}**: ${line}`);
}
