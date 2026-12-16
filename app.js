import {
  category,
  boards,
  jumper,
  lib,
  make,
  nets,
  suggest,
  terminals,
} from "./engine.js";
import { draw, face, flags, interact, restore } from "./scene.js";
const $ = (s) => document.querySelector("#" + s),
  click = (id, f) => ($(id).onclick = f),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;"),
  json = JSON.stringify,
  clone = structuredClone;
let demo = {
  Prototype: {
    mode: "Prototype",
    parts: [
      make("x", "U1", -20.32),
      make("wheel", "E1", 20.32),
      make("button", "B1", 1.27, -10.16),
      make("ep", "D1", 0, 47),
    ],
    wires: [
      ["U1.3V3", "D1.VCC"],
      ["U1.GND", "D1.GND"],
      ["U1.D10", "D1.DIN"],
      ["U1.D8", "D1.CLK"],
      ["U1.D0", "D1.CS"],
      ["U1.D6", "D1.DC"],
      ["U1.D3", "D1.RST"],
      ["U1.D4", "D1.BUSY"],
      ["E1.A", "U1.D5"],
      ["E1.B", "U1.D1"],
      ["E1.C", "U1.GND"],
    ],
  },
  limit: [120, 100, 40],
  custom: {},
  next: 1,
};
let db = JSON.parse(localStorage.project || "null") || clone(demo),
  mode = "Prototype",
  selected = "U1",
  wire = false,
  start = null,
  diagram = false,
  undo = [],
  redo = [],
  drag,
  stats,
  result,
  keys = JSON.parse(localStorage.bindings || "null") || {
    move: "m",
    wire: "w",
    rotate: "r",
    fit: "f",
    remove: "Delete",
  };
const current = () => db[mode],
  part = () => current().parts.find((p) => p.id === selected),
  net = (l) => nets(l.parts, l.wires, l.mode, l.cuts, l.boards),
  proto = () => net(db.Prototype).groups;
function modal(title, html) {
  document.querySelector("section").innerHTML = "<h2>" + title + "</h2>" + html;
  document.querySelector("dialog").showModal();
}
const close = () => document.querySelector("dialog").close();
function remember() {
  undo.push(json(db));
  if (undo.length > 50) undo.shift();
  redo = [];
}
function edit(f) {
  remember();
  f();
  refresh();
}
function back(from, to) {
  if (from.length) {
    to.push(json(db));
    db = JSON.parse(from.pop());
    if (!current()) mode = "Prototype";
    start = null;
    library();
    refresh();
  }
}
click("undo", () => back(undo, redo));
click("redo", () => back(redo, undo));
let filter = "";
$("custom").insertAdjacentHTML(
  "beforebegin",
  '<button id="addBoard" class="wide primary">＋ Breadboard</button><select id="category" class="wide"></select>',
);
$("category").onchange = (e) => {
  filter = e.target.value;
  library();
};
click("addBoard", () => {
  if (mode !== "Prototype" || diagram)
    return modal("Prototype only", "Switch to Prototype to add a breadboard.");
  edit(() => {
    let l = current();
    l.boards ??= [];
    let i = 2;
    while (l.boards.some((b) => b.id === "B" + i + ":")) i++;
    let x = 0,
      y = 0;
    while (boards(l).some((b) => b.x === x && b.y === y)) {
      x += 91.44;
      if (x > 183) {
        x = 0;
        y -= 63.5;
      }
    }
    l.boards.push({ x, y, id: "B" + i + ":" });
  });
  fit();
});
function library() {
  Object.assign(lib, db.custom);
  let parts = Object.values(lib).filter(
    (p) => !p.key.startsWith("custom") || db.custom[p.key],
  );
  let cats = [
    "Microcontrollers",
    "Displays & LEDs",
    "Controls",
    "Discrete parts",
    "Power & ports",
    "Sensors & modules",
    "Outputs & drivers",
    "Custom",
  ];
  $("category").innerHTML =
    '<option value="">All categories</option>' +
    cats
      .map(
        (c) =>
          "<option " +
          (filter === c ? "selected" : "") +
          ">" +
          esc(c) +
          "</option>",
      )
      .join("");
  let list = $("list");
  list.replaceChildren();
  for (let c of cats) {
    if (filter && filter !== c) continue;
    let matches = parts
      .filter(
        (p) =>
          category(p) === c &&
          (p.name + " " + c + " " + p.pins.flat().join(" "))
            .toLowerCase()
            .includes($("search").value.toLowerCase()),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
    if (!matches.length) continue;
    let section = document.createElement("details");
    section.open = true;
    section.innerHTML =
      '<summary style="cursor:pointer;margin:14px 0 5px;color:#46717b;font-weight:600">' +
      esc(c) +
      " · " +
      matches.length +
      "</summary>";
    list.append(section);
    for (let p of matches) {
      let el = document.createElement("button");
      el.className = "item";
      el.innerHTML =
        '<i class="chip ' +
        esc(p.kind) +
        '"></i><span>' +
        esc(p.name) +
        "<small>" +
        [p.w, p.d, p.h].map(Number).join(" × ") +
        " mm</small></span>";
      section.append(el);
      el.onclick = () => {
        if (mode !== "Prototype" || diagram)
          return modal(
            "Edit the prototype",
            "Add components in Prototype, then update the assembly.",
          );
        edit(() => {
          selected = "P" + db.next++;
          let q = make(p.key, selected, 0, 7.62);
          for (let [i, k] of ["x", "y"].entries()) {
            if (
              k === "y" &&
              q.pins.some((t) => t[2] > 0) &&
              q.pins.some((t) => t[2] < 0)
            )
              q.y = 0;
            let v = terminals(q)[0][i + 1];
            q[k] += Math.round(v / 2.54) * 2.54 - v;
          }
          current().parts.push(q);
          wire = false;
          start = null;
        });
      };
    }
  }
  if (!list.children.length) list.textContent = "No matching parts";
}
function migrate(data) {
  for (let l of Object.values(data))
    if (Array.isArray(l?.parts))
      for (let p of l.parts) {
        if (
          (p.kind === "screen" && !p.key.startsWith("custom")) ||
          ["np", "s8"].includes(p.key)
        )
          p.pins = clone(lib[p.key].pins);
      }
  return data;
}
migrate(db);
$("search").oninput = library;
function tool(w) {
  wire = w;
  start = null;
  refresh();
}
click("wire", () => tool(true));
click("move", () => tool(false));
function connect(pin) {
  if (!pin) return;
  if (start && start !== pin) {
    edit(() => {
      if (
        !current().wires.some(
          ([a, b]) => (a === start && b === pin) || (a === pin && b === start),
        )
      )
        current().wires.push([start, pin, $("color").value]);
      start = null;
    });
  } else {
    start = start ? null : pin;
    refresh();
  }
}
function redraw() {
  stats = draw(current(), selected, wire, db.limit, start);
}
function fit() {
  face($("face").value);
}
click("fit", fit);
$("face").onchange = fit;
click("proj", () => {
  $("proj").textContent = face($("face").value, true) ? "Perspective" : "Ortho";
});
function remove() {
  if (!part() || mode !== "Prototype") return;
  edit(() => {
    let l = current();
    l.parts = l.parts.filter((p) => p.id !== selected);
    l.wires = l.wires.filter(
      (w) => !w.slice(0, 2).some((a) => a.startsWith(selected + ".")),
    );
    selected = null;
    start = null;
  });
}
click("rotate", () => {
  if (part()) edit(() => (part().a = (part().a + 90) % 360));
});
function fields(names, obj, prefix = "") {
  return (
    "<div class=line>" +
    names
      .map(
        (n) =>
          "<label>" +
          n.toUpperCase() +
          '<input type=number step=any id="' +
          prefix +
          n +
          '" value="' +
          Number(obj[n]).toFixed(2) +
          '"></label>',
      )
      .join("") +
    "</div>"
  );
}
function bind(names, obj, prefix = "") {
  for (let n of names)
    $(prefix + n).onchange = (e) => edit(() => (obj[n] = +e.target.value));
}
function change(m, reset = false) {
  diagram = m === "Connections";
  if (!diagram) {
    mode = m;
    start = null;
    if (!current() || reset)
      edit(
        () => (db[m] = suggest(db.Prototype.parts, proto(), m, db.limit[0])),
      );
  }
  refresh();
  if (!diagram) fit();
}
function refresh() {
  let l = current(),
    p = part(),
    groups = proto(),
    stale = mode !== "Prototype" && l.source !== json(groups);
  result = net(l);
  redraw();
  let warnings = [...stats.warn, ...result.warn];
  if (mode !== "Prototype" && json(result.groups) !== l.source)
    warnings.unshift("Assembly connections differ from target");
  $("modes").innerHTML = [
    "Prototype",
    "Connections",
    "Perfboard",
    "Stripboard",
    "Direct",
  ]
    .map(
      (m) =>
        '<button class="' +
        (m === (diagram ? "Connections" : mode) ? "on" : "") +
        '">' +
        m +
        "</button>",
    )
    .join("");
  for (let b of $("modes").children) b.onclick = () => change(b.textContent);
  $("map").hidden = !diagram;
  if (diagram)
    $("map").innerHTML =
      "<h2>" +
      mode +
      " · Connection diagram</h2><p>Each row is one electrically continuous net.</p>" +
      result.groups
        .map(
          (g, i) =>
            '<div class=line style="margin:14px 0"><small>N' +
            (i + 1) +
            "</small>" +
            g
              .map(
                (n) =>
                  '<b style="padding:9px;border:1px solid #84baa9;background:white;border-radius:6px">' +
                  esc(n) +
                  "</b>",
              )
              .join(
                '<span style="background:#00836b;height:2px;min-width:24px"></span>',
              ) +
            (g.length === 1 ? " open" : "") +
            "</div>",
        )
        .join("");
  $("move").classList.toggle("on", !wire);
  $("wire").classList.toggle("on", wire);
  $("undo").disabled = !undo.length;
  $("redo").disabled = !redo.length;
  $("hint").textContent = wire
    ? start
      ? start + " · " + jumper(l, start) + " end → choose destination"
      : "Choose a pin or hole"
    : "";
  $("info").textContent =
    l.parts.length +
    " parts · " +
    l.wires.length +
    " wires · " +
    stats.dimensions +
    " mm";
  $("status").textContent =
    "Local autosave · Drag part to move · Drag background to orbit";
  try {
    localStorage.project = json(db);
  } catch {
    $("status").textContent = "Autosave full — save a copy";
  }
  let names = [
    "z",
    "a",
    "access",
    "price",
    ...(p?.kind === "axial" ? ["span"] : []),
  ];
  $("right").innerHTML =
    (mode === "Prototype"
      ? Object.values(db).some((x) => x?.source && x.source !== json(groups))
        ? "<div class=warn>Assembly update pending</div>"
        : ""
      : (stale
          ? '<div class=warn>Prototype changed</div><button id=sync class="primary wide">Update connections</button>'
          : "") + "<button id=auto class=wide>Suggest layout again</button>") +
    '<h3>Inspector</h3><select class=wide id=part><option value="">Select a part</option>' +
    l.parts
      .map(
        (q) =>
          "<option " +
          (q === p ? "selected" : "") +
          ' value="' +
          esc(q.id) +
          '">' +
          esc(q.id + " · " + q.name) +
          "</option>",
      )
      .join("") +
    "</select>" +
    (p
      ? "<small>Position in mm · A in degrees</small>" +
        fields(["x", "y", "z"], p) +
        fields(names.slice(1, 4), p) +
        (p.kind === "axial" ? fields(["span"], p) : "") +
        "<div class=line><button id=ccw class=wide>↶ −90°</button><button id=cw class=wide>↷ +90°</button></div><h3>Terminals</h3>" +
        p.pins
          .map(([n]) => "<button class=pin>" + esc(n) + "</button>")
          .join("") +
        (mode === "Prototype"
          ? "<div class=line><button class=wide id=duplicate>Duplicate</button><button id=remove class=wide>Remove</button></div>"
          : "")
      : "") +
    "<hr><button class=wide id=report>Parts & assembly guide</button><h3>Target size · mm</h3>" +
    fields(["0", "1", "2"], db.limit, "lim")
      .replace(">0<", ">X<")
      .replace(">1<", ">Y<")
      .replace(">2<", ">Z<") +
    "<h3>Checks · " +
    warnings.length +
    "</h3><small>Approximate fit and connectivity only</small>" +
    warnings.map((w) => "<div class=warn>" + esc(w) + "</div>").join("") +
    "<h3>Wires</h3>" +
    l.wires
      .map(
        ([a, b], i) =>
          '<p><button class="del close">×</button>' +
          esc(a + " → " + b) +
          "<br><small>" +
          jumper(l, a) +
          " → " +
          jumper(l, b) +
          " · " +
          stats.lengths[i] +
          " mm</small></p>",
      )
      .join("");
  if (mode === "Prototype" && l.boards?.length) {
    $("right").insertAdjacentHTML(
      "afterbegin",
      "<h3>Breadboards · " +
        boards(l).length +
        "</h3>" +
        l.boards
          .map(
            (b, i) =>
              "<div class=line><span>" +
              esc(b.id.slice(0, -1)) +
              '</span><button id="focus' +
              i +
              '">Place here</button><button id="drop' +
              i +
              '">Remove</button></div>',
          )
          .join("") +
        "<hr>",
    );
    l.boards.forEach((board, i) => {
      click("focus" + i, () => {
        if (!p)
          return modal(
            "Select a part",
            "Select a part in the inspector first.",
          );
        edit(() => {
          let t = terminals(p)[0],
            u = t[1] - p.x,
            v = t[2] - p.y;
          p.x = board.x + Math.round(u / 2.54) * 2.54 - u;
          p.y =
            board.y +
            (Math.abs(v) < 0.1 ? 5.08 : 0) +
            Math.round(v / 2.54) * 2.54 -
            v;
        });
      });
      click("drop" + i, () => {
        edit(() => {
          l.boards.splice(i, 1);
          l.wires = l.wires.filter(
            (w) => !w.slice(0, 2).some((n) => n.startsWith("@" + board.id)),
          );
          start = null;
        });
        fit();
      });
    });
  }
  $("part").onchange = (e) => {
    selected = e.target.value;
    refresh();
  };
  if (p) {
    bind(["x", "y", ...names], p);
    click("cw", () => $("rotate").click());
    click("ccw", () => edit(() => (p.a = (p.a + 270) % 360)));
    if ($("duplicate"))
      click("duplicate", () =>
        edit(() => {
          let copy = clone(p);
          copy.id = selected = "P" + db.next++;
          copy.x += Math.ceil((Math.max(p.w, p.d) + 2) / 2.54) * 2.54;
          l.parts.push(copy);
          wire = false;
          start = null;
        }),
      );
    if ($("remove")) click("remove", remove);
    for (let b of document.querySelectorAll(".pin"))
      b.onclick = () => {
        wire = true;
        connect(p.id + "." + b.textContent);
      };
  }
  bind(["0", "1", "2"], db.limit, "lim");
  document
    .querySelectorAll(".del")
    .forEach((b, i) => (b.onclick = () => edit(() => l.wires.splice(i, 1))));
  if ($("auto")) click("auto", () => change(mode, true));
  if ($("sync"))
    click("sync", () =>
      edit(() => {
        let next = suggest(db.Prototype.parts, groups, mode, db.limit[0]);
        next.parts = next.parts.map(
          (q) => l.parts.find((o) => o.id === q.id) || q,
        );
        db[mode] = next;
        start = null;
      }),
    );
  $("report").onclick = () =>
    modal(
      "Parts & assembly guide",
      "<p>Estimated CAD $" +
        l.parts.reduce((s, q) => s + q.price, 0).toFixed(2) +
        " · Wire " +
        stats.lengths.reduce((s, n) => s + Number(n), 0).toFixed(1) +
        " mm before slack</p><ol>" +
        (l.cuts || [])
          .map(
            ([x, y]) =>
              "<li>Isolate strip just before X " +
              x.toFixed(2) +
              " at Y " +
              y.toFixed(2) +
              "</li>",
          )
          .join("") +
        l.parts
          .map(
            (q) =>
              "<li>Place " +
              esc(q.id + " " + q.name) +
              " at " +
              [q.x, q.y, q.z].map((n) => n.toFixed(2)).join(", ") +
              " mm · $" +
              q.price +
              "</li>",
          )
          .join("") +
        l.wires
          .map(
            ([a, b], i) =>
              "<li>" +
              esc(a + " → " + b) +
              " · " +
              jumper(l, a) +
              " → " +
              jumper(l, b) +
              " · " +
              stats.lengths[i] +
              " mm</li>",
          )
          .join("") +
        "</ol>Verify dimensions, polarity, cuts and continuity independently before assembly.",
    );
}
interact(
  (id, pin, pos) => {
    if (wire) {
      if (id) selected = id;
      if (id && !pin) refresh();
      connect(pin);
      return !!pin;
    }
    if (!id || !pos) return false;
    selected = id;
    drag = { pos, x: part().x, y: part().y };
    refresh();
    return true;
  },
  (pos) => {
    if (!pos || !drag) return;
    if (!drag.saved) {
      remember();
      drag.saved = true;
    }
    let p = part(),
      s = parseFloat($("snap").value) || 0.01;
    for (let [i, k] of ["x", "y"].entries()) {
      let offset = s === 2.54 ? terminals(p)[0][i + 1] - p[k] : 0;
      p[k] = +(
        Math.round((drag[k] + pos[k] - drag.pos[k] + offset) / s) * s -
        offset
      ).toFixed(3);
    }
    redraw();
  },
  () => {
    drag = null;
    refresh();
  },
  (id, pin) => {
    $("hint").textContent =
      [start, pin || id].filter(Boolean).join(" → ") ||
      (wire ? "Pick a pin or hole" : "");
  },
);
click("view", () => {
  modal(
    "Display options",
    Object.keys(flags)
      .map(
        (k) =>
          '<button id="v' +
          k +
          '" class="' +
          (flags[k] ? "on" : "") +
          '">' +
          k +
          "</button>",
      )
      .join("") +
      "<p>Zones show access and target size. Section cuts at Y = 0. Explode and ghost are visual aids.</p>",
  );
  for (let k in flags)
    click("v" + k, () => {
      flags[k] = !flags[k];
      close();
      refresh();
    });
});
click("help", () => {
  modal(
    "Controls",
    "<p>Drag background to orbit, right drag to pan, scroll to zoom. Choose Wire and click two pins or holes. Gold targets take female jumper ends, blue sockets and breadboard holes take male ends. Ctrl / Cmd + D duplicates without wires. Inspector terminal buttons reach hidden pins. Escape cancels. Ctrl / Cmd + Z undoes. Shift adds redo.</p><p>Prototype is the source. Open an assembly tab to suggest placement. Update replaces wiring and retains existing positions. Save copies for separate revisions.</p>" +
      Object.keys(keys)
        .map(
          (k) =>
            "<label>" +
            k +
            '<input id="key' +
            k +
            '" value="' +
            esc(keys[k]) +
            '"></label>',
        )
        .join(""),
  );
  for (let k in keys)
    $("key" + k).onkeydown = (e) => {
      e.preventDefault();
      e.target.value = keys[k] = e.key;
      localStorage.bindings = json(keys);
    };
});
window.onkeydown = (e) => {
  if (
    document.querySelector("dialog").open ||
    /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)
  )
    return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
    e.preventDefault();
    $("duplicate")?.click();
    return;
  }
  if (e.key === "Escape") tool(false);
  else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z")
    $(e.shiftKey ? "redo" : "undo").click();
  else for (let k in keys) if (keys[k] === e.key) $(k)?.click();
};
click("save", () => {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([json(db)], { type: "application/json" }),
  );
  a.download = "CircuitBuilder-" + Date.now() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
});
function reset(data) {
  remember();
  db = migrate(data);
  mode = "Prototype";
  selected = null;
  start = null;
  diagram = false;
  library();
  refresh();
  fit();
}
click("newp", () => {
  modal(
    "Start a project",
    "<button id=blank>Blank prototype</button> <button id=demo>ESP32 demo</button>",
  );
  click("blank", () => {
    close();
    reset({
      ...clone(demo),
      Prototype: { mode: "Prototype", parts: [], wires: [] },
      custom: db.custom,
    });
  });
  click("demo", () => {
    close();
    reset({ ...clone(demo), custom: db.custom });
  });
});
click("openp", () => $("file").click());
$("file").onchange = async (e) => {
  try {
    let data = JSON.parse(await e.target.files[0].text());
    for (let q of Object.values(data.custom)) await restore(q);
    net(data.Prototype);
    reset(data);
  } catch {
    modal("Could not open project", "Choose a CircuitBuilder JSON copy.");
  }
  e.target.value = "";
};
click("custom", () => {
  modal(
    "Define a part",
    '<label>Name<input id=name value="Custom module"></label>' +
      fields(["w", "d", "h", "access"], { w: 15, d: 10, h: 5, access: 5 }) +
      '<label>Name X Y [male/female/pad] · mm from centre<textarea id=pins>VCC -2.54 0\nGND 0 0\nOUT 2.54 0</textarea></label><p>Optional model · scaled to dimensions above</p><input type=file id=model accept=".stl,.obj,.glb"><button class=primary id=create>Add to library</button><p id=err></p>',
  );
  click("create", async () => {
    try {
      let key = "custom" + Date.now(),
        q = {
          key,
          name: $("name").value,
          kind: "pcb",
          pins: $("pins")
            .value.trim()
            .split("\n")
            .map((r) => {
              let [n, x, y, type = "male"] = r.trim().split(/\s+/);
              if (!/^[\w+-]+$/.test(n) || !isFinite(x) || !isFinite(y))
                throw Error("Check pin rows");
              if (!["male", "female", "pad"].includes(type))
                throw Error("Use male, female or pad");
              return [n, +x, +y, type];
            }),
        };
      for (let k of ["w", "d", "h", "access"]) {
        q[k] = +$(k).value;
        if (q[k] < (k === "access" ? 0 : 0.01)) throw Error("Check dimensions");
      }
      if (new Set(q.pins.map((t) => t[0])).size !== q.pins.length)
        throw Error("Use unique pin names");
      let f = $("model").files[0];
      if (f) {
        q.filename = f.name;
        q.model = await new Promise((ok, no) => {
          let r = new FileReader();
          r.onload = () => ok(r.result);
          r.onerror = no;
          r.readAsDataURL(f);
        });
        await restore(q);
      }
      edit(() => (db.custom[key] = q));
      close();
      filter = "Custom";
      $("search").value = q.name;
      library();
    } catch (e) {
      $("err").textContent = e.message;
    }
  });
});
async function init() {
  for (let p of Object.values(db.custom)) await restore(p);
  library();
  refresh();
  fit();
}
init();
