export const pitch = 2.54;
export const lib = {};
const range = (n) => Array.from({ length: n }, (_, i) => i);
function part(key, name, w, d, h, labels, kind = "pcb", access = 0) {
  const pins = labels
    .split(" ")
    .map((n, i, a) => [n, (i - (a.length - 1) / 2) * pitch, 0]);
  return (lib[key] = { key, name, w, d, h, pins, kind, access });
}
let x = part(
  "x",
  "XIAO ESP32S3 Sense",
  21,
  17.8,
  8,
  "D0 D1 D2 D3 D4 D5 D6 5V GND 3V3 D10 D9 D8 D7",
  "cpu",
  14,
);
x.pins.forEach((p, i) => {
  p[1] = ((i % 7) - 3) * pitch;
  p[2] = (i < 7 ? -3 : 3) * pitch;
});
part(
  "ep",
  "Waveshare 12956 · e-Paper",
  65,
  30.2,
  5,
  "VCC GND DIN CLK CS DC RST BUSY",
  "screen",
  15,
).pins.forEach((p) => (p[2] = -13));
part("wheel", "Bourns PEC11R", 12.5, 13, 20, "A C B S1 S2", "wheel", 12).pins =
  [
    ["A", -2.54, -5.08],
    ["C", 0, -5.08],
    ["B", 2.54, -5.08],
    ["S1", -2.54, 5.08],
    ["S2", 2.54, 5.08],
  ];
part("bat", "LiPo · 503040", 40, 30, 5, "BAT+ BAT-", "cell", 3);
part("button", "Tactile button", 6, 6, 5, "1 2", "button", 12);
part("switch", "Slide switch", 12, 5, 7, "A COM B", "switch", 10);
part("led", "LED · 5 mm", 5, 5, 9, "A K", "led", 4);
part("r", "Resistor · 470 Ω", 6.3, 2.5, 3, "1 2", "axial");
part("r2", "Resistor · 10 kΩ", 6.3, 2.5, 3, "1 2", "axial");
part("di", "1N4007-G", 5.2, 2.7, 3, "A K", "axial");
part("np", "PN2222ABU", 5, 4, 5, "E B C", "black");
part("s8", "S8050", 5, 4, 5, "E B C", "black");
part("bz", "Active buzzer", 12, 12, 9, "+ -", "round", 6);
part("cam", "Camera module", 20, 20, 8, "FPC", "camera", 30);
let m = part("mega", "Arduino Mega 2560", 101.6, 53.4, 15, "", "cpu", 15);
m.pins = [
  ...range(22).map((i) => ["D" + i, (12 - i) * pitch, 22.86]),
  ...range(32).map((i) => [
    "D" + (22 + i),
    45.72 + (i % 2) * pitch,
    (8 - Math.floor(i / 2)) * pitch,
  ]),
  ...range(16).map((i) => ["A" + i, (i - 1) * pitch, -22.86]),
  ...["GND", "5V", "3V3", "VIN", "RESET"].map((n, i) => [
    n,
    (-4 - i) * pitch,
    -22.86,
  ]),
];
for (let line of `HC-SR04|45 20 16|VCC TRIG ECHO GND|sensor
28BYJ-48 stepper|28 28 29|1 2 3 4 VCC|round
ULN2003 driver|35 32 12|IN1 IN2 IN3 IN4 VCC GND
SG90 servo|23 12 29|GND VCC PWM|wheel
Fan motor|24 24 32|+ -|round
Joystick|34 26 32|GND VCC X Y SW|wheel
Sound sensor|36 15 12|AO GND VCC DO
Laser module|18 15 12|S VCC GND
IR receiver|10 6 10|OUT GND VCC|black
DHT11|16 12 7|VCC DATA NC GND
Water level|62 20 6|S + -
ADXL345|21 16 4|VCC GND CS INT1 INT2 SDO SDA SCL
Flame sensor|35 15 10|AO GND VCC DO
Tilt sensor|6 6 11|1 2|round
Thermistor|5 4 6|1 2|black
Photoresistor|5 5 3|1 2|round
8×8 matrix|32 32 8|1 2 3 4 5 6 7 8|screen
7-segment|13 19 8|a b c d e f g dp COM|screen
4-digit display|50 19 8|a b c d e f g dp D1 D2 D3 D4|screen
LCD1602|80 36 13|VSS VDD VO RS RW E D0 D1 D2 D3 D4 D5 D6 D7 A K|screen
4×4 keypad|70 77 3|R1 R2 R3 R4 C1 C2 C3 C4|screen
10k potentiometer|16 16 22|A W B|wheel
DS3231|38 22 12|SCL SDA VCC GND
RC522|60 40 8|SDA SCK MOSI MISO IRQ GND RST 3V3
Relay module|43 17 18|IN VCC GND NO COM NC
Power supply module|53 35 14|VIN GND 5V 3V3
Passive buzzer|12 12 9|+ -|round
Microphone|16 14 4|VCC GND CLK DATA
USB-C breakout|15 14 5|VBUS GND D+ D-
IR remote|86 40 7|IR|black`.split("\n")) {
  let [n, s, l, k] = line.split("|");
  part(
    "kit" + Object.keys(lib).length,
    n,
    ...s.split(" ").map(Number),
    l,
    k,
    k ? 10 : 0,
  );
}
export function make(key, id, x = 0, y = 0) {
  return {
    ...structuredClone(lib[key]),
    id,
    x,
    y,
    z: 0,
    a: 0,
    span: 10.16,
    price: 0,
  };
}
export function terminals(p) {
  let a = (p.a * Math.PI) / 180;
  return p.pins.map(([n, u, v], i) => {
    if (p.kind === "axial") u = (i - 0.5) * p.span;
    return [
      p.id + "." + n,
      p.x + u * Math.cos(a) - v * Math.sin(a),
      p.y + v * Math.cos(a) + u * Math.sin(a),
      p.z,
    ];
  });
}
export function holes(mode, board = { x: 0, y: 0, id: "" }) {
  let h = [];
  if (mode === "Direct") return h;
  for (let i = -15; i <= 15; i++)
    for (let j = -9; j <= 9; j++) {
      let b = mode === "Prototype",
        r = Math.abs(j);
      if (b && (!j || r === 6 || r === 9)) continue;
      h.push([
        "@" + board.id + i + "," + j,
        board.x + i * pitch,
        board.y + j * pitch,
        board.id +
          (b
            ? r < 6
              ? "col" + i + "/" + Math.sign(j)
              : "rail" + j + "/" + (i < 0)
            : mode === "Stripboard"
              ? "strip" + j
              : "pad" + i + "/" + j),
      ]);
    }
  return h;
}
export function nets(parts, wires, mode = "Prototype", cuts = [], extra = []) {
  let map = new Map(),
    warn = [],
    used = new Set(),
    all = parts.flatMap(terminals),
    B = boards({ mode, boards: extra }),
    H = B.flatMap((b) => holes(mode, b));
  function root(x) {
    if (!map.has(x)) map.set(x, x);
    while (map.get(x) !== x) x = map.get(x);
    return x;
  }
  function join(a, b) {
    map.set(root(a), root(b));
  }
  for (let [id, x, y, g] of H)
    join(
      id,
      g +
        (mode === "Stripboard"
          ? "/" + cuts.filter((c) => c[1] === y && c[0] <= x).length
          : ""),
    );
  for (let [id, x, y, z] of all) {
    let hole = H.find((h) => Math.hypot(h[1] - x, h[2] - y) < 0.16);
    if (hole && Math.abs(z) < 0.1) {
      if (used.has(hole[0])) warn.push("Shared hole " + hole[0]);
      used.add(hole[0]);
      join(id, hole[0]);
    } else if (
      H.length &&
      z === 0 &&
      (mode !== "Prototype" ||
        B.some((b) => Math.abs(x - b.x) < 41 && Math.abs(y - b.y) < 26))
    )
      warn.push(id + " off grid");
  }
  for (let p of parts)
    if (p.name === "7-segment" && p.pins.some((t) => t[0] === "COM2"))
      join(p.id + ".COM", p.id + ".COM2");
  for (let [a, b] of wires) {
    join(a, b);
    for (let k of [a, b])
      if (k.startsWith("@")) {
        if (used.has(k)) warn.push("Shared hole " + k);
        used.add(k);
      }
  }
  let groups = Object.values(
    Object.groupBy(
      all.map((t) => t[0]),
      root,
    ),
  )
    .map((g) => g.sort())
    .sort();
  for (let g of groups) {
    let names = g.map((x) => x.split(".")[1]);
    if (
      names.some((n) => ["GND", "BAT-", "VSS", "-"].includes(n)) &&
      names.some((n) => ["5V", "3V3", "BAT+", "VCC", "+", "VDD"].includes(n))
    )
      warn.push("Power conflict " + g.join(" "));
    if (
      names.includes("5V") &&
      (names.includes("3V3") ||
        parts.some(
          (p) => p.key === "x" && g.some((n) => n.startsWith(p.id + ".D")),
        ))
    )
      warn.push("Voltage conflict " + g.join(" "));
    if (g.length === 1 && /\.(VCC|GND|VDD|VSS)$/.test(g[0]))
      warn.push("Open " + g[0]);
    for (let p of parts)
      if (
        ["led", "di"].includes(p.key) &&
        ((g.includes(p.id + ".K") &&
          names.some((n) => ["3V3", "5V", "BAT+"].includes(n))) ||
          (g.includes(p.id + ".A") && names.includes("GND")))
      )
        warn.push("Check polarity " + p.id);
  }
  return { groups, warn };
}
export function suggest(parts, groups, mode, width) {
  let ps = structuredClone(parts),
    x = -14,
    y = 8,
    row = 0;
  for (let p of ps.sort((a, b) => b.d - a.d)) {
    let w = Math.ceil(p.w / pitch),
      d = Math.ceil(p.d / pitch);
    if (x > -14 && x + w > Math.min(15, width / pitch - 14)) {
      x = -14;
      y -= row + 1;
      row = 0;
    }
    p.x = (x + Math.floor(w / 2)) * pitch;
    p.y = (y - Math.floor(d / 2)) * pitch;
    p.a = 0;
    p.z = 0;
    if (mode === "Direct") {
      p.x += Math.max(0, 76 - width) / 2;
    }
    x += w + 2;
    row = Math.max(row, d);
  }
  let wires = groups.flatMap((g) => g.slice(1).map((b, i) => [g[i], b]));
  let cuts = [];
  if (mode === "Stripboard") {
    let ts = ps.flatMap(terminals);
    for (let j = -9; j <= 9; j++) {
      let last;
      for (let [n, u, v] of ts
        .filter(
          (t) =>
            Math.abs(t[2] - j * pitch) < 0.16 &&
            Math.abs(t[1] / pitch - Math.round(t[1] / pitch)) < 0.06,
        )
        .sort((a, b) => a[1] - b[1])) {
        let g = groups.find((g) => g.includes(n));
        if (last && last !== g)
          cuts.push([Math.round(u / pitch) * pitch, j * pitch]);
        last = g;
      }
    }
  }
  return { parts: ps, wires, cuts, mode, source: JSON.stringify(groups) };
}

export function category(p) {
  if (p.key.startsWith("custom")) return "Custom";
  if (p.kind === "cpu") return "Microcontrollers";
  if (/display|segment|LCD|matrix|paper|LED/i.test(p.name))
    return "Displays & LEDs";
  if (
    /button|switch|wheel|joystick|encoder|keypad|remote|potentiometer|PEC11/i.test(
      p.name,
    )
  )
    return "Controls";
  if (/motor|servo|buzzer|stepper|relay|ULN|laser/i.test(p.name))
    return "Outputs & drivers";
  if (/LiPo|power|USB/i.test(p.name)) return "Power & ports";
  if (/resistor|diode|4007|2222|8050/i.test(p.name)) return "Discrete parts";
  return "Sensors & modules";
}
for (let p of Object.values(lib)) {
  let n = p.name;
  if (p.key === "np" || p.key === "s8") p.pins.forEach((pin) => (pin[1] /= 2));
  if (n === "7-segment")
    p.pins = "e d COM c dp b a COM2 f g"
      .split(" ")
      .map((n, i) => [n, ((i % 5) - 2) * pitch, (i < 5 ? -3 : 3) * pitch]);
  if (n === "4-digit display")
    p.pins = p.pins.map(([n], i) => [
      n,
      ((i % 6) - 2.5) * pitch,
      (i < 6 ? -3 : 3) * pitch,
    ]);
  if (n === "8×8 matrix")
    p.pins = range(16).map((i) => [
      String(i + 1),
      ((i % 8) - 3.5) * pitch,
      (i < 8 ? -4 : 4) * pitch,
    ]);
  if (n === "LCD1602" || n === "4×4 keypad")
    p.pins.forEach((pin) => (pin[2] = -p.d / 2 + 2));
  if (p.kind === "axial") p.span = 10.16;
}
export function jumper(l, n) {
  if (l.mode !== "Prototype") return "Solder";
  if (n.startsWith("@")) return "Male";
  let [id, name] = n.split("."),
    p = l.parts.find((p) => p.id === id);
  let type =
    p?.pins.find((t) => t[0] === name)?.[3] ||
    (p?.key === "mega" ? "female" : "male");
  return type === "female" ? "Male" : type === "pad" ? "Solder" : "Female";
}
export function boards(layout) {
  return [
    { x: 0, y: 0, id: "" },
    ...(layout.mode === "Prototype" ? layout.boards || [] : []),
  ];
}
