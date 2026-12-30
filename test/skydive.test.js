const test = require("node:test");
const assert = require("node:assert/strict");
const {
  OVERLAY_COLORS,
  COLOR_NAMES,
  overlayColor,
  overlayTheme,
  isGuideActionAllowed,
  GUIDE_BLOCKED_MESSAGE,
  speedMode,
  speedTiming,
  cursorSpeed,
  cursorTiming,
  parseColorCommand,
  parseGuideCommand,
  parseSpeedCommand,
} = require("../app/skydive");
const { local, validate } = require("../app/commands");
const { setOption } = require("../app/options");

test("overlay color presets expose gold, cyan, emerald, crimson, and white with dark card surfaces", () => {
  assert.deepEqual(COLOR_NAMES, [
    "gold",
    "cyan",
    "emerald",
    "crimson",
    "white",
  ]);
  for (const name of COLOR_NAMES) {
    const preset = OVERLAY_COLORS[name];
    assert.ok(
      preset.accent && preset.stroke && preset.cardBg && preset.cardText,
    );
    assert.equal(overlayTheme(name).name, name);
  }
  assert.equal(overlayColor("GOLD"), "gold");
  assert.equal(overlayColor("unknown"), "cyan");
});

test("parseColorCommand handles voice and text color changes", () => {
  assert.deepEqual(parseColorCommand("change overlay text to gold"), {
    color: "gold",
  });
  assert.deepEqual(parseColorCommand("overlay color cyan"), { color: "cyan" });
  assert.deepEqual(parseColorCommand("set highlight color to emerald."), {
    color: "emerald",
  });
  assert.deepEqual(parseColorCommand("use crimson highlights"), {
    color: "crimson",
  });
  assert.equal(parseColorCommand("open chrome"), null);
  assert.equal(parseColorCommand("overlay color neon-purple"), null);
});

test("local command routing maps color, speed, and guide mode commands", () => {
  assert.deepEqual(local("overlay color gold"), {
    action: "overlay_color",
    text: "gold",
  });
  assert.deepEqual(local("cursor speed fast"), {
    action: "cursor_speed",
    text: "fast",
  });
  assert.deepEqual(local("switch to fastest mode"), {
    action: "speed_mode",
    text: "fastest",
  });
  assert.deepEqual(local("guide mode on"), {
    action: "guide_mode",
    text: "on",
  });
  assert.deepEqual(local("guide mode off"), {
    action: "guide_mode",
    text: "off",
  });
});

test("new overlay annotation primitives (circle, arrow, callout) validate cleanly", () => {
  assert.doesNotThrow(() =>
    validate([
      { action: "circle", x: 100, y: 120, w: 80, h: 60, effect: "none" },
      { action: "arrow", x: 300, y: 400, w: -80, h: -60, effect: "none" },
      {
        action: "callout",
        x: 200,
        y: 200,
        title: "Step 1",
        text: "Click the blue button",
        effect: "none",
      },
    ]),
  );
  assert.throws(() =>
    validate([{ action: "arrow", x: 10, y: 10, w: -50, h: 0, effect: "none" }]),
  );
  assert.throws(() =>
    validate([{ action: "arrow", x: 100, y: 100, w: 0, h: 0, effect: "none" }]),
  );
  assert.throws(() =>
    validate([{ action: "callout", x: 100, y: 100, effect: "none" }]),
  );
  assert.throws(() =>
    validate([
      { action: "circle", x: 950, y: 950, w: 100, h: 100, effect: "none" },
    ]),
  );
});

test("Guide Mode hard-blocks real mouse, keyboard, and app-launch actions while allowing annotations", () => {
  assert.ok(GUIDE_BLOCKED_MESSAGE.includes("blocked"));
  for (const allowed of [
    "label",
    "box",
    "line",
    "circle",
    "arrow",
    "callout",
    "numbers",
    "pointer",
    "tap",
    "wait",
    "guide_mode",
    "overlay_color",
    "cursor_speed",
    "speed_mode",
  ])
    assert.equal(isGuideActionAllowed(allowed), true, allowed);

  for (const blocked of [
    "click",
    "double_click",
    "right_click",
    "drag",
    "move",
    "type",
    "press",
    "scroll",
    "open",
    "record",
  ])
    assert.equal(isGuideActionAllowed(blocked), false, blocked);
});

test("parseGuideCommand recognizes explicit toggles and teaching intents", () => {
  assert.deepEqual(parseGuideCommand("guide mode on"), {
    enabled: true,
    continue: false,
  });
  assert.deepEqual(parseGuideCommand("turn off guide mode"), {
    enabled: false,
    continue: false,
  });
  assert.deepEqual(parseGuideCommand("teach me how to pin a tab"), {
    enabled: true,
    continue: true,
    text: "teach me how to pin a tab",
  });
  assert.deepEqual(parseGuideCommand("show me where Settings is"), {
    enabled: true,
    continue: true,
    text: "show me where Settings is",
  });
  assert.equal(parseGuideCommand("click the Save button"), null);
});

test("speedMode and cursorSpeed presets map to distinct timings and persist via setOption", () => {
  assert.equal(speedMode("fastest"), "fastest");
  assert.equal(speedMode("invalid"), "default");
  assert.ok(
    speedTiming("fastest").afterActionMs < speedTiming("default").afterActionMs,
  );

  assert.equal(cursorSpeed("instant"), "instant");
  assert.equal(cursorSpeed("bogus"), "normal");
  assert.ok(cursorTiming("slow").restMs > cursorTiming("normal").restMs);
  assert.ok(cursorTiming("normal").restMs > cursorTiming("fast").restMs);
  assert.equal(cursorTiming("instant").restMs, 0);
  assert.equal(cursorTiming("instant").pointerTransitionMs, 0);

  assert.deepEqual(parseSpeedCommand("cursor speed instant"), {
    kind: "cursorSpeed",
    value: "instant",
  });
  assert.deepEqual(parseSpeedCommand("switch to fastest mode"), {
    kind: "speedMode",
    value: "fastest",
  });
  assert.deepEqual(parseSpeedCommand("default speed mode"), {
    kind: "speedMode",
    value: "default",
  });

  let cfg = {};
  cfg = setOption(cfg, "guideMode", true);
  cfg = setOption(cfg, "speedMode", "fastest");
  cfg = setOption(cfg, "cursorSpeed", "fast");
  cfg = setOption(cfg, "overlayColor", "gold");
  assert.deepEqual(cfg, {
    guideMode: true,
    speedMode: "fastest",
    cursorSpeed: "fast",
    overlayColor: "gold",
  });
  assert.throws(() => setOption(cfg, "speedMode", "turbo"));
  assert.throws(() => setOption(cfg, "cursorSpeed", "warp"));
  assert.throws(() => setOption(cfg, "overlayColor", "magenta"));
});
