// Shared Skydive-parity helpers for FreeSky:
// - Overlay color presets & voice/text command parsing
// - Guide Mode ("teach me" / annotate-only) input blocking & command parsing
// - Speed toggle (default / fastest) & cursor speed presets (slow / normal / fast / instant)

const OVERLAY_COLORS = Object.freeze({
  gold: Object.freeze({
    name: "gold",
    accent: "#f5b82e",
    stroke: "#2b1d00",
    text: "#141007",
    cardBg: "rgba(24, 20, 12, 0.92)",
    cardText: "#fff7dc",
    glow: "rgba(245, 184, 46, 0.45)",
  }),
  cyan: Object.freeze({
    name: "cyan",
    accent: "#22d3ee",
    stroke: "#062c33",
    text: "#04161a",
    cardBg: "rgba(10, 22, 28, 0.92)",
    cardText: "#e0fbff",
    glow: "rgba(34, 211, 238, 0.45)",
  }),
  emerald: Object.freeze({
    name: "emerald",
    accent: "#34d399",
    stroke: "#063322",
    text: "#041a12",
    cardBg: "rgba(10, 26, 20, 0.92)",
    cardText: "#e2fff3",
    glow: "rgba(52, 211, 153, 0.45)",
  }),
  crimson: Object.freeze({
    name: "crimson",
    accent: "#f43f5e",
    stroke: "#360710",
    text: "#ffffff",
    cardBg: "rgba(30, 12, 16, 0.92)",
    cardText: "#ffe4e8",
    glow: "rgba(244, 63, 94, 0.45)",
  }),
  white: Object.freeze({
    name: "white",
    accent: "#f8fafc",
    stroke: "#0f172a",
    text: "#0f172a",
    cardBg: "rgba(15, 23, 42, 0.92)",
    cardText: "#f8fafc",
    glow: "rgba(248, 250, 252, 0.35)",
  }),
});

const COLOR_NAMES = Object.freeze(Object.keys(OVERLAY_COLORS));
const DEFAULT_OVERLAY_COLOR = "cyan";

function overlayColor(value) {
  if (typeof value === "string") {
    const key = value.trim().toLowerCase();
    if (Object.hasOwn(OVERLAY_COLORS, key)) return key;
  }
  return DEFAULT_OVERLAY_COLOR;
}

function overlayTheme(value) {
  return OVERLAY_COLORS[overlayColor(value)];
}

// Actions that draw annotations or change local FreeSky display settings
// never send real mouse or keyboard input to other apps.
const GUIDE_ALLOWED_ACTIONS = new Set([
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
  "copy_region",
  "zoom",
  "guide_mode",
  "overlay_color",
  "cursor_speed",
  "speed_mode",
]);

function isGuideActionAllowed(action) {
  return typeof action === "string" && GUIDE_ALLOWED_ACTIONS.has(action);
}

const GUIDE_BLOCKED_MESSAGE =
  "Guide Mode is active — real mouse and keyboard actions are blocked. Only overlay highlights and callouts are shown.";

const SPEED_MODES = Object.freeze(["default", "fastest"]);
const DEFAULT_SPEED_MODE = "default";

function speedMode(value) {
  if (typeof value === "string") {
    const key = value.trim().toLowerCase();
    if (SPEED_MODES.includes(key)) return key;
  }
  return DEFAULT_SPEED_MODE;
}

const SPEED_TIMINGS = Object.freeze({
  default: Object.freeze({ afterActionMs: 120, screenshotQuality: 0.78 }),
  fastest: Object.freeze({ afterActionMs: 35, screenshotQuality: 0.68 }),
});

function speedTiming(value) {
  return SPEED_TIMINGS[speedMode(value)];
}

const CURSOR_SPEEDS = Object.freeze(["slow", "normal", "fast", "instant"]);
const DEFAULT_CURSOR_SPEED = "normal";

function cursorSpeed(value) {
  if (typeof value === "string") {
    const key = value.trim().toLowerCase();
    if (CURSOR_SPEEDS.includes(key)) return key;
  }
  return DEFAULT_CURSOR_SPEED;
}

const CURSOR_TIMINGS = Object.freeze({
  slow: Object.freeze({ restMs: 120, settleMs: 100, pointerTransitionMs: 420 }),
  normal: Object.freeze({ restMs: 15, settleMs: 30, pointerTransitionMs: 180 }),
  fast: Object.freeze({ restMs: 8, settleMs: 15, pointerTransitionMs: 80 }),
  instant: Object.freeze({ restMs: 0, settleMs: 0, pointerTransitionMs: 0 }),
});

function cursorTiming(value) {
  return CURSOR_TIMINGS[cursorSpeed(value)];
}

function normalize(input) {
  return String(input || "")
    .trim()
    .toLowerCase()
    .replace(/[.!?。]+$/u, "")
    .replace(/\s+/g, " ");
}

function parseColorCommand(input) {
  const text = normalize(input);
  if (!text) return null;
  const match =
    /^(?:change |set |switch |make )?(?:the )?(?:overlay(?: text| highlight| border| arrow| label)?|highlight|annotation)(?: color| colour)? (?:to )?(gold|cyan|emerald|crimson|white)$/.exec(
      text,
    ) ||
    /^(?:use )?(gold|cyan|emerald|crimson|white) (?:overlay|highlights?|annotations?|theme)$/.exec(
      text,
    );
  if (!match) return null;
  return { color: match[1] };
}

function parseGuideCommand(input) {
  const text = normalize(input);
  if (!text) return null;
  if (
    /^(?:turn on |enable |start )?guide mode(?: on)?$/.test(text) ||
    text === "guide on"
  )
    return { enabled: true, continue: false };
  if (
    /^(?:turn off |disable |stop |exit |leave )?guide mode(?: off)?$/.test(
      text,
    ) &&
    text !== "guide mode"
  )
    return { enabled: false, continue: false };
  if (text === "guide off") return { enabled: false, continue: false };
  if (/^(?:teach me|show me where|show me how|guide me)\b/.test(text))
    return { enabled: true, continue: true, text: String(input).trim() };
  return null;
}

function parseSpeedCommand(input) {
  const text = normalize(input);
  if (!text) return null;
  const cursorMatch =
    /^(?:set |change |switch )?(?:the )?(?:cursor|pointer) speed (?:to )?(slow|normal|fast|instant)$/.exec(
      text,
    );
  if (cursorMatch) return { kind: "cursorSpeed", value: cursorMatch[1] };
  if (
    /^(?:switch to |enable |set |use )?(fastest)(?: speed)?(?: mode)?$/.test(
      text,
    ) ||
    text === "speed mode fastest"
  )
    return { kind: "speedMode", value: "fastest" };
  if (
    /^(?:switch to |enable |set |use )?(default)(?: speed)?(?: mode)?$/.test(
      text,
    ) ||
    text === "speed mode default"
  )
    return { kind: "speedMode", value: "default" };
  return null;
}

// Unified streaming voice+text mid-task steering classifier.
// Keeps the active voice session alive when redirecting or pausing in-flight work.
function classifySteeringInput(input) {
  const text = normalize(input);
  if (!text) return null;
  if (/^(?:stop|cancel|abort|never ?mind)$/.test(text))
    return { kind: "stop", preserveVoice: true, text: String(input).trim() };
  if (/^(?:wait|hold on|pause|hang on)$/.test(text))
    return { kind: "wait", preserveVoice: true, text: String(input).trim() };
  return { kind: "redirect", preserveVoice: true, text: String(input).trim() };
}

module.exports = {
  OVERLAY_COLORS,
  COLOR_NAMES,
  DEFAULT_OVERLAY_COLOR,
  overlayColor,
  overlayTheme,
  GUIDE_ALLOWED_ACTIONS,
  GUIDE_BLOCKED_MESSAGE,
  isGuideActionAllowed,
  SPEED_MODES,
  DEFAULT_SPEED_MODE,
  speedMode,
  SPEED_TIMINGS,
  speedTiming,
  CURSOR_SPEEDS,
  DEFAULT_CURSOR_SPEED,
  cursorSpeed,
  CURSOR_TIMINGS,
  cursorTiming,
  parseColorCommand,
  parseGuideCommand,
  parseSpeedCommand,
  classifySteeringInput,
};
