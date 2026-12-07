import * as THREE from "three";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";
import { drawScreen } from "./screen.js";

export function makeReceiver(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(),
    body = new THREE.Group();
  scene.add(body);
  const camera = new THREE.OrthographicCamera(-3.4, 3.4, 2.5, -2.5, 0.1, 40);
  camera.position.set(0, 0, 15);
  const hemi = new THREE.HemisphereLight(0xfff9eb, 0x979c90, 2.05);
  scene.add(hemi);
  function lamp(x, y, z, color, intensity) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
  lamp(-4, 7, 6, 0xffefd7, 2.7);
  lamp(4, 2, -3, 0xd9efed, 1.9);
  const plastic = (color, roughness = 0.66) =>
    new THREE.MeshStandardMaterial({ color, roughness });
  const cream = plastic("#dfd1ad"),
    rear = plastic("#b9b297"),
    lip = plastic("#9f9982");
  const charcoal = plastic("#28312e"),
    black = plastic("#172321"),
    rubber = plastic("#414a42");
  const orange = plastic("#f37138", 0.43),
    indicator = plastic("#ffead0");
  const geometryCache = new Map();
  function box(x, y, z, w, h, d, r, material, parent = body) {
    const key = [w, h, d, r].join("/");
    if (!geometryCache.has(key))
      geometryCache.set(
        key,
        r
          ? new RoundedBoxGeometry(w, h, d, 3, r)
          : new THREE.BoxGeometry(w, h, d),
      );
    const item = new THREE.Mesh(geometryCache.get(key), material);
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }
  function cylinder(x, y, z, r, d, material, parent = body) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, 64), material);
    m.rotation.x = Math.PI / 2;
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function printed(text, w, h, fg, x, y, z, back = false) {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 112;
    const ctx = c.getContext("2d");
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 76px monospace";
    ctx.fillText(text, c.width / 2, c.height / 2, c.width - 12);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      }),
    );
    mesh.position.set(x, y, z);
    if (back) mesh.rotation.y = Math.PI;
    body.add(mesh);
  }
  // Rear case, dark split line and injection-moulded cream front.
  box(0, 0, -0.29, 4.28, 2.73, 1.53, 0.25, rear);
  box(0, 0, 0.34, 4.34, 2.76, 0.22, 0.105, rubber);
  box(0, 0, 0.66, 4.41, 2.83, 0.69, 0.19, cream);
  [-1.44, 1.44].forEach((x) =>
    box(x, -1.39, -0.02, 0.61, 0.24, 1.38, 0.095, charcoal),
  );
  // Molded CRT surround, inset bezel, and phosphor glass.
  box(-0.49, 0.12, 1.015, 2.97, 2.12, 0.14, 0.07, lip);
  box(-0.49, 0.12, 1.085, 2.83, 1.96, 0.12, 0.058, charcoal);
  box(-0.49, 0.12, 1.14, 2.65, 1.77, 0.09, 0.043, black);
  const display = document.createElement("canvas");
  display.width = 660;
  display.height = 390;
  const texture = new THREE.CanvasTexture(display);
  texture.colorSpace = THREE.SRGBColorSpace;
  const shape = new THREE.Shape();
  const sw = 2.52,
    sh = 1.49,
    sr = 0.105,
    x = -sw / 2,
    y = -sh / 2;
  shape.moveTo(x + sr, y);
  shape.lineTo(-x - sr, y);
  shape.quadraticCurveTo(-x, y, -x, y + sr);
  shape.lineTo(-x, -y - sr);
  shape.quadraticCurveTo(-x, -y, -x - sr, -y);
  shape.lineTo(x + sr, -y);
  shape.quadraticCurveTo(x, -y, x, -y - sr);
  shape.lineTo(x, y + sr);
  shape.quadraticCurveTo(x, y, x + sr, y);
  const glassGeometry = new THREE.ShapeGeometry(shape, 9),
    uv = glassGeometry.attributes.uv;
  const pos = glassGeometry.attributes.position;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, pos.getX(i) / sw + 0.5, pos.getY(i) / sh + 0.5);
  const glass = new THREE.Mesh(
    glassGeometry,
    new THREE.MeshBasicMaterial({ map: texture }),
  );
  glass.position.set(-0.49, 0.12, 1.192);
  body.add(glass);
  // Knurled selector, index dot and panel markings.
  cylinder(1.51, 0.36, 1.028, 0.445, 0.13, charcoal);
  const dial = new THREE.Group();
  dial.position.set(1.51, 0.36, 1.12);
  body.add(dial);
  cylinder(0, 0, 0, 0.37, 0.23, orange, dial);
  for (let i = 0; i < 30; i++) {
    const a = (i * Math.PI) / 15;
    const ridge = box(
      0.373 * Math.cos(a),
      0.373 * Math.sin(a),
      -0.014,
      0.027,
      0.04,
      0.16,
      0.01,
      orange,
      dial,
    );
    ridge.rotation.z = a;
  }
  cylinder(0, 0.237, 0.119, 0.038, 0.016, indicator, dial);
  for (let i = 0; i < 11; i++) {
    const a = ((i * 25 - 35) * Math.PI) / 180;
    const tick = box(
      1.51 + 0.505 * Math.cos(a),
      0.36 + 0.505 * Math.sin(a),
      1.019,
      0.022,
      0.068,
      0.014,
      0,
      rubber,
    );
    tick.rotation.z = a - Math.PI / 2;
  }
  printed("SELECT", 0.57, 0.09, "#404c40", 1.51, 1.01, 1.017);
  for (let i = 0; i < 5; i++)
    box(1.52, -0.45 - i * 0.098, 1.018, 0.77, 0.045, 0.035, 0.017, charcoal);
  printed(
    "EW  /  PROJECT RECEIVER",
    2.05,
    0.15,
    "#374339",
    -0.65,
    -1.099,
    1.017,
  );
  cylinder(1.21, -1.065, 1.019, 0.047, 0.024, plastic("#a3bf3e"));
  printed("PWR", 0.34, 0.068, "#374339", 1.56, -1.066, 1.017);
  for (let i = 0; i < 14; i++) {
    box(2.139, 0.22, -0.86 + i * 0.075, 0.021, 0.88, 0.033, 0.01, charcoal);
    box(-2.139, 0.22, -0.86 + i * 0.075, 0.021, 0.88, 0.033, 0.01, charcoal);
  }
  for (let i = 0; i < 16; i++)
    box(-1.28 + i * 0.111, 1.365, -0.34, 0.041, 0.015, 0.67, 0.006, rubber);
  box(0, 0.04, -1.059, 3.28, 1.87, 0.066, 0.03, rubber);
  for (let i = 0; i < 12; i++)
    box(-1.22 + i * 0.12, 0.28, -1.1, 0.046, 0.72, 0.025, 0.012, black);
  box(0.82, 0.25, -1.104, 0.95, 0.54, 0.034, 0.016, cream);
  printed("EW / 06", 0.74, 0.19, "#29372f", 0.82, 0.25, -1.125, true);
  box(0.8, -0.43, -1.1, 0.7, 0.19, 0.05, 0.024, black);
  let oldWidth = 0,
    oldHeight = 0,
    lastStamp = "";
  return {
    hitsDial(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const point = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((clientY - rect.top) / rect.height) * 2,
      );
      const ray = new THREE.Raycaster();
      ray.setFromCamera(point, camera);
      const hit = ray.intersectObjects(body.children, true)[0];
      return Boolean(hit && hit.object.parent === dial);
    },
    draw(project, index, time, yaw, pitch, selector) {
      const w = Math.max(1, canvas.clientWidth),
        h = Math.max(1, canvas.clientHeight);
      if (w !== oldWidth || h !== oldHeight) {
        const ratio = Math.min(2, window.devicePixelRatio || 1);
        renderer.setPixelRatio(ratio);
        renderer.setSize(w, h, false);
        const half = Math.max(2.16, (2.78 * h) / w);
        camera.top = half;
        camera.bottom = -half;
        camera.left = (-half * w) / h;
        camera.right = -camera.left;
        camera.updateProjectionMatrix();
        oldWidth = w;
        oldHeight = h;
      }
      const stamp = index + "/" + Math.floor(time * 12);
      if (stamp !== lastStamp) {
        drawScreen(display, project, time);
        texture.needsUpdate = true;
        lastStamp = stamp;
      }
      body.rotation.order = "YXZ";
      body.rotation.set(pitch, yaw, -0.028);
      dial.rotation.z = (-selector * Math.PI) / 3 + 0.4;
      renderer.render(scene, camera);
    },
  };
}
