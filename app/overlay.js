// Corner shapes follow the system, as in Opensky's other windows.
if (!/Mac/.test(navigator.platform))
  document.documentElement.classList.add("win");
if (navigator.platform.startsWith("Win"))
  document.documentElement.classList.add("windows");
// The full-screen window can be a fraction of a DIP wider than the monitor.
// Position its marks from the native pixel offset when supplied.
function overlayPoint({ x, y }, pixel) {
  if (pixel)
    return { x: pixel.x / devicePixelRatio, y: pixel.y / devicePixelRatio };
  return { x: (x * innerWidth) / 1000, y: (y * innerHeight) / 1000 };
}
const place = (el, left, top, width, height) =>
  Object.assign(el.style, {
    left: left + "px",
    top: top + "px",
    width: width + "px",
    height: height + "px",
  });
function add(action) {
  const el = document.createElement("div");
  el.className = "mark " + action;
  document.body.append(el);
  return el;
}
// A box stands a little outside its target, but never off the screen.
function drawBox(el, x, y, w, h) {
  const edge = 4;
  const left = Math.max(edge, x - 10);
  const top = Math.max(edge, y - 10);
  const right = Math.min(innerWidth - edge, x + w + 10);
  const bottom = Math.min(innerHeight - edge, y + h + 10);
  place(el, left, top, Math.max(0, right - left), Math.max(0, bottom - top));
}
function drawLine(el, x, y, w, h) {
  place(el, x, y, w, h);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "100%");
  svg.innerHTML = '<line x2="100%" y2="100%"/>';
  el.append(svg);
}
function drawCircle(el, x, y, w, h) {
  const edge = 4;
  const left = Math.max(edge, x - 8);
  const top = Math.max(edge, y - 8);
  const right = Math.min(innerWidth - edge, x + w + 8);
  const bottom = Math.min(innerHeight - edge, y + h + 8);
  place(el, left, top, Math.max(12, right - left), Math.max(12, bottom - top));
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.innerHTML =
    '<ellipse class="halo" cx="50" cy="50" rx="46" ry="46"/><ellipse class="ring" cx="50" cy="50" rx="46" ry="46"/>';
  el.append(svg);
}
let arrowSeq = 0;
function drawArrow(el, x, y, w, h) {
  const x2 = x + w;
  const y2 = y + h;
  const pad = 16;
  const left = Math.min(x, x2) - pad;
  const top = Math.min(y, y2) - pad;
  const width = Math.max(2 * pad, Math.abs(w) + 2 * pad);
  const height = Math.max(2 * pad, Math.abs(h) + 2 * pad);
  place(el, left, top, width, height);
  const id = "fs-arrow-" + ++arrowSeq;
  const sx = x - left;
  const sy = y - top;
  const ex = x2 - left;
  const ey = y2 - top;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  svg.innerHTML =
    `<defs><marker id="${id}" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="strokeWidth">` +
    `<path d="M0,1 L10,6 L0,11 Z" class="head"/></marker></defs>` +
    `<line class="shaft-halo" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}"/>` +
    `<line class="shaft" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" marker-end="url(#${id})"/>`;
  el.append(svg);
}
function drawCallout(el, step, x, y) {
  const card = document.createElement("div");
  card.className = "callout-card";
  if (step.title) {
    const title = document.createElement("strong");
    title.dir = "auto";
    title.textContent = step.title;
    card.append(title);
  }
  if (step.text) {
    const body = document.createElement("p");
    body.dir = "auto";
    body.textContent = step.text;
    card.append(body);
  }
  el.append(card);
  const w = card.offsetWidth || 220;
  const h = card.offsetHeight || 64;
  const left = Math.max(8, Math.min(x + 14, innerWidth - w - 8));
  const top = Math.max(8, Math.min(y + 14, innerHeight - h - 8));
  place(el, left, top, w, h);
}
function applyTheme(theme) {
  if (!theme || typeof theme !== "object") return;
  const root = document.documentElement.style;
  if (theme.accent) root.setProperty("--overlay-accent", theme.accent);
  if (theme.stroke) root.setProperty("--overlay-stroke", theme.stroke);
  if (theme.text) root.setProperty("--overlay-text", theme.text);
  if (theme.cardBg) root.setProperty("--overlay-card-bg", theme.cardBg);
  if (theme.cardText) root.setProperty("--overlay-card-text", theme.cardText);
  if (theme.glow) root.setProperty("--overlay-glow", theme.glow);
}
// Opensky's own pointer, the peak of its logo. The tip is the exact place. It
// glides there from where it last was, and dips as it presses.
let peak;
function movePointer(step, pixel) {
  const { x, y } = overlayPoint(step, pixel);
  const at = `translate(${x}px, ${y}px)`;
  if (!peak?.isConnected) {
    peak = document.createElement("div");
    peak.innerHTML =
      '<svg viewBox="12 20 102 80"><path d="M18 87 65 29q4-5 7 1l37 57-38-24z"/></svg>';
    peak.className = "pointer";
    document.body.append(peak);
    // The first time, it comes up from a little below.
    peak.style.transform = at + " translate(40px, 60px)";
    void peak.offsetWidth;
  }
  peak.className = step.slow ? "pointer slow" : "pointer";
  if (typeof step.transitionMs === "number")
    peak.style.transitionDuration = step.transitionMs + "ms";
  else peak.style.transitionDuration = "";
  peak.style.transform = at;
}
function tapPointer() {
  if (!peak) return;
  peak.classList.remove("tap");
  void peak.offsetWidth;
  peak.classList.add("tap");
}
sky.on("clear", () => document.body.replaceChildren());
sky.on("theme", (theme) => applyTheme(theme));
sky.on("mark", (s, pixel) => {
  if (s.action === "pointer") return movePointer(s, pixel);
  if (s.action === "tap") return tapPointer();
  if (s.action === "numbers") {
    document.body.replaceChildren();
    for (const { x, y, number } of s.points) {
      const badge = add("number");
      badge.style.left = x + "px";
      badge.style.top = y + "px";
      badge.textContent = String(number);
    }
    return;
  }
  const el = add(s.action);
  const { x, y } = overlayPoint(s, pixel);
  if (s.action === "label") {
    place(el, x, y, 0, 0);
    return placeLabel(el, s, x, y);
  }
  if (s.action === "callout") return drawCallout(el, s, x, y);
  const w = ((s.w || 0) * innerWidth) / 1000;
  const h = ((s.h || 0) * innerHeight) / 1000;
  if (s.action === "line") drawLine(el, x, y, w, h);
  else if (s.action === "circle") drawCircle(el, x, y, w, h);
  else if (s.action === "arrow") drawArrow(el, x, y, w, h);
  else drawBox(el, x, y, w, h);
  if (s.text) placeCaption(el, s.text);
});
