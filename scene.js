import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { holes, terminals, boards, jumper } from "./engine.js";
const V = T.Vector3,
  host = document.querySelector("main"),
  r = new T.WebGLRenderer({ alpha: true, antialias: true });
host.prepend(r.domElement);
r.setPixelRatio(Math.min(2, devicePixelRatio));
r.localClippingEnabled = true;
const scene = new T.Scene(),
  sun = new T.DirectionalLight(0xffffff, 2.1);
sun.position.set(-30, -40, 100);
scene.add(sun, new T.HemisphereLight(0xffffff, 0xd0d7e3, 2));
const grid = new T.GridHelper(508, 200, 0x7a99a9, 0x9db4bf);
grid.rotation.x = Math.PI / 2;
grid.position.z = -10;
grid.material.transparent = true;
grid.material.opacity = 0.34;
scene.add(grid);
let cam,
  controls,
  world = new T.Group(),
  size = 125,
  center = new V(),
  ortho = true;
scene.add(world);
function render() {
  r.render(scene, cam);
}
function resize() {
  let w = host.clientWidth,
    h = host.clientHeight,
    k = w / h;
  r.setSize(w, h);
  let s = size / Math.min(1, k) / 2;
  Object.assign(cam, {
    left: -s * k,
    right: s * k,
    top: s,
    bottom: -s,
    aspect: k,
  });
  cam.updateProjectionMatrix();
  render();
}
export function face(name, toggle = false) {
  if (toggle) ortho = !ortho;
  controls?.dispose();
  cam = ortho
    ? new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 4000)
    : new T.PerspectiveCamera(40, 1, 0.1, 4000);
  cam.up.set(0, 0, 1);
  let dir = {
    Top: [0, -0.0001, 1],
    Bottom: [0, 0.0001, -1],
    Left: [-1, 0, 0],
    Right: [1, 0, 0],
    Front: [0, -1, 0],
    Back: [0, 1, 0],
  }[name] || [0.42, -1, 1.45];
  cam.position
    .copy(center)
    .add(
      new V(...dir)
        .normalize()
        .multiplyScalar(
          (size * 1.5) / Math.min(1, host.clientWidth / host.clientHeight),
        ),
    );
  controls = new OrbitControls(cam, r.domElement);
  controls.target.copy(center);
  controls.update();
  controls.addEventListener("change", render);
  resize();
  return ortho;
}
face();
new ResizeObserver(resize).observe(host);
let parent,
  points,
  models = new Map();
function mesh(geo, c, x, y, z, alpha = 1) {
  let o = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      color: c,
      roughness: 0.69,
      transparent: alpha < 1,
      opacity: alpha,
      depthWrite: alpha === 1,
    }),
  );
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
const box = (x, y, z, w, d, h, c, t) =>
  mesh(new T.BoxGeometry(w, d, h), c, x, y, z, t);
function cyl(x, y, z, a, h, c) {
  let o = mesh(new T.CylinderGeometry(a, a, h, 28), c, x, y, z);
  o.rotation.x = Math.PI / 2;
  return o;
}
function label(s, x, y, z, w, d, c = "#fff") {
  let canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  let ctx = canvas.getContext("2d");
  ctx.font = "bold 70px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = c;
  ctx.fillText(s, 256, 72, 500);
  let map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  let o = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  o.position.set(x, y, z);
  parent.add(o);
}
function outline(b, c) {
  let o = new T.Box3Helper(b, c);
  parent.add(o);
}
const black = 0x202a33,
  silver = 0xc2cfdb,
  gold = 0xebae32,
  green = 0x00796c;
export async function loadModel(file) {
  let data = await file.arrayBuffer(),
    obj;
  if (/\.stl$/i.test(file.name))
    obj = new T.Mesh(
      new STLLoader().parse(data),
      new T.MeshStandardMaterial({ color: silver }),
    );
  else if (/\.obj$/i.test(file.name))
    obj = new OBJLoader().parse(new TextDecoder().decode(data));
  else obj = (await new GLTFLoader().parseAsync(data, "")).scene;
  let b = new T.Box3().setFromObject(obj),
    s = b.getSize(new V());
  if (!s.x || !s.y || !s.z) throw Error("Empty model");
  obj.position.sub(b.getCenter(new V()));
  return { obj, s };
}
export async function restore(p) {
  if (!p.model || models.has(p.key)) return;
  let f = new File([await (await fetch(p.model)).blob()], p.filename);
  models.set(p.key, await loadModel(f));
}
function body(p) {
  let { w, d, h, kind: k } = p;
  if (models.has(p.key)) {
    let { obj, s } = models.get(p.key),
      wrap = new T.Group();
    wrap.add(obj.clone());
    wrap.scale.set(w / s.x, d / s.y, h / s.z);
    wrap.position.z = h / 2;
    wrap.userData.external = true;
    parent.add(wrap);
    return;
  }
  if (k === "screen" && p.key !== "ep") {
    let n = p.name;
    box(0, 0, h / 2, w, d, h, 0x252934);
    if (n.includes("segment") || n.includes("digit")) {
      let count = n.includes("digit") ? 4 : 1;
      for (let i = 0; i < count; i++) {
        let x = (i - (count - 1) / 2) * 12;
        for (let y of [-6, 0, 6]) box(x, y, h + 0.09, 5.6, 1.25, 0.2, 0xf23a31);
        for (let side of [-1, 1])
          for (let y of [-3, 3])
            box(x + side * 3.25, y, h + 0.09, 1.25, 4.9, 0.2, 0xf23a31);
        cyl(x + 4.9, -6, h + 0.1, 0.69, 0.25, 0xe5372c);
      }
    } else if (n.includes("matrix")) {
      for (let i = 0; i < 64; i++)
        cyl(
          ((i % 8) - 3.5) * 3.9,
          (Math.floor(i / 8) - 3.5) * 3.9,
          h + 0.1,
          1.55,
          0.3,
          0xf6ded1,
        );
    } else if (n.includes("keypad")) {
      for (let i = 0; i < 16; i++) {
        let x = ((i % 4) - 1.5) * 16,
          y = (1.5 - Math.floor(i / 4)) * 16;
        box(x, y, h, 14, 14, 0.5, i % 4 === 3 ? 0xe0503c : 0x246796);
        label("123A456B789C*0#D"[i], x, y, h + 0.32, 7, 7);
      }
    } else {
      box(0, 0, h, w - 8, d - 10, 0.2, 0x143a95);
      for (let i = 0; i < 32; i++)
        box(
          ((i % 16) - 7.5) * 4.2,
          (i < 16 ? -1 : 1) * 5,
          h + 0.16,
          3.6,
          8,
          0.1,
          0x204daf,
        );
    }
    return;
  }
  if (p.name === "DHT11") {
    box(0, 0, h / 2, w, d, h, 0x259bd9);
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        box(i * 2.6, j * 1.95, h, 1.9, 1, 0.22, 0x104667);
    return;
  }
  if (p.name === "Joystick") {
    box(0, 0, 1, w, d, 2, green);
    box(0, 0, 8, 17, 17, 13, silver);
    cyl(0, 0, 20, 3, 14, black);
    cyl(0, 0, 28, 10, 8, black);
    cyl(0, 0, 32, 8, 0.2, 0x46505b);
    return;
  }
  if (p.name === "USB-C breakout") {
    box(0, 0, 0.8, w, d, 1.6, green);
    box(0, 3, 3.2, 10, 9, 3.2, silver);
    box(0, 7.55, 3.2, 8, 0.15, 2, black);
    return;
  }
  if (k === "axial") {
    cyl(0, 0, h / 2, d / 2, w, p.key === "di" ? black : 0xd3c298).rotation.z =
      Math.PI / 2;
    for (let [i, c] of (p.key === "di"
      ? [silver]
      : p.key === "r"
        ? [0xf7c326, 0x9933ad, 0x8c4432, gold]
        : [0x88432d, black, 0xeb8724, gold]
    ).entries())
      cyl(
        p.key === "di" ? 1.7 : i * 1.25 - 1.9,
        0,
        h / 2,
        d / 2 + 0.04,
        0.48,
        c,
      ).rotation.z = Math.PI / 2;
    box(0, 0, h / 2, p.span, 0.38, 0.38, silver);
  } else if (k === "led") {
    cyl(0, 0, 3, 2.5, 6, 0xe32f25);
    mesh(new T.SphereGeometry(2.5), 0xf43722, 0, 0, 6);
    cyl(0, 0, 0.5, 2.8, 1, 0xb92f22);
  } else if (k === "round") {
    cyl(0, 0, h / 2, w / 2, h, black);
    cyl(0, 0, h, 0.18 * w, 0.1, 0x050708);
  } else if (k === "wheel" || k === "button" || k === "switch") {
    box(0, 0, h * 0.24, w, d, h * 0.48, silver);
    box(0, 0, h * 0.5, w * 0.95, d * 0.92, 0.5, black);
    if (k === "switch") box(-2, 0, h * 0.75, 4, 3, h * 0.5, black);
    else {
      cyl(
        0,
        0,
        h * 0.75,
        Math.min(w * 0.33, 4),
        h * 0.5,
        k === "button" ? 0xdf4335 : silver,
      );
      if (k === "wheel") cyl(0, 0, h * 0.56, 5, 2, 0x828f9b);
    }
  } else if (k === "cell") {
    box(0, 0, h / 2, w, d, h, silver);
    box(0, -d / 2 + 2, h / 2, w, 4, h + 0.1, gold);
    label("LiPo  3.7V", 0, 0, h + 0.1, w * 0.7, 5, "#334455");
  } else if (k === "black") box(0, 0, h / 2, w, d, h, black);
  else {
    box(0, 0, 0.8, w, d, 1.6, k === "cpu" ? 0x11576e : green);
    if (k === "screen") {
      box(0, 0, h / 2, w - 2, d - 2, h, black);
      box(0, 0, h, w - 5, d - 6, 0.15, 0xe1e4d9);
      label(
        p.key === "ep" ? "09:41   MON 16" : p.name,
        0,
        0,
        h + 0.15,
        w * 0.6,
        d * 0.32,
        "#203746",
      );
    } else if (k === "camera") {
      cyl(0, 0, h / 2, w * 0.36, h, black);
      cyl(0, 0, h, w * 0.24, 0.2, 0x17436a);
    } else {
      box(
        w * 0.12,
        0,
        h * 0.38,
        w * 0.47,
        d * 0.55,
        h * 0.68,
        k === "cpu" ? silver : black,
      );
      label(
        p.key === "x" ? "ESP32-S3" : p.name,
        w * 0.12,
        0,
        h * 0.73,
        w * 0.44,
        Math.min(5, d * 0.16),
        k === "cpu" ? "#203240" : "white",
      );
      for (let i = 0; i < 5; i++)
        box(
          -w * 0.22,
          (i - 2) * d * 0.12,
          2,
          w * 0.06,
          d * 0.06,
          0.9,
          i === 2 ? gold : black,
        );
      if (k === "cpu") {
        box(-w / 2 + 2, 0, 3.2, 6, 9, 3.2, silver);
        box(-w / 2 - 1.1, 0, 3.2, 0.3, 7, 2, black);
      }
      if (k === "sensor")
        for (let x of [-11, 11]) {
          cyl(x, 0, 8, 8, 15, silver);
          cyl(x, 0, 16, 7, 0.5, black);
        }
    }
  }
}
export const flags = {
  zones: false,
  explode: false,
  section: false,
  ghost: false,
};
export function draw(layout, selected, wire, limit, start) {
  let { parts, wires, mode, cuts = [] } = layout,
    H = holes(mode),
    b = mode === "Prototype",
    warn = [],
    lengths = [];
  world.traverse((o) => {
    if (!o.userData.keep) {
      o.geometry?.dispose();
      for (let m of [o.material].flat())
        if (m) {
          m.map?.dispose();
          m.dispose();
        }
    }
  });
  world.clear();
  parent = world;
  points = {};
  r.clippingPlanes = flags.section ? [new T.Plane(new V(0, 1, 0), 0)] : [];
  let bounds = new T.Box3(),
    boxes = [],
    joints = [];
  for (let board of boards(layout)) {
    if (!H.length) break;
    parent = new T.Group();
    world.add(parent);
    parent.position.set(board.x, board.y, 0);
    let localH = holes(mode, board);
    if (b)
      label(board.id.slice(0, -1) || "B1", -35, -14.7, 0.15, 8, 2, "#304957");

    let t = b ? 8 : 1.6;
    box(0, 0, -t / 2, 83, 54, t, b ? 0xe5e7e6 : 0x94602c);
    bounds.expandByPoint(new V(board.x - 41.5, board.y - 27, -t));
    bounds.expandByPoint(new V(board.x + 41.5, board.y + 27, 0));
    if (b) {
      box(0, 0, 0.03, 81, 2, 0.06, 0xbac5cc);
      for (let sign of [-1, 1])
        for (let i of [-1, 1])
          for (let j of [16.2, 22.4])
            box(
              i * 19.7,
              sign * j,
              0.05,
              37,
              0.35,
              0.06,
              j === 16.2 ? 0x327bc1 : 0xee574d,
            );
      for (let i = -15; i <= 15; i += 5)
        label(String(i + 16), i * 2.54, 14.6, 0.12, 5, 1.9, "#354754");
    }
    if (mode === "Stripboard") {
      for (let j = -9; j <= 9; j++)
        box(0, j * 2.54, -1.65, 81, 1.8, 0.1, 0xdf8844);
      for (let [x, y] of cuts) box(x - 1.27, y, -1.73, 0.6, 2, 0.2, 0x321912);
    }
    let holesMesh = new T.InstancedMesh(
      new T.BoxGeometry(wire ? 1.85 : 1.16, wire ? 1.85 : 1.16, 0.1),
      new T.MeshBasicMaterial({ color: 0x49555b }),
      H.length,
    );
    localH.forEach(([id, x, y], i) => {
      holesMesh.setMatrixAt(
        i,
        new T.Matrix4().makeTranslation(x - board.x, y - board.y, 0.08),
      );
      points[id] = new V(x, y, 0.2);
    });
    holesMesh.userData.holes = localH;
    parent.add(holesMesh);
  }
  for (let [i, p] of parts.entries()) {
    let g = new T.Group();
    world.add(g);
    parent = g;
    g.userData.part = p.id;
    g.position.set(p.x, p.y, p.z + (flags.explode ? 10 + i * 9 : 0));
    g.rotation.z = (p.a * Math.PI) / 180;
    body(p);
    let local = new T.Box3(
      new V(-p.w / 2, -p.d / 2, 0),
      new V(p.w / 2, p.d / 2, p.h),
    );
    g.updateMatrixWorld();
    let physical = g.matrixWorld.clone().setPosition(p.x, p.y, p.z);
    let bb = local.clone().applyMatrix4(physical);
    bounds.union(bb);
    let zone = local.clone();
    zone.min.z = p.h;
    zone.max.z += p.access;
    if (p.kind === "cpu") {
      zone.min.set(-p.w / 2 - p.access, -6, 0);
      zone.max.set(-p.w / 2, 6, 8);
    }
    if (p.kind === "camera")
      zone.expandByVector(new V(p.access * 0.5, p.access * 0.5, 0));
    if (flags.zones && p.access) outline(zone, 0xd37b12);
    boxes.push({ p, bb, zone: zone.applyMatrix4(physical) });
    if (p.id === selected) outline(local.expandByScalar(0.45), 0x009e80);
    g.traverse((o) => {
      if (o.userData.external) o.traverse((c) => (c.userData.keep = true));
      if (flags.ghost && o.isMesh && !o.userData.keep) {
        o.material.transparent = true;
        o.material.opacity = 0.34;
      }
    });
    for (let [n, x, y] of terminals(p)) {
      let v = new V(x, y, g.position.z),
        a = g.worldToLocal(v.clone()),
        top = p.kind === "axial" ? p.h / 2 : 2;
      box(a.x, a.y, (top - 3) / 2, 0.55, 0.55, top + 3, silver);
      let pad = cyl(a.x, a.y, top, wire ? 1.1 : 0.86, 0.5, gold);
      pad.userData.pin = n;
      if (wire) {
        let z = p.h + 0.65;
        let dot = cyl(
          a.x,
          a.y,
          z,
          1,
          0.32,
          start === n
            ? 0xff5522
            : jumper(layout, n) === "Male"
              ? 0x0086e6
              : 0xffb832,
        );
        dot.userData.pin = n;
        cyl(a.x, a.y, z + 0.2, 0.48, 0.14, 0x252934).userData.pin = n;
      }

      points[n] = v.clone().setZ(v.z + top);
      if (!b) {
        let z = H.length ? -2 : -1;
        cyl(a.x, a.y, z, 0.95, 0.8, silver);
        joints.push([n, new V(x, y, p.z + z)]);
        points[n].z = v.z + z;
      }
    }
  }
  parent = world;
  for (let { p, bb, zone } of boxes)
    for (let q of boxes)
      if (p !== q.p) {
        if (p.id < q.p.id && bb.intersectsBox(q.bb))
          warn.push(p.id + " overlaps " + q.p.id);
        if (p.access && zone.intersectsBox(q.bb))
          warn.push(q.p.id + " blocks access to " + p.id);
      }
  for (let [i, [n, v]] of joints.entries()) {
    if (joints.slice(i + 1).some(([m, w]) => v.distanceTo(w) < 2.2))
      warn.push("Bridge risk near " + n);
    if (
      boxes.some(
        (q) =>
          q.p.id !== n.split(".")[0] &&
          q.bb.intersectsBox(
            new T.Box3(
              new V(v.x - 1.5, v.y - 1.5, v.z - 15),
              new V(v.x + 1.5, v.y + 1.5, v.z),
            ),
          ),
      )
    )
      warn.push("Solder access blocked " + n);
  }
  if (start && points[start]) {
    let v = points[start];
    cyl(v.x, v.y, v.z + 0.4, 1.23, 0.42, 0xff5522).userData.pin = start;
  }
  for (let [i, [a, c, col]] of wires.entries()) {
    let u = points[a],
      v = points[c];
    if (!u || !v) {
      lengths.push(0);
      continue;
    }
    let h = (b ? 1 : -1) * (6 + u.distanceTo(v) * 0.25 + (i % 4) * 1.5);
    let curve = new T.CubicBezierCurve3(
      u,
      u.clone().add(new V(0, 0, h)),
      v.clone().add(new V(0, 0, h)),
      v,
    );
    lengths.push(curve.getLength().toFixed(1));
    mesh(
      new T.TubeGeometry(curve, 32, 0.44, 8),
      col ||
        [0xe75644, 0x283950, 0x2681cb, 0xe99d11, 0x8244ba, 0x009b78][i % 6],
      0,
      0,
      0,
    );
  }
  let s = bounds.getSize(new V());
  center = bounds.getCenter(new V());
  size = Math.max(90, s.length() * 1.16);
  if (s.x > limit[0] || s.y > limit[1] || s.z > limit[2])
    warn.push("Exceeds target envelope");
  if (flags.zones)
    outline(
      new T.Box3().setFromCenterAndSize(center, new V(...limit)),
      0x498fd5,
    );
  render();
  return {
    warn,
    lengths,
    dimensions: s
      .toArray()
      .map((n) => n.toFixed(1))
      .join(" × "),
  };
}
const ray = new T.Raycaster();
export function interact(pick, drag, end, hover) {
  let down = false;
  function cast(e) {
    let b = r.domElement.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - b.left)) / b.width - 1,
        1 - (2 * (e.clientY - b.top)) / b.height,
      ),
      cam,
    );
    let hits = ray.intersectObject(world, true);
    let hit =
      hits.find((h) => h.object.userData.pin) ||
      hits.find((h) => h.object.isMesh && !h.object.geometry.isTubeGeometry);
    let o = hit?.object,
      pin = o?.userData.pin || o?.userData.holes?.[hit.instanceId]?.[0];
    while (o && !o.userData.part) o = o.parent;
    return [o?.userData.part, pin];
  }
  function pos() {
    return ray.ray.intersectPlane(new T.Plane(new V(0, 0, 1), 0), new V());
  }
  r.domElement.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button) return;
      let [id, pin] = cast(e);
      if (pick(id, pin, pos())) {
        controls.enabled = false;
        down = true;
        r.domElement.setPointerCapture(e.pointerId);
      }
    },
    true,
  );
  r.domElement.onpointermove = (e) => {
    let [id, pin] = cast(e);
    if (down) drag(pos());
    else hover(id, pin);
  };
  window.addEventListener("pointerup", () => {
    if (down) end();
    down = false;
    controls.enabled = true;
  });
}
