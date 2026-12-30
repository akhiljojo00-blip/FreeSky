// Both Electron's video frame and the Linux compositor supply native pixels.
// Keep the two edges inside the requested rectangle and return what we drew.
function detailRect(width, height, { x, y, w, h }) {
  const left = Math.ceil((width * x) / 1000);
  const top = Math.ceil((height * y) / 1000);
  const wide = Math.floor((width * (x + w)) / 1000) - left;
  const tall = Math.floor((height * (y + h)) / 1000) - top;
  if (!(
    wide > 0 &&
    tall > 0 &&
    left >= 0 &&
    top >= 0 &&
    left + wide <= width &&
    top + tall <= height
  ))
    throw Error("Invalid region");
  return {
    rect: { x: left, y: top, width: wide, height: tall },
    region: {
      x: (left * 1000) / width,
      y: (top * 1000) / height,
      w: (wide * 1000) / width,
      h: (tall * 1000) / height,
    },
  };
}

function drawScreen(canvas, source, rect, detail = false) {
  const { x, y, width, height } = rect;
  const scale = Math.min(1, 1440 / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  canvas.getContext("2d").drawImage(source, x, y, width, height, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", detail ? 0.92 : 0.78);
}

// Freeze just this frame while encoding both images. Only the close-up goes
// to the model. The overview stays local for focus and later click checks.
function detailSample(canvas, video, box) {
  const sample = new VideoFrame(video, { timestamp: 0 });
  try {
    const { displayWidth: width, displayHeight: height } = sample;
    const { rect, region } = detailRect(width, height, box);
    return {
      frame: drawScreen(canvas, sample, { x: 0, y: 0, width, height }),
      image: drawScreen(document.createElement("canvas"), sample, rect, true),
      region,
    };
  } finally {
    sample.close();
  }
}
// Compute a compact, VRAM-safe stride-sampled signature from a frame data URL
// or Buffer. Runs in O(bins) with zero canvas/GPU allocation so idle capture
// stays cheap on 4 GB VRAM laptops (e.g. RTX 2050).
function sampleSignature(frame, bins = 64) {
  if (!frame) return null;
  const len = frame.length;
  if (!len) return null;
  const count = Math.max(8, Math.min(bins, len));
  const sig = new Uint8Array(count);
  if (typeof frame === "string") {
    const start = Math.max(0, frame.indexOf(",") + 1);
    const span = Math.max(1, len - start);
    for (let i = 0; i < count; i++) {
      const idx = start + Math.floor((i * span) / count);
      sig[i] = frame.charCodeAt(idx) & 0xff;
    }
    return sig;
  }
  for (let i = 0; i < count; i++) {
    sig[i] = frame[Math.floor((i * len) / count)] & 0xff;
  }
  return sig;
}

// Fraction (0..1) of sampled bins that changed beyond tolerance.
function frameDeltaRatio(prevSig, nextSig, tolerance = 3) {
  if (!prevSig || !nextSig || prevSig.length !== nextSig.length) return 1;
  let changed = 0;
  for (let i = 0; i < prevSig.length; i++) {
    if (Math.abs(nextSig[i] - prevSig[i]) > tolerance) changed++;
  }
  return changed / prevSig.length;
}

function hasMeaningfulChange(
  prevSig,
  nextSig,
  { minChangedRatio = 0.05, tolerance = 3 } = {},
) {
  return frameDeltaRatio(prevSig, nextSig, tolerance) >= minChangedRatio;
}

const CADENCE_PROFILES = Object.freeze({
  default: Object.freeze({
    minMs: 350,
    baseMs: 1000,
    maxMs: 3000,
    quality: 0.78,
  }),
  fastest: Object.freeze({
    minMs: 180,
    baseMs: 550,
    maxMs: 1800,
    quality: 0.68,
  }),
});

class AdaptiveCadence {
  constructor(mode = "default") {
    this.setMode(mode);
    this.currentMs = this.profile.baseMs;
  }
  setMode(mode = "default") {
    this.mode = mode === "fastest" ? "fastest" : "default";
    this.profile = CADENCE_PROFILES[this.mode];
    if (this.currentMs !== undefined)
      this.currentMs = Math.max(
        this.profile.minMs,
        Math.min(this.profile.maxMs, this.currentMs),
      );
  }
  boost() {
    this.currentMs = this.profile.minMs;
    return this.currentMs;
  }
  nextDelay(changed) {
    if (changed) this.currentMs = this.profile.minMs;
    else
      this.currentMs = Math.min(
        this.profile.maxMs,
        Math.round(this.currentMs * 1.5),
      );
    return this.currentMs;
  }
}

if (typeof module !== "undefined")
  module.exports = {
    detailRect,
    drawScreen,
    detailSample,
    sampleSignature,
    frameDeltaRatio,
    hasMeaningfulChange,
    CADENCE_PROFILES,
    AdaptiveCadence,
  };
