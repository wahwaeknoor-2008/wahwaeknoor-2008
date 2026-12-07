import { dates, dateLabel, countLabel, summary } from "./data.mjs";
import { buildScene } from "./scene.mjs";
const f = (n) => Number(n.toFixed(2));
function pathData(p) {
  return (
    "M" +
    p.points.map(([x, y]) => f(x) + " " + f(y)).join("L") +
    (p.type === "polygon" ? "Z" : "")
  );
}
function shape(p, other) {
  const pose = !other
    ? ""
    : p.type === "ellipse"
      ? ' style="--shift:translate(' +
        f(other.x - p.x) +
        "px," +
        f(other.y - p.y) +
        'px);animation-name:travel"'
      : ' style="--pose:path(&quot;' +
        pathData(other) +
        '&quot;);animation-name:tilt"';
  const ink =
    'fill="' +
    (p.fill || "none") +
    '"' +
    (p.stroke
      ? ' stroke="' + p.stroke + '" stroke-width="' + p.weight + '"'
      : "") +
    (p.cls ? ' class="' + p.cls + '"' : "") +
    pose;
  if (p.type === "text")
    return (
      '<text x="' +
      f(p.x) +
      '" y="' +
      f(p.y) +
      '" fill="' +
      p.fill +
      '" text-anchor="middle" font-family="monospace" font-size="' +
      p.size +
      '" font-weight="' +
      p.weight +
      '">' +
      p.text +
      "</text>"
    );
  if (p.type === "ellipse")
    return (
      '<ellipse cx="' +
      p.x +
      '" cy="' +
      p.y +
      '" rx="' +
      f(p.rx) +
      '" ry="' +
      f(p.ry) +
      '" ' +
      ink +
      "/>"
    );
  return (
    '<path d="M' +
    p.points.map(([x, y]) => f(x) + " " + f(y)).join("L") +
    (p.type === "polygon" ? "Z" : "") +
    '" ' +
    ink +
    "/>"
  );
}
export function cover(snapshot, { mobile = false, still = false } = {}) {
  const days = dates(snapshot),
    s = summary(days),
    best = days.indexOf(s.peak);
  // Put the busiest sector on the lit front-right face of the platter.
  const angle =
    0.83 -
    (2 * Math.PI * (Math.floor((days[0].weekday + best) / 7) + 0.5)) /
      Math.ceil((days[0].weekday + days.length) / 7);
  const scene = buildScene(days, { angle, selected: best });
  const other = new Map(
    still
      ? []
      : buildScene(days, { angle: angle + 0.125, selected: best })
          .primitives.filter((p) => p.poseKey)
          .map((p) => [p.poseKey, p]),
  );
  const w = mobile ? 590 : 1120,
    h = mobile ? 595 : 405;
  const left = mobile ? 30 : 40;
  const type = (x, y, txt, size, fill = "#27342b", bold = 600, mono = false) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    fill +
    '" font-family="' +
    (mono ? "ui-monospace, monospace" : "Arial, Helvetica, sans-serif") +
    '" font-size="' +
    size +
    '" font-weight="' +
    bold +
    '">' +
    txt +
    "</text>";
  const artPos = mobile
    ? "translate(-1 147) scale(.84)"
    : "translate(432 -3) scale(.88)";
  const dateRange =
    dateLabel(days[0].iso, { month: "short", year: "numeric" }) +
    " – " +
    dateLabel(days.at(-1).iso, { month: "short", year: "numeric" });
  const anim = still
    ? ""
    : "<style>[style*=animation-name]{animation-duration:6s;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tilt{50%{d:var(--pose)}}@keyframes travel{50%{transform:var(--shift)}}@keyframes shine{0%,15%{transform:translateX(-440px)}78%,100%{transform:translateX(680px)}}@keyframes rise{from{opacity:.4;transform:translateY(3px)}to{opacity:1;transform:none}}.reflection{animation:shine 7.8s ease-in-out infinite}.ridge{animation:rise 1.2s ease-out both}@media(prefers-reduced-motion:reduce){*{animation:none!important}.reflection{opacity:0}}</style>";
  const paper = "#eed0ab",
    green = "#29382f";
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
    w +
    " " +
    h +
    '" role="img"><title>Contribution record. ' +
    countLabel(s.total) +
    ". Busiest day " +
    s.peak.iso +
    ", " +
    countLabel(s.peak.count) +
    ".</title>" +
    anim +
    '<defs><pattern id="paper" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".55" fill="#935b3d" opacity=".19"/></pattern><clipPath id="disc"><ellipse cx="345" cy="232" rx="286" ry="151"/></clipPath><linearGradient id="gloss"><stop stop-color="#eee9be" stop-opacity="0"/><stop offset=".54" stop-color="#eee9be" stop-opacity=".13"/><stop offset="1" stop-color="#eee9be" stop-opacity="0"/></linearGradient></defs>' +
    '<rect width="100%" height="100%" rx="8" fill="' +
    paper +
    '"/><rect width="100%" height="100%" fill="url(#paper)"/>' +
    type(
      left,
      mobile ? 38 : 50,
      dateRange.toUpperCase(),
      mobile ? 17 : 16,
      green,
      600,
      true,
    ) +
    (mobile
      ? type(left - 2, 109, "Contribution record", 55, green, 750)
      : type(left - 2, 140, "Contribution", 56, green, 750) +
        type(left - 2, 199, "record.", 67, green, 750)) +
    type(left, mobile ? 148 : 259, countLabel(s.total), mobile ? 24 : 25) +
    (mobile ? "" : type(left, 290, s.active + " active days", 18, green, 450)) +
    '<g transform="' +
    artPos +
    '" stroke-linejoin="round" stroke-linecap="round">' +
    scene.primitives.map((p) => shape(p, other.get(p.poseKey))).join("") +
    (still
      ? ""
      : '<g clip-path="url(#disc)" pointer-events="none"><g class="reflection"><path d="M0 15h150L-30 407h-150z" fill="url(#gloss)"/></g></g>') +
    "</g>" +
    '<path d="M' +
    left +
    " " +
    (h - 55) +
    "H" +
    (w - left) +
    '" stroke="#9c8266"/>' +
    type(
      left,
      h - 22,
      "EXPLORE THE RECORD",
      mobile ? 17 : 14,
      green,
      650,
      true,
    ) +
    '<path d="M' +
    (left + (mobile ? 204 : 173)) +
    " " +
    (h - 23) +
    'l10-10m-9 0h9v9" fill="none" stroke="' +
    green +
    '" stroke-width="2"/>' +
    (mobile
      ? ""
      : type(w - 235, h - 22, "1 GROOVE / WEEKDAY", 14, green, 600, true)) +
    "</svg>"
  );
}
