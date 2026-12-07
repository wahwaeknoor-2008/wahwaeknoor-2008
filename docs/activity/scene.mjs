// Orthographic projection shared by the interactive canvas and the README illustration.
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const cx = 345,
  cy = 232,
  unit = 274;
export const width = 720,
  height = 420;
const project = ([x, z, y = 0]) => [
  cx + x * unit,
  cy + z * unit * 0.53 - y * unit,
];
const palette = [
  ["#35433e", "#1b2420", "#26332c"],
  ["#8caa78", "#425d48", "#59795a"],
  ["#aecb81", "#57754c", "#77965f"],
  ["#c2db89", "#69864e", "#8ba760"],
  ["#e0e99d", "#7e955a", "#a8ba6d"],
];
const peakHeight = (c) =>
  c ? 0.028 + Math.min(0.55, Math.log2(1 + c) * 0.089) : 0.004;
export function buildScene(
  days,
  {
    angle = -1.14,
    unfold = 0,
    rise = 1,
    selected = -1,
    hover = -1,
    cursor = null,
  } = {},
) {
  const offset = days[0].weekday,
    nWeeks = Math.ceil((offset + days.length) / 7),
    primitives = [],
    hits = [];
  const polygon = (points, fill, stroke = null, weight = 1, cls = "") =>
    primitives.push({ type: "polygon", points, fill, stroke, weight, cls });
  const line = (points, stroke, weight = 1, cls = "") =>
    primitives.push({ type: "line", points, stroke, weight, cls });
  const ellipse = (x, y, rx, ry, fill, stroke = null, weight = 1, cls = "") =>
    primitives.push({
      type: "ellipse",
      x,
      y,
      rx,
      ry,
      fill,
      stroke,
      weight,
      cls,
    });
  const label = (x, y, text, size, fill, align = "center", weight = 600) =>
    primitives.push({ type: "text", x, y, text, size, fill, align, weight });
  const m = unfold;
  // The record becomes a rectangular bed under the seven weekday rows.
  const rim = (r, lift = 0) =>
    Array.from({ length: 120 }, (_, i) => {
      const a = (i * TAU) / 120,
        co = Math.cos(a),
        si = Math.sin(a),
        edge = Math.max(Math.abs(co), Math.abs(si));
      return project([
        lerp(r * co, (1.105 * co) / edge, m),
        lerp(r * si, (0.92 * si) / edge, m),
        lift,
      ]);
    });
  polygon(rim(1.063, -0.055), "#663f30");
  polygon(rim(1.055, -0.036), "#1e2c29");
  polygon(rim(1.055), "#25332f", "#536156", 1.8);
  if (m < 0.02) {
    for (let r = 0.335; r < 1.051; r += 0.017)
      ellipse(cx, cy, r * unit, r * unit * 0.53, null, "#425049", 0.6);
    for (let i = 0; i < 96; i++) {
      const a = (i * TAU) / 96 + angle,
        r = i % 4 === 0 ? 1.03 : 1.044;
      line(
        [
          project([r * Math.cos(a), r * Math.sin(a)]),
          project([1.053 * Math.cos(a), 1.053 * Math.sin(a)]),
        ],
        "#77816e",
        0.95,
      );
    }
  }
  const tiles = days.map((day, i) => {
    const week = Math.floor((offset + i) / 7),
      row = day.weekday;
    const cell = (we, wd, height) => {
      const a = angle + (TAU * (week + we)) / nWeeks,
        r = 0.335 + (0.664 * (row + wd)) / 7;
      return [
        lerp(Math.cos(a) * r, ((week + we) / nWeeks - 0.5) * 2.08, m),
        lerp(Math.sin(a) * r, ((row + wd) / 7 - 0.5) * 1.63, m),
        height,
      ];
    };
    const ht = peakHeight(day.count) * (1 - 0.79 * m) * rise + 0.003;
    const corners = [
      [0.065, 0.075],
      [0.935, 0.075],
      [0.935, 0.925],
      [0.065, 0.925],
    ].map(([a, b]) => cell(a, b, 0));
    const center = cell(0.5, 0.5, ht);
    const top = corners.map(([x, z]) => project([x, z, ht]));
    return {
      i,
      center,
      depth: center[1],
      top,
      bottom: corners.map(project),
      day,
      week,
      row,
    };
  });
  const ordered = tiles.slice().sort((a, b) => a.depth - b.depth);
  let labelDrawn = false;
  function hub() {
    if (m > 0.32) return;
    const r = 1 - m / 0.32;
    ellipse(
      cx,
      cy,
      unit * 0.322 * r,
      unit * 0.322 * 0.53 * r,
      "#c26742",
      "#e3a078",
      1.5,
    );
    ellipse(
      cx,
      cy,
      unit * 0.27 * r,
      unit * 0.27 * 0.53 * r,
      null,
      "#8d4c35",
      0.9,
    );
    ellipse(
      cx,
      cy,
      unit * 0.131 * r,
      unit * 0.131 * 0.53 * r,
      null,
      "#a05235",
      0.8,
    );
    if (m < 0.08) {
      label(cx, cy - 8, "E W", 18, "#352e25");
      label(cx, cy + 23, "SIDE  /  A", 9, "#3e3027");
      ellipse(cx, cy, 4.8, 3, "#2b332d", "#ead4ac", 1);
    }
    labelDrawn = true;
  }
  for (const t of ordered) {
    if (!labelDrawn && t.depth >= 0.022) {
      hub();
      labelDrawn = true;
    }
    const level = t.day.count
      ? Math.min(4, 1 + Math.floor(Math.log2(t.day.count + 1) / 1.5))
      : 0;
    const [roof, side, light] = palette[level];
    if (t.day.count) {
      for (let e = 0; e < 4; e++) {
        const a = t.top[e],
          j = (e + 1) % 4,
          b = t.top[j];
        const quad = [a, b, t.bottom[j], t.bottom[e]];
        polygon(quad, b[0] > a[0] ? side : light);
        primitives.at(-1).poseKey = t.i + "/" + e;
        hits.push({ points: quad, i: t.i });
      }
    }
    const hot = t.i === selected || t.i === hover;
    polygon(
      t.top,
      hot ? "#ffae71" : roof,
      hot ? "#f8d5a1" : null,
      hot ? 1.7 : 0.4,
      t.day.count ? "ridge" : "",
    );
    primitives.at(-1).poseKey = t.i + "/top";
    hits.push({ points: t.top, i: t.i });
  }
  if (!labelDrawn) hub();
  if (m > 0.94) {
    const monthLabels = [];
    let prior = "";
    for (const t of tiles) {
      if (t.day.month !== prior) {
        monthLabels.push(t);
        prior = t.day.month;
      }
    }
    let lastX = -200;
    for (const t of monthLabels) {
      const [x, y] = project([((t.week + 0.5) / nWeeks - 0.5) * 2.08, 0.98]);
      if (x - lastX > 27) {
        label(
          x,
          y + 8,
          new Date(t.day.iso + "T00:00:00Z").toLocaleDateString("en-US", {
            month: "short",
            timeZone: "UTC",
          }),
          11,
          "#433f32",
        );
        lastX = x;
      }
    }
    for (const [i, n] of [
      [0, "Su"],
      [3, "We"],
      [6, "Sa"],
    ]) {
      const p = project([-1.14, ((i + 0.5) / 7 - 0.5) * 1.63]);
      label(p[0], p[1] + 3, n, 10, "#433f32");
    }
  }
  const center = tiles[selected]?.center;
  const target =
    typeof cursor === "function" && center ? cursor(center) : cursor || center;
  if (target) {
    const [px, py] = project(target);
    if (m < 0.75) {
      const pivot = [667, 98],
        knee = [lerp(625, px, 0.15), lerp(87, py, 0.48)],
        tip = [px + 5, py - 7];
      if (m < 0.25) {
        ellipse(667, 103, 21, 16, "#8e6146");
        ellipse(...pivot, 19, 15, "#454c40", "#f2d4ae", 2);
        ellipse(...pivot, 8, 6, "#d3bf97");
        line([pivot, knee, tip], "#353d33", 7, "arm");
        primitives.at(-1).poseKey = "arm-shadow";
        line(
          [[pivot[0], pivot[1] - 1], [knee[0], knee[1] - 1], tip],
          "#d7ccb2",
          3.5,
          "arm",
        );
        primitives.at(-1).poseKey = "arm";
        polygon(
          [
            [px + 1, py - 3],
            [px + 7, py - 15],
            [px + 14, py - 11],
            [px + 6, py],
          ],
          "#ed8850",
          "#4a4538",
          1,
        );
        primitives.at(-1).poseKey = "tip";
      }
    }
    ellipse(px, py, 6.2, 3.8, null, "#f9e8bf", 2);
    primitives.at(-1).poseKey = "selection";
  }
  return { primitives, hits, tiles };
}
export function hitTest(hits, x, y) {
  for (let k = hits.length - 1; k >= 0; k--) {
    const { points, i } = hits[k];
    let inside = false;
    for (let a = 0, b = points.length - 1; a < points.length; b = a++) {
      const p = points[a],
        q = points[b];
      if (
        p[1] > y !== q[1] > y &&
        x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]
      )
        inside = !inside;
    }
    if (inside) return i;
  }
  return -1;
}
export function draw(ctx, primitives) {
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const p of primitives) {
    if (p.type === "text") {
      ctx.fillStyle = p.fill;
      ctx.font = p.weight + " " + p.size + "px ui-monospace, monospace";
      ctx.textAlign = p.align;
      ctx.fillText(p.text, p.x, p.y);
      continue;
    }
    ctx.beginPath();
    if (p.type === "ellipse") ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU);
    else {
      p.points.forEach((v, i) => (i ? ctx.lineTo(...v) : ctx.moveTo(...v)));
      if (p.type === "polygon") ctx.closePath();
    }
    if (p.fill) {
      ctx.fillStyle = p.fill;
      ctx.fill();
    }
    if (p.stroke) {
      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = p.weight;
      ctx.stroke();
    }
  }
}
