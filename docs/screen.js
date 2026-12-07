// Six little screen programs for the project receiver. The same drawings are used on the profile.
export function drawScreen(canvas, project, time = 0) {
  const c = canvas.getContext("2d");
  const w = 440,
    h = 260;
  c.save();
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  const color = project.color,
    soft = color + "66";
  c.fillStyle = "#102321";
  c.fillRect(0, 0, w, h);
  const glow = c.createRadialGradient(205, 110, 0, 220, 130, 260);
  glow.addColorStop(0, color + "20");
  glow.addColorStop(1, "#0a1719");
  c.fillStyle = glow;
  c.fillRect(0, 0, w, h);
  function line(points, stroke = color, width = 3) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
  function rect(x, y, width, height, fill = color) {
    c.fillStyle = fill;
    c.fillRect(x, y, width, height);
  }
  function dot(x, y, r, fill = color) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fill();
  }
  function type(s, x, y, size = 16, fill = color) {
    c.fillStyle = fill;
    c.font = "bold " + size + "px monospace";
    c.fillText(s, x, y);
  }
  const wave = Math.sin(time);
  c.lineCap = "round";
  c.lineJoin = "round";
  type(project.name.toUpperCase(), 22, 32, 19);
  line(
    [
      [22, 43],
      [418, 43],
    ],
    soft,
    1,
  );
  if (project.id === "aura") {
    // A pair of split-flap clock leaves.
    [68, 226].forEach((x, i) => {
      rect(x, 70, 143, 118, "#091918");
      rect(x + 3, 73, 137, 55, "#294039");
      type(i ? "00" : "25", x + 12, 162, 91);
      line(
        [
          [x, 128],
          [x + 143, 128],
        ],
        "#112322",
        3,
      );
    });
    for (let i = 0; i < 23; i++)
      rect(
        70 + i * 13,
        205,
        8,
        5,
        i < 14 + Math.round(wave * 2) ? color : soft,
      );
  } else if (project.id === "airtouch") {
    const fingers = [
      [
        [186, 191],
        [161, 171],
        [145, 151],
        [137, 134],
      ],
      [
        [202, 163],
        [190, 126],
        [184, 97],
        [181, 72],
      ],
      [
        [224, 158],
        [226, 116],
        [229, 87],
        [232, 66],
      ],
      [
        [242, 164],
        [254, 128],
        [264, 106],
        [268, 90],
      ],
      [
        [257, 178],
        [277, 152],
        [291, 138],
        [300, 129],
      ],
    ];
    const wrist = [218, 215];
    fingers.forEach((finger, f) => {
      const pts = [
        wrist,
        ...finger.map(([x, y], i) => [x + wave * i * (f === 0 ? 3 : 1.4), y]),
      ];
      line(pts, soft, 4);
      pts.slice(1).forEach(([x, y]) => dot(x, y, 3.7));
    });
    line(
      fingers.map((f) => f[0]),
      soft,
    );
    [
      [118, 75, 1, 1],
      [317, 75, -1, 1],
      [118, 215, 1, -1],
      [317, 215, -1, -1],
    ].forEach(([x, y, a, b]) =>
      line(
        [
          [x + 14 * a, y],
          [x, y],
          [x, y + 14 * b],
        ],
        color,
        2,
      ),
    );
  } else if (project.id === "resumind") {
    rect(117, 62, 154, 151, "#283936");
    line(
      [
        [118, 211],
        [118, 63],
        [267, 63],
      ],
      soft,
      2,
    );
    rect(139, 84, 54, 8);
    [76, 104, 88, 67, 97, 75].forEach((l, i) =>
      rect(139, 109 + i * 13, l, 4, soft),
    );
    line(
      [
        [134, 149],
        [207, 149],
      ],
      color,
      3,
    );
    line(
      [
        [215, 149],
        [253, 133],
        [307, 133],
      ],
      color,
      2,
    );
    line(
      [
        [277, 110],
        [284, 116],
        [299, 98 + wave * 3],
      ],
      color,
      4,
    );
  } else if (project.id === "offgrid") {
    c.strokeStyle = color;
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(157, 59, 119, 158, 13);
    c.stroke();
    rect(196, 69, 41, 4, soft);
    for (let i = 0; i < 3; i++) {
      rect(175, 98 + i * 29, 80, 18, "#30413d");
      rect(182, 104 + i * 29, 26 + i * 4, 4, soft);
      dot(
        i === 1 ? 235 : 245,
        107 + i * 29,
        i === 1 ? 4 : 6,
        i === 1 ? soft : color,
      );
    }
    rect(202, 201, 29, 3, color);
  } else if (project.id === "rooftop") {
    const blocks = [
      [25, 174, 77],
      [133, 135, 62],
      [236, 181, 77],
      [348, 142, 65],
    ];
    blocks.forEach(([x, y, b]) => {
      rect(x, y, b, 225 - y, "#30413a");
      rect(x, y, b, 4);
      for (let k = x + 8; k < x + b - 5; k += 15)
        for (let j = y + 13; j < 223; j += 15) rect(k, j, 4, 5, soft);
    });
    const t = (((time / 2) % 1) + 1) % 1;
    const x = 158 + 104 * t,
      y = 130 + 44 * t - 67 * Math.sin(Math.PI * t);
    dot(x, y - 8, 8);
    dot(x + 2, y - 10, 2, "#142220");
    [207, 222, 237].forEach((x, i) => dot(x, 86 - (i % 2) * 6, 3.8, soft));
  } else {
    for (let k = 0; k < 12; k++) {
      const pts = [];
      for (let j = 0; j <= 72; j++) {
        const a = (j * Math.PI) / 36;
        const radius = 61 + 17 * Math.cos(3 * a + k * 0.34 + time * 0.55);
        pts.push([
          220 + (radius + 14 * Math.sin(2 * a + k * 0.21)) * Math.cos(a) * 1.39,
          135 + radius * Math.sin(a) * 0.8 + 15 * Math.sin(2 * a + k * 0.26),
        ]);
      }
      line(pts, k % 3 ? soft : color, 1.5);
    }
  }
  for (let y = 1; y < h; y += 4) rect(0, y, w, 1, "#07151927");
  c.restore();
}
