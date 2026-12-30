#!/usr/bin/env node
// FreeSky Parity & Isolation Gate
// Verifies MIT LICENSE preservation, upstream auto-updater isolation,
// docs/SKYDIVE_PARITY_MATRIX.md scorecard, and full unit test suite.
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

function assert(condition, message) {
  if (!condition) {
    console.error("FAIL:", message);
    process.exitCode = 1;
    return false;
  }
  console.log("PASS:", message);
  return true;
}

const license = read("LICENSE");
assert(
  license.includes("Copyright (c) 2026 Saad Kamal and Opensky contributors"),
  "MIT LICENSE retains original Opensky copyright notice",
);

const pkg = JSON.parse(read("package.json"));
assert(pkg.name === "freesky", 'package.json name is "freesky"');
assert(pkg.productName === "FreeSky", 'package.json productName is "FreeSky"');
assert(
  Array.isArray(pkg.build?.publish) && pkg.build.publish.length === 0,
  "package.json build.publish is empty ([]) — no upstream auto-update URL",
);

const updates = read("app/updates.js");
assert(
  /const repository = null;/.test(updates),
  "app/updates.js isolates repository = null",
);
assert(
  !updates.includes("api.github.com/repos/saadkamal/opensky"),
  "app/updates.js does not reference upstream GitHub Releases API",
);

const matrix = read("docs/SKYDIVE_PARITY_MATRIX.md");
const rows = [...matrix.matchAll(/\|\s*\*\*(HAVE|PARTIAL|MISSING)\*\*\s*\|/g)];
const counts = { HAVE: 0, PARTIAL: 0, MISSING: 0 };
for (const [, status] of rows) counts[status]++;
console.log(
  `MATRIX: ${counts.HAVE} HAVE, ${counts.PARTIAL} PARTIAL, ${counts.MISSING} MISSING (${rows.length} total)`,
);
assert(rows.length >= 10, "SKYDIVE_PARITY_MATRIX.md tracks all core rows");

if (process.exitCode) process.exit(process.exitCode);

console.log("Running full test suite (node --test)...");
const result = spawnSync(process.execPath, ["--test"], {
  cwd: root,
  stdio: "inherit",
});
if (result.status !== 0) process.exit(result.status ?? 1);
console.log("PASS: FreeSky parity gate green.");
