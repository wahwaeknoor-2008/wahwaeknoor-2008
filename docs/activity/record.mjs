import { connectToHome } from "./embed.mjs";
import { dates, dateLabel, countLabel, summary, owner } from "./data.mjs";
import { buildScene, draw, hitTest, width, height } from "./scene.mjs";

const by = (id) => document.getElementById(id),
  canvas = by("record"),
  context = canvas.getContext("2d");
let homeReducesMotion = false;
const reduceMotion = () => homeReducesMotion || reduced.matches;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const TAU = Math.PI * 2,
  shortest = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
let all = [],
  days = [],
  selected = 0,
  hover = -1,
  mode = "record",
  month = "",
  scene;
let angle = 0,
  wantedAngle = 0,
  unfold = 0,
  rise = 0,
  cursor = null,
  frame = 0,
  drag = null,
  lastTime = 0,
  playing = false;
let replayStep = 0,
  pausedAt = null,
  ratio = 1;
const short = (iso) => dateLabel(iso, { month: "short", day: "numeric" });
const period = () =>
  month
    ? dateLabel(month + "-01", { month: "long", year: "numeric" })
    : "the full year";
const targetAngle = (i) =>
  0.83 -
  (TAU * (Math.floor((days[0].weekday + i) / 7) + 0.5)) /
    Math.ceil((days[0].weekday + days.length) / 7);
function request() {
  if (!frame && !document.hidden && days.length)
    frame = requestAnimationFrame(paint);
}
function paint(now) {
  frame = 0;
  if (!days.length || document.hidden) return;
  const dt = lastTime ? Math.min(100, now - lastTime) : 16;
  lastTime = now;
  if (
    playing &&
    now - replayStep > (reduceMotion() ? 240 : month ? 340 : 66)
  ) {
    replayStep = now;
    if (selected === days.length - 1) {
      stop();
      by("announcement").textContent = "Replay finished.";
    } else
      select(selected + 1, { align: true, announce: false, refresh: false });
  }
  const ease = reduceMotion() ? 1 : 1 - Math.exp(-dt / 105),
    goal = mode === "grid" ? 1 : 0;
  angle += shortest(angle, wantedAngle) * ease;
  unfold += (goal - unfold) * ease;
  rise += (1 - rise) * ease;
  if (Math.abs(goal - unfold) < 0.002) unfold = goal;
  if (1 - rise < 0.002) rise = 1;
  let movingCursor = false;
  scene = buildScene(days, {
    angle,
    unfold,
    rise,
    selected,
    hover,
    cursor(next) {
      movingCursor = Boolean(
        cursor &&
        !reduceMotion() &&
        next.some((v, i) => Math.abs(v - cursor[i]) > 0.001),
      );
      cursor = movingCursor
        ? next.map((v, i) => cursor[i] + (v - cursor[i]) * ease)
        : next;
      return cursor;
    },
  });
  if (context) {
    const bw = Math.max(1, Math.round(canvas.clientWidth * ratio)),
      bh = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    context.setTransform(bw / width, 0, 0, bh / height, 0, 0);
    context.clearRect(0, 0, width, height);
    draw(context, scene.primitives);
  }
  if (
    playing ||
    (movingCursor && !reduceMotion()) ||
    unfold !== goal ||
    rise !== 1 ||
    Math.abs(shortest(angle, wantedAngle)) > 0.001
  )
    request();
}
function announce() {
  by("announcement").textContent =
    dateLabel(days[selected].iso) + ", " + countLabel(days[selected].count);
}
function select(
  i,
  { align = false, announce: shouldAnnounce = true, refresh = true } = {},
) {
  selected = Math.max(0, Math.min(days.length - 1, i));
  const d = days[selected];
  by("date").textContent = dateLabel(d.iso);
  by("amount").textContent = d.count;
  by("unit").textContent = d.count === 1 ? "contribution" : "contributions";
  by("scrub").value = selected;
  by("scrub").setAttribute(
    "aria-valuetext",
    dateLabel(d.iso) + ", " + countLabel(d.count),
  );
  by("prev").disabled = selected === 0;
  by("next").disabled = selected === days.length - 1;
  by("daylink").href =
    "https://github.com/" +
    owner +
    "?tab=overview&from=" +
    d.iso +
    "&to=" +
    d.iso;
  if (align) wantedAngle = targetAngle(selected);
  if (shouldAnnounce) announce();
  if (refresh) request();
}
function replayText() {
  by("play").textContent = playing
    ? "Pause"
    : pausedAt !== null
      ? "Resume"
      : "Replay " + (month ? "month" : "year");
  by("play").setAttribute("aria-pressed", String(playing));
}
function stop(keep = false) {
  if (playing) pausedAt = keep ? selected : null;
  else if (!keep) pausedAt = null;
  playing = false;
  replayText();
}
function setRange(m, keepDate) {
  stop();
  month = m;
  hover = -1;
  cursor = null;
  by("month").value = m;
  days = m ? all.filter((d) => d.month === m) : all;
  const stats = summary(days),
    months = m
      ? dateLabel(m + "-01", { month: "long", year: "numeric" })
      : "Last 12 months";
  by("period").textContent =
    months +
    " · " +
    dateLabel(days[0].iso) +
    " – " +
    dateLabel(days.at(-1).iso);
  by("totals").textContent =
    countLabel(stats.total) +
    " · " +
    stats.active +
    " active " +
    (stats.active === 1 ? "day" : "days");
  by("scrub").max = days.length - 1;
  by("first").textContent = m ? short(days[0].iso) : dateLabel(days[0].iso);
  by("last").textContent = m
    ? short(days.at(-1).iso)
    : dateLabel(days.at(-1).iso);
  const keep = days.findIndex((d) => d.iso === keepDate);
  select(keep < 0 ? days.indexOf(stats.peak) : keep, {
    align: true,
    announce: false,
  });
  by("rows").replaceChildren(
    ...Array.from(days)
      .reverse()
      .map((d) => {
        const row = document.createElement("tr");
        for (const text of [dateLabel(d.iso), String(d.count)]) {
          const cell = document.createElement("td");
          cell.textContent = text;
          row.append(cell);
        }
        return row;
      }),
  );
  replayText();
  request();
}
function setMode(next) {
  stop();
  mode = next;
  hover = -1;
  tooltip.hidden = true;
  by("vinyl").setAttribute("aria-pressed", String(mode === "record"));
  by("grid").setAttribute("aria-pressed", String(mode === "grid"));
  by("gesture").textContent =
    mode === "grid"
      ? "Tap a day · Use arrow keys to explore"
      : "Drag to spin · Tap a day to inspect";
  by("legend").textContent =
    mode === "grid"
      ? "Each column is a week, from Sunday at the top to Saturday at the bottom. Choose a month for a closer look."
      : "Each sector is a week. The seven grooves run from Sunday inside to Saturday outside. Taller ridges mean more contributions.";
  request();
}
function manual(i, align = true) {
  stop();
  select(i, { align });
}
by("vinyl").onclick = () => setMode("record");
by("grid").onclick = () => setMode("grid");
by("prev").onclick = () => manual(selected - 1);
by("next").onclick = () => manual(selected + 1);
by("peak").onclick = () => manual(days.indexOf(summary(days).peak));
by("scrub").oninput = (e) => manual(Number(e.target.value));
by("month").onchange = (e) => {
  setRange(e.target.value, days[selected].iso);
  by("announcement").textContent =
    "Showing " + period() + ". " + countLabel(summary(days).total) + ".";
};
by("reset").onclick = () => {
  stop();
  wantedAngle = targetAngle(selected);
  setMode("record");
};
by("play").onclick = () => {
  if (playing) {
    stop(true);
    announce();
    return;
  }
  if (pausedAt === null || selected === days.length - 1)
    select(0, { align: true, announce: false });
  playing = true;
  replayStep = performance.now();
  replayText();
  request();
};
canvas.onkeydown = (e) => {
  const grid = mode === "grid",
    keys = {
      ArrowRight: grid ? 7 : 1,
      ArrowLeft: grid ? -7 : -1,
      ArrowUp: grid ? -1 : -7,
      ArrowDown: grid ? 1 : 7,
    };
  if (e.key in keys) {
    e.preventDefault();
    manual(selected + keys[e.key]);
  } else if (e.key === "Home" || e.key === "End") {
    e.preventDefault();
    manual(e.key === "Home" ? 0 : days.length - 1);
  } else if (e.key === " ") {
    e.preventDefault();
    by("play").click();
  }
};
const tooltip = document.createElement("span");
tooltip.className = "tip";
tooltip.hidden = true;
tooltip.setAttribute("aria-hidden", "true");
canvas.parentNode.append(tooltip);
function point(e) {
  const r = canvas.getBoundingClientRect();
  return [
    ((e.clientX - r.left) / r.width) * width,
    ((e.clientY - r.top) / r.height) * height,
  ];
}
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0 || !scene) return;
  stop();
  tooltip.hidden = true;
  hover = -1;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, angle, dist: 0 };
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (!scene) return;
  if (drag && drag.id === e.pointerId) {
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.dist = Math.max(drag.dist, Math.hypot(dx, dy));
    if (drag.dist > 5 && mode === "record") {
      angle = wantedAngle = drag.angle + (dx / canvas.clientWidth) * TAU * 1.15;
      request();
    }
    return;
  }
  if (e.pointerType !== "mouse" || playing) return;
  const i = hitTest(scene.hits, ...point(e));
  if (hover !== i) {
    hover = i;
    request();
  }
  tooltip.hidden = i < 0;
  if (i < 0) return;
  tooltip.textContent = short(days[i].iso) + " · " + countLabel(days[i].count);
  const [x, y] = point(e);
  tooltip.style.left = Math.max(23, Math.min(77, (x / width) * 100)) + "%";
  tooltip.style.top = Math.max(7, Math.min(88, (y / height) * 100 - 7)) + "%";
};
canvas.onpointerup = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.dist < 7) {
    const i = hitTest(scene.hits, ...point(e));
    if (i >= 0) manual(i, false);
  }
  drag = null;
};
canvas.onlostpointercapture = () => {
  drag = null;
};
canvas.onpointerleave = () => {
  hover = -1;
  tooltip.hidden = true;
  request();
};
function resized() {
  ratio = Math.min(2, devicePixelRatio || 1);
  request();
}
new ResizeObserver(resized).observe(canvas);
document.addEventListener("visibilitychange", () => {
  lastTime = 0;
  replayStep = performance.now();
  request();
});
reduced.addEventListener("change", request);
async function readData(path) {
  const response = await fetch(path, { signal: AbortSignal.timeout(6500) });
  if (!response.ok) throw Error("Calendar unavailable");
  const data = await response.json();
  if (
    !Array.isArray(data.counts) ||
    data.counts.length < 365 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(data.start) ||
    !data.counts.every((n) => Number.isSafeInteger(n) && n >= 0)
  )
    throw Error("Incomplete calendar");
  return data;
}
function applyData(data) {
  const wasReady = all.length > 0,
    wasPlaying = playing,
    oldDate = days[selected]?.iso;
  all = dates(data);
  by("fresh").textContent =
    (data.source === "github"
      ? "GitHub activity through "
      : "Saved GitHub activity through ") +
    dateLabel(all.at(-1).iso) +
    ".";
  const months = [...new Set(all.map((d) => d.month))].reverse();
  const selectMonth = by("month");
  selectMonth.replaceChildren(new Option("Full year", ""));
  for (const m of months)
    selectMonth.add(
      new Option(dateLabel(m + "-01", { month: "long", year: "numeric" }), m),
    );
  const periodKey = months.includes(month) ? month : "";
  setRange(periodKey, oldDate || summary(all).peak.iso);
  playing = wasPlaying;
  replayText();
  by("poster").hidden = Boolean(context);
  canvas.hidden = !context;
  document.querySelector(".desk").inert = false;
  if (!wasReady) {
    angle = wantedAngle;
    rise = reduceMotion() ? 1 : 0.1;
  }
  resized();
}
async function load() {
  const live = readData("/api/activity"),
    saved = readData("./snapshot.json");
  try {
    const first = await Promise.any([live, saved]);
    applyData(first);
    const fresh = await live.catch(() => null);
    if (fresh && fresh !== first) {
      if (
        fresh.start !== first.start ||
        fresh.counts.some((n, i) => first.counts[i] !== n) ||
        fresh.counts.length !== first.counts.length
      )
        applyData(fresh);
      else if (fresh.source === "github")
        by("fresh").textContent =
          "GitHub activity through " + dateLabel(all.at(-1).iso) + ".";
    }
  } catch {
    by("period").textContent =
      "Open the calendar on GitHub to see daily contributions.";
  }
}
connectToHome(paused => {
  homeReducesMotion=paused;
  request();
});
load();
