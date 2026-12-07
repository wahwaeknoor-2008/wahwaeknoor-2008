import { projects } from "./projects.js";

const get = (id) => document.getElementById(id);
const root = document.documentElement,
  canvas = get("device"),
  poster = get("poster");
const links = [...document.querySelectorAll("#channels a")];
const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
const stored = () => {
  try {
    return localStorage.getItem("receiver-motion");
  } catch {
    return null;
  }
};
const initialYaw = -0.49,
  initialPitch = 0.23;
let motion = stored() ? stored() === "on" : !preference.matches;
let index = 0,
  receiver,
  frame = 0,
  showing = true,
  last = 0,
  clock = 0;
let yaw = initialYaw,
  pitch = initialPitch,
  selector = 0,
  dialTarget = 0,
  drag;
function render(time) {
  frame = 0;
  if (!receiver || document.hidden || !showing) return;
  if (last && time - last < 1000 / 30 && motion) {
    requestDraw();
    return;
  }
  const dt = last ? Math.min((time - last) / 1000, 0.12) : 0;
  last = time;
  if (motion) clock += dt;
  selector = motion
    ? dialTarget + (selector - dialTarget) * Math.exp(-dt * 11)
    : dialTarget;
  receiver.draw(
    projects[index],
    index,
    clock,
    yaw + (motion ? 0.065 * Math.sin(clock * 0.66) : 0),
    pitch + (motion ? 0.027 * Math.sin(clock * 0.85) : 0),
    selector,
  );
  if (motion) requestDraw();
}
function requestDraw() {
  if (!frame && receiver && showing && !document.hidden)
    frame = requestAnimationFrame(render);
}
function updateMotion() {
  root.dataset.motion = motion ? "on" : "off";
  get("motion").textContent = motion ? "Motion on" : "Motion off";
  get("motion").setAttribute("aria-pressed", String(motion));
  last = 0;
  requestDraw();
}
function fromLocation() {
  const n = projects.findIndex((p) => "#" + p.id === location.hash);
  return n < 0 ? (location.hash === "#activity" ? index : 0) : n;
}
function choose(n, changeLocation = true) {
  const previous = index;
  index = (n + projects.length) % projects.length;
  const p = projects[index];
  let delta = index - previous;
  if (delta > 3) delta -= 6;
  if (delta < -3) delta += 6;
  dialTarget += delta;
  if (changeLocation && location.hash !== "#" + p.id)
    history.pushState(null, "", "#" + p.id);
  links.forEach((link, i) => {
    if (i === index) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
  root.style.setProperty("--accent", p.color);
  root.style.setProperty("--stage", index ? p.ink : "#183c35");
  get("channel-num").textContent = String(index + 1).padStart(2, "0") + " / 06";
  get("project-type").textContent = p.type;
  get("project-name").textContent = p.name;
  get("description").textContent = p.description;
  get("tools").textContent = p.tools;
  get("live").href = p.live || p.source;
  get("live").firstChild.textContent = p.action + " ";
  get("source").href = p.source;
  get("source").hidden = !p.live;
  poster.src = "images/" + p.id + ".webp";
  poster.alt = "Project receiver displaying " + p.name;
  if (index !== previous) {
    get("announce").textContent = "Selected " + p.name + ", " + p.type + ".";
    const panel = get("project");
    panel.classList.remove("tuning");
    void panel.offsetWidth;
    panel.classList.add("tuning");
  }
  requestDraw();
}
links.forEach((link, i) => {
  link.href = "#" + projects[i].id;
  link.dataset.no = String(i + 1).padStart(2, "0");
  link.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    choose(i);
  });
  link.addEventListener("keydown", (e) => {
    const movement = {
      ArrowLeft: -1,
      ArrowUp: -1,
      ArrowRight: 1,
      ArrowDown: 1,
    }[e.key];
    if (!movement) return;
    e.preventDefault();
    choose(i + movement);
    links[index].focus();
  });
});
window.addEventListener("popstate", () => choose(fromLocation(), false));
window.addEventListener("hashchange", () => choose(fromLocation(), false));
get("motion").hidden = false;
get("motion").addEventListener("click", () => {
  motion = !motion;
  try {
    localStorage.setItem("receiver-motion", motion ? "on" : "off");
  } catch {}
  updateMotion();
});
preference.addEventListener("change", () => {
  if (stored() === null) {
    motion = !preference.matches;
    updateMotion();
  }
});
get("reset").addEventListener("click", () => {
  yaw = initialYaw;
  pitch = initialPitch;
  requestDraw();
});
canvas.addEventListener("keydown", (e) => {
  if (
    !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", " "].includes(
      e.key,
    )
  )
    return;
  e.preventDefault();
  if (e.key === "ArrowLeft") yaw -= 0.16;
  if (e.key === "ArrowRight") yaw += 0.16;
  if (e.key === "ArrowUp") pitch = Math.min(0.9, pitch + 0.12);
  if (e.key === "ArrowDown") pitch = Math.max(-0.65, pitch - 0.12);
  if (e.key === " " || e.key === "Enter") choose(index + 1);
  requestDraw();
});
canvas.addEventListener("pointerdown", (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    yaw,
    pitch,
    distance: 0,
  };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  drag.distance = Math.max(drag.distance, Math.hypot(dx, dy));
  if (drag.distance > 5) {
    yaw = drag.yaw + dx * 0.011;
    pitch = Math.max(-0.65, Math.min(0.9, drag.pitch + dy * 0.008));
    requestDraw();
  }
});
canvas.addEventListener("pointerup", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.distance < 6 && receiver.hitsDial(e.clientX, e.clientY))
    choose(index + 1);
  drag = null;
});
canvas.addEventListener("lostpointercapture", () => {
  drag = null;
});
const fallback = () => {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  receiver = null;
  canvas.hidden = true;
  poster.hidden = false;
  get("reset").hidden = true;
  get("operate").textContent = "Choose a project below to change the screen.";
};
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  fallback();
});
choose(fromLocation(), false);
updateMotion();
try {
  const { makeReceiver } = await import("./receiver.js");
  receiver = makeReceiver(canvas);
  canvas.hidden = false;
  poster.hidden = true;
  get("reset").hidden = false;
  get("operate").textContent = matchMedia("(pointer: coarse)").matches
    ? "Drag to rotate · Tap the orange dial to tune"
    : "Drag or use arrow keys to rotate · Click dial or press Enter to tune";
  new ResizeObserver(requestDraw).observe(canvas);
  new IntersectionObserver(([entry]) => {
    showing = entry.isIntersecting;
    last = 0;
    requestDraw();
  }).observe(canvas);
  document.addEventListener("visibilitychange", () => {
    last = 0;
    requestDraw();
  });
  requestDraw();
} catch {
  fallback();
}
