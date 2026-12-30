const test = require("node:test");
const assert = require("node:assert/strict");
const {
  PASSWORD_BLOCKED_MESSAGE,
  isPasswordFocus,
  assertNotPasswordField,
  isClickKeyOnlyKind,
  TakeoverController,
  parseChromeUrl,
  buildChromeReuseArgs,
  parseSingleTabCloseIntent,
  isTabCloseEscalation,
  assertSingleTabCloseSafe,
} = require("../app/windows-safety");
const { spokenAnswer } = require("../app/controls/answer");
const { question } = require("../app/controls/question");
const { openUrlInExistingChrome } = require("../app/windows-apps");
const { EventEmitter } = require("node:events");

test("password-field screenshot blocking detects OS/UIA password focus and blocks capture", async () => {
  assert.equal(isPasswordFocus({ isPassword: true }), true);
  assert.equal(isPasswordFocus({ password: true }), true);
  assert.equal(isPasswordFocus({ fieldType: "password" }), true);
  assert.equal(isPasswordFocus({ control: { isPassword: true } }), true);
  assert.equal(isPasswordFocus({ isPassword: false, name: "Search" }), false);
  assert.equal(isPasswordFocus(null), false);

  await assert.rejects(
    () => assertNotPasswordField(async () => ({ isPassword: true })),
    new RegExp(PASSWORD_BLOCKED_MESSAGE),
  );
  await assert.doesNotReject(() =>
    assertNotPasswordField(async () => ({ isPassword: false })),
  );
  await assert.doesNotReject(() =>
    assertNotPasswordField(async () => {
      throw Error("reader unavailable");
    }),
  );
});

test("click/key-only approval blocks spoken Allow for pay and delete while still allowing cancel", () => {
  assert.equal(isClickKeyOnlyKind("pay"), true);
  assert.equal(isClickKeyOnlyKind("delete"), true);
  assert.equal(isClickKeyOnlyKind("send"), false);
  assert.equal(isClickKeyOnlyKind("move"), false);

  const tr = (text, values = {}) =>
    text.replace(/\{(\w+)\}/g, (_, k) => values[k]);
  const payPrompt = question(
    {
      step: { action: "click", x: 100, y: 100 },
      item: { name: "Pay now" },
      kind: "pay",
      strict: true,
    },
    tr,
    { number: 47 },
  );
  assert.equal(payPrompt.spoken.clickKeyOnly, true);
  assert.match(payPrompt.how, /Voice can only cancel/);
  assert.equal(spokenAnswer("Allow 47", payPrompt.spoken), null);
  assert.equal(spokenAnswer("Allow", payPrompt.spoken), null);
  assert.equal(spokenAnswer("Don’t pay", payPrompt.spoken), false);
  assert.equal(spokenAnswer("cancel", payPrompt.spoken), false);

  const deletePrompt = question(
    {
      step: { action: "click", x: 100, y: 100 },
      item: { name: "Delete file" },
      kind: "delete",
      strict: true,
    },
    tr,
    { number: 52 },
  );
  assert.equal(deletePrompt.spoken.clickKeyOnly, true);
  assert.equal(spokenAnswer("Allow 52", deletePrompt.spoken), null);
  assert.equal(spokenAnswer("Keep it", deletePrompt.spoken), false);
});

test("TakeoverController triggers on mouse move beyond threshold and re-arms cleanly when idle", () => {
  const takeover = new TakeoverController({ threshold: 20 });
  takeover.begin({ x: 100, y: 100 });
  assert.equal(takeover.checkMouseMove({ x: 110, y: 100 }, true), false);
  assert.equal(takeover.latched, false);
  // Disabled mode never triggers on non-drag mouse move.
  assert.equal(takeover.checkMouseMove({ x: 500, y: 500 }, false), false);
  assert.equal(takeover.latched, false);
  // Enabled mode latches when distance exceeds threshold.
  assert.equal(takeover.checkMouseMove({ x: 130, y: 100 }, true), true);
  assert.equal(takeover.latched, true);
  assert.equal(takeover.reason, "mouse-move");
  // Clean idle re-arm clears the latch for the next task.
  takeover.rearm();
  assert.equal(takeover.latched, false);
  assert.equal(takeover.reason, null);
  assert.equal(takeover.origin, null);
});

test("existing-Chrome reuse validates URLs, never uses --new-window, and never falls back to Edge", async () => {
  assert.equal(
    parseChromeUrl("https://example.com/path"),
    "https://example.com/path",
  );
  assert.equal(parseChromeUrl("javascript:alert(1)"), null);
  assert.equal(parseChromeUrl("https://user:pass@example.com"), null);
  assert.deepEqual(buildChromeReuseArgs("https://example.com"), [
    "https://example.com/",
  ]);
  assert.throws(() => buildChromeReuseArgs("file:///C:/Windows/System32"));

  // Switches to existing matching tab without spawning anything.
  let spawned = false;
  const switched = await openUrlInExistingChrome("https://example.com/docs", {
    isRunning: async () => true,
    focusTab: async (url) => url.includes("example.com"),
    run: () => {
      spawned = true;
    },
  });
  assert.equal(switched.mode, "switched-tab");
  assert.equal(spawned, false);

  // When running with no matching tab, opens URL directly in Chrome without --new-window.
  const calls = [];
  const reused = await openUrlInExistingChrome("https://example.org", {
    env: { ProgramFiles: "C:\\Program Files" },
    exists: (p) => p.endsWith("chrome.exe"),
    isRunning: async () => true,
    focusTab: async () => false,
    run: (file, args, opts) => {
      calls.push({ file, args, opts });
      const child = new EventEmitter();
      child.unref = () => {};
      process.nextTick(() => child.emit("spawn"));
      return child;
    },
  });
  assert.equal(reused.mode, "reused-window");
  assert.equal(calls.length, 1);
  assert.match(calls[0].file, /chrome\.exe$/i);
  assert.deepEqual(calls[0].args, ["https://example.org/"]);
  assert.equal(calls[0].args.includes("--new-window"), false);
  assert.equal(calls[0].opts.shell, false);
});

test("single-tab-close isolation blocks window/app escalation and checks active tab title", () => {
  assert.deepEqual(parseSingleTabCloseIntent("close tab"), { target: null });
  assert.deepEqual(parseSingleTabCloseIntent("close the YouTube tab"), {
    target: "youtube",
  });
  assert.equal(parseSingleTabCloseIntent("open youtube"), null);

  assert.equal(isTabCloseEscalation({ action: "close_app" }), true);
  assert.equal(isTabCloseEscalation({ action: "close_window" }), true);
  assert.equal(isTabCloseEscalation({ action: "press", text: "alt+f4" }), true);
  assert.equal(
    isTabCloseEscalation({ action: "press", text: "ctrl+shift+w" }),
    true,
  );
  assert.equal(isTabCloseEscalation({ action: "press", text: "ctrl+q" }), true);
  assert.equal(
    isTabCloseEscalation({ action: "press", text: "ctrl+w" }),
    false,
  );

  const intent = parseSingleTabCloseIntent("close the YouTube tab");
  assert.throws(() =>
    assertSingleTabCloseSafe({
      intent,
      step: { action: "press", text: "alt+f4" },
      activeTitle: "YouTube",
    }),
  );
  assert.throws(() =>
    assertSingleTabCloseSafe({
      intent,
      step: { action: "press", text: "ctrl+w" },
      activeTitle: "Inbox - Gmail",
    }),
  );
  assert.doesNotThrow(() =>
    assertSingleTabCloseSafe({
      intent,
      step: { action: "press", text: "ctrl+w" },
      activeTitle: "Music - YouTube",
    }),
  );
});
