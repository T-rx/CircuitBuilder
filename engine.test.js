import test from "node:test";
import assert from "node:assert/strict";
import { make, nets, suggest } from "./engine.js";
const P = 2.54;
const parts = [make("led", "A", P / 2, P), make("led", "B", P / 2, 3 * P)];
test("Moving within terminal strip preserves nets, crossing gap disconnects", () => {
  let ps = structuredClone(parts);
  const check = () => nets(ps, []).groups;
  let g = check();
  assert.equal(g.length, 2);
  ps[1].y = 4 * P;
  assert.deepEqual(check(), g);
  ps[1].y = -P;
  assert.equal(check().length, 4);
  ps[1].y = P;
  assert.equal(nets(ps, []).warn.length, 2);
});
test("split rails need jumpers", () => {
  let w = [
    ["A.A", "@-1,7"],
    ["A.K", "@2,7"],
  ];
  assert.equal(nets(parts, w).groups.length, 2);
  assert.equal(nets(parts, [...w, ["@-2,7", "@1,7"]]).groups.length, 1);
});
for (let mode of ["Direct", "Stripboard", "Perfboard"])
  test(mode + " preserves nets", () => {
    let { groups } = nets(parts, []);
    const a = suggest(parts, groups, mode, 90);
    assert.deepEqual(nets(a.parts, a.wires, mode, a.cuts).groups, groups);
  });
test("short warning", () =>
  assert.ok(
    nets([make("x", "U")], [["U.3V3", "U.GND"]]).warn.some((w) =>
      w.includes("Power"),
    ),
  ));
import { lib, jumper, holes } from "./engine.js";
test("catalog contact centres stay inside packages except formed axial legs", () => {
  for (const p of Object.values(lib))
    for (const [, x, y] of p.pins)
      assert.ok(Math.abs(x) <= p.w / 2 && Math.abs(y) <= p.d / 2, p.name);
});
test("same columns on two boards are isolated until bridged", () => {
  const b = { id: "B2:", x: 91.44, y: 0 },
    ps = [make("led", "A", 1.27, P), make("led", "B", b.x + 1.27, P)];
  const groups = (w) => nets(ps, w, "Prototype", [], [b]).groups;
  assert.equal(groups([]).length, 4);
  assert.deepEqual(
    groups([["@0,2", "@B2:0,2"]]).find((g) => g.includes("A.A")),
    ["A.A", "B.A"],
  );
});
test("terminal gender determines mating jumper", () => {
  const l = { mode: "Prototype", parts: [make("mega", "U"), make("led", "L")] };
  assert.deepEqual(
    ["@B2:0,2", "U.D1", "L.A"].map((n) => jumper(l, n)),
    ["Male", "Male", "Female"],
  );
});
test("single digit package has ten pins and common bus", () => {
  let p = make(Object.values(lib).find((q) => q.name === "7-segment").key, "D");
  assert.equal(p.pins.length, 10);
  assert.ok(
    nets([p], []).groups.some(
      (g) => g.includes("D.COM") && g.includes("D.COM2"),
    ),
  );
});
