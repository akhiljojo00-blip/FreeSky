const test = require("node:test");
const assert = require("node:assert/strict");
const {
  sampleSignature,
  frameDeltaRatio,
  hasMeaningfulChange,
  CADENCE_PROFILES,
  AdaptiveCadence,
} = require("../app/screen-sample");
const { classifySteeringInput } = require("../app/skydive");

test("sampleSignature and frameDeltaRatio ignore minor noise and catch real screen changes", () => {
  const base = "data:image/jpeg;base64," + "A".repeat(400);
  const tinyNoise = "data:image/jpeg;base64," + "A".repeat(396) + "BBBB";
  const bigChange = "data:image/jpeg;base64," + "Z".repeat(400);

  const sBase = sampleSignature(base);
  const sNoise = sampleSignature(tinyNoise);
  const sBig = sampleSignature(bigChange);

  assert.equal(sBase.length, 64);
  assert.equal(frameDeltaRatio(sBase, sBase), 0);
  assert.equal(hasMeaningfulChange(sBase, sNoise), false);
  assert.equal(hasMeaningfulChange(sBase, sBig), true);
  assert.equal(frameDeltaRatio(null, sBig), 1);
});

test("AdaptiveCadence boosts on change/input and backs off smoothly on static screens", () => {
  const def = new AdaptiveCadence("default");
  assert.equal(def.currentMs, CADENCE_PROFILES.default.baseMs);
  assert.equal(def.nextDelay(false), 1500);
  assert.equal(def.nextDelay(false), 2250);
  assert.equal(def.nextDelay(false), 3000);
  assert.equal(def.nextDelay(false), 3000); // capped at maxMs
  assert.equal(def.nextDelay(true), CADENCE_PROFILES.default.minMs);

  const fast = new AdaptiveCadence("fastest");
  assert.equal(fast.profile.minMs < def.profile.minMs, true);
  assert.equal(fast.profile.baseMs < def.profile.baseMs, true);
  assert.equal(fast.profile.quality < def.profile.quality, true);
  assert.equal(fast.boost(), CADENCE_PROFILES.fastest.minMs);
});

test("classifySteeringInput preserves active voice session for stop, wait, and redirects", () => {
  assert.deepEqual(classifySteeringInput("stop"), {
    kind: "stop",
    preserveVoice: true,
    text: "stop",
  });
  assert.deepEqual(classifySteeringInput("wait"), {
    kind: "wait",
    preserveVoice: true,
    text: "wait",
  });
  assert.deepEqual(classifySteeringInput("no, the other tab"), {
    kind: "redirect",
    preserveVoice: true,
    text: "no, the other tab",
  });
  assert.equal(classifySteeringInput("   "), null);
});
