// Windows precision, instant takeover, and safety guards for FreeSky.
// Pure CommonJS helpers reused by main, capture, approval, and app-launch paths.

const PASSWORD_BLOCKED_MESSAGE =
  "Screenshot blocked: password field is focused";

function isPasswordFocus(info) {
  if (!info || typeof info !== "object") return false;
  if (info.isPassword === true || info.password === true) return true;
  if (
    typeof info.fieldType === "string" &&
    info.fieldType.toLowerCase() === "password"
  )
    return true;
  if (
    info.control &&
    typeof info.control === "object" &&
    (info.control.isPassword === true || info.control.password === true)
  )
    return true;
  return false;
}

async function assertNotPasswordField(readFocus) {
  if (typeof readFocus !== "function") return;
  let focus;
  try {
    focus = await readFocus();
  } catch {
    return;
  }
  if (isPasswordFocus(focus)) throw Error(PASSWORD_BLOCKED_MESSAGE);
}

// High-risk irreversible actions require a physical click or keypress.
// Voice may cancel or deny them, never approve them.
const CLICK_KEY_ONLY_KINDS = new Set(["pay", "delete"]);

function isClickKeyOnlyKind(kind) {
  return typeof kind === "string" && CLICK_KEY_ONLY_KINDS.has(kind);
}

// Instant takeover controller with clean idle re-arm.
// A takeover latches while the active task is running, then clears cleanly
// when the user starts a brand-new task while idle.
class TakeoverController {
  constructor({ threshold = 24 } = {}) {
    this.threshold = threshold;
    this.latched = false;
    this.reason = null;
    this.origin = null;
  }
  begin(point = null) {
    this.latched = false;
    this.reason = null;
    this.origin = point && Number.isFinite(point.x) && Number.isFinite(point.y)
      ? { x: point.x, y: point.y }
      : null;
  }
  trigger(reason = "takeover") {
    this.latched = true;
    this.reason = reason;
    return this.reason;
  }
  rearm() {
    this.latched = false;
    this.reason = null;
    this.origin = null;
  }
  checkMouseMove(current, enabled = false) {
    if (!enabled) return false;
    if (
      !current ||
      !Number.isFinite(current.x) ||
      !Number.isFinite(current.y)
    )
      return false;
    if (!this.origin) {
      this.origin = { x: current.x, y: current.y };
      return false;
    }
    const dist = Math.hypot(current.x - this.origin.x, current.y - this.origin.y);
    if (dist > this.threshold) {
      this.trigger("mouse-move");
      return true;
    }
    return false;
  }
}

// Strict HTTP/HTTPS URL check for reusing an existing Chrome window.
function parseChromeUrl(raw) {
  if (typeof raw !== "string" || !raw.trim() || raw.length > 4096) return null;
  if (/[\s\\\p{Cc}\p{Cf}]/u.test(raw)) return null;
  try {
    const url = new URL(raw.trim());
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (!url.hostname || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

// Never pass --new-window when reusing an existing Chrome instance.
function buildChromeReuseArgs(rawUrl) {
  const url = parseChromeUrl(rawUrl);
  if (!url) throw Error("Only valid http:// or https:// URLs can be opened.");
  return [url];
}

// Single-tab-close isolation.
// Prevents a single-tab close request from escalating into closing the app,
// the entire window, or an unrelated tab.
const ESCALATED_CLOSE_KEYS = new Set([
  "alt+f4",
  "ctrl+shift+w",
  "primary+shift+w",
  "ctrl+q",
  "primary+q",
  "meta+q",
]);

function parseSingleTabCloseIntent(input) {
  const text = String(input || "")
    .trim()
    .toLowerCase()
    .replace(/[.!?。]+$/u, "")
    .replace(/\s+/g, " ");
  if (!text) return null;
  const named =
    /^close (?:the |my )?(.+?) tab$/.exec(text);
  if (named) return { target: named[1].trim() };
  if (/^close (?:this |the |current |active )?tab$/.test(text))
    return { target: null };
  return null;
}

function isTabCloseEscalation(step) {
  if (!step || typeof step !== "object") return false;
  if (["close_app", "close_window", "quit_app"].includes(step.action))
    return true;
  if (step.action === "press" && typeof step.text === "string") {
    const key = step.text.toLowerCase().replace(/\s+/g, "");
    if (ESCALATED_CLOSE_KEYS.has(key)) return true;
  }
  return false;
}

function assertSingleTabCloseSafe({ intent, step, activeTitle = "" } = {}) {
  if (!intent) return;
  if (isTabCloseEscalation(step))
    throw Error(
      "Blocked: a single-tab close request cannot close the window or app.",
    );
  const key =
    step?.action === "press" && typeof step.text === "string"
      ? step.text.toLowerCase().replace(/\s+/g, "")
      : "";
  if (
    intent.target &&
    (key === "ctrl+w" || key === "primary+w")
  ) {
    const title = String(activeTitle || "").toLowerCase();
    if (!title || !title.includes(intent.target.toLowerCase()))
      throw Error(
        `Blocked: active tab does not match “${intent.target}”.`,
      );
  }
}

module.exports = {
  PASSWORD_BLOCKED_MESSAGE,
  isPasswordFocus,
  assertNotPasswordField,
  CLICK_KEY_ONLY_KINDS,
  isClickKeyOnlyKind,
  TakeoverController,
  parseChromeUrl,
  buildChromeReuseArgs,
  ESCALATED_CLOSE_KEYS,
  parseSingleTabCloseIntent,
  isTabCloseEscalation,
  assertSingleTabCloseSafe,
};
