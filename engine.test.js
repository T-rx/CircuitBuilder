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
