import {
  names,
  methods,
  selected,
  origins,
  format,
  audit,
  csv,
} from "./engine.mjs";
const $ = (s) => document.querySelector(s);
let data,
  scene = "turning",
  coefficient = "base",
  rotation = 0,
  origin = 0,
  focus = "relative-participant",
  stage = 0,
  timer = null,
  current;
const notes = new Map();
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let loadEpoch = 0;
function ready() {
  return Boolean(data && current && !$("#workspace").hidden);
}
function text(s, v) {
  $(s).textContent = v;
}
function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  text("#play", motion.matches ? "Next conversion step" : "Play conversion");
}
function key() {
  return `frame-accord-note-${scene}-${coefficient}-${rotation}`;
}
function restore() {
  if (!notes.has(key())) {
    try {
      notes.set(key(), localStorage.getItem(key()) || "");
    } catch {
      notes.set(key(), "");
    }
  }
  $("#note").value = notes.get(key());
}
function choose(update, restoreNote = true) {
  if (!ready()) return;
  stop();
  update();
  stage = 0;
  if (restoreNote) restore();
  render();
}
function buttons(id, items, value, onSelect) {
  const box = $(id);
  const previous = box.contains(document.activeElement)
    ? document.activeElement.id
    : null;
  box.replaceChildren();
  for (const item of items) {
    const b = document.createElement("button");
    b.id = `${id.slice(1)}-${item.id}`;
    b.textContent = item.label;
    b.setAttribute("aria-pressed", String(item.id === value));
    b.onclick = () => onSelect(item.id);
    box.append(b);
  }
  if (previous)
    document.getElementById(previous)?.focus({ preventScroll: true });
}
function colors() {
  const c = getComputedStyle(document.body);
  return Object.fromEntries(
    methods.map((m, i) => [
      m,
      c
        .getPropertyValue(["--world", "--canonical", "--candidate", "--ego"][i])
        .trim(),
    ]),
  );
}
function sceneFigure() {
  const s = data.config.scenes.find((s) => s.id === scene);
  const width = $("#scene").getBoundingClientRect().width;
  const cx = (s.ego[0] + s.other[0]) / 2;
  const cy = (s.ego[1] + s.other[1]) / 2;
  const extent = Math.max(
    20,
    Math.abs(s.ego[0] - s.other[0]) + 12,
    Math.abs(s.ego[1] - s.other[1]) + 12,
  );
  const scale = Math.min(width - 90, 250) / extent;
  const X = (x) => width / 2 + (x - cx) * scale;
  const Y = (y) => 145 - (y - cy) * scale;
  $("#scene").setAttribute("viewBox", `0 0 ${width} 290`);
  let svg = "";
  for (let i = 0; i <= 10; i++) {
    const x = 25 + (i * (width - 50)) / 10;
    svg += `<path class="grid" d="M${x} 20V270M25 ${20 + i * 25}H${width - 25}"/>`;
  }
  svg += `<path d="M${X(s.ego[0])} ${Y(s.ego[1])}L${X(s.other[0])} ${Y(s.other[1])}" stroke="${colors()["relative-ego"]}" stroke-dasharray="5 5" fill="none"/>`;
  [s.ego, s.other].forEach((p, i) => {
    const px = X(p[0]),
      py = Y(p[1]);
    const heading = i ? s.other_heading : s.ego_heading;
    const otherY = Y((i ? s.ego : s.other)[1]);
    const below = Math.abs(py - otherY) < 30 ? Boolean(i) : py > otherY;
    const labelY = Math.min(280, Math.max(18, py + (below ? 45 : -35)));
    svg += `<g transform="translate(${px} ${py}) rotate(${-heading})"><rect class="${i ? "other-car" : "ego-car"}" x="-23" y="-12" width="46" height="24" rx="6"/><path class="car-mark" d="m9-6 7 6-7 6"/></g><text x="${Math.min(width - 55, Math.max(10, px - 25))}" y="${labelY}" font-size="15">${i ? "Other" : "Ego"}</text>`;
  });
  $("#scene").innerHTML = svg;
  text(
    "#ego-coordinates",
    current.transformed.ego.map((v) => v.toFixed(3)).join(", "),
  );
  text(
    "#other-coordinates",
    current.transformed.other.map((v) => v.toFixed(3)).join(", "),
  );
  text(
    "#coordinate-rotation",
    `Coordinate rotation ${current.rotation_degrees}°. The physical view stays fixed.`,
  );
}
function responseFigure() {
  const rows = origins(data, scene, coefficient, rotation),
    ref = rows[0].values["canonical-ego"],
    col = colors();
  if (ref.status !== "finite") {
    $("#response").innerHTML =
      '<text x="35" y="140" font-size="20">No finite canonical reference.</text><text x="35" y="180" font-size="16">Coincident positions remain singular.</text>';
    text(
      "#chart-note",
      "All cases remain available in the exact table and exports. No finite ratio is drawn for the coincident scene.",
    );
    return;
  }
  const series = methods.map((m) => ({
      m,
      values: rows.map((r) =>
        r.values[m].status === "finite"
          ? Math.log10(r.values[m].risk / ref.risk)
          : null,
      ),
    })),
    finite = series.flatMap((s) => s.values).filter((x) => x !== null),
    low = Math.floor(Math.min(0, ...finite)) - 0.25,
    high = Math.ceil(Math.max(0, ...finite)) + 0.25,
    X = (i) => 65 + i * 58,
    Y = (v) => 280 - ((v - low) / (high - low)) * 230;
  let svg = "";
  for (let k = 0; k < 5; k++) {
    const v = low + ((high - low) * k) / 4,
      y = Y(v);
    svg += `<path class="response-grid" d="M65 ${y}H610"/><text x="55" y="${y + 5}" text-anchor="end" font-size="14">10^${v.toFixed(1)}</text>`;
  }
  svg += `<path d="M65 ${Y(0)}H610" stroke="${col["canonical-ego"]}" stroke-dasharray="3 5"/><path d="M${X(origin)} 35V285" stroke="${col[focus]}" stroke-dasharray="2 4"/>`;
  for (const { m, values } of series) {
    let prev = null;
    values.forEach((v, i) => {
      if (v === null) {
        prev = null;
        return;
      }
      if (prev !== null)
        svg += `<path d="M${X(i - 1)} ${Y(prev)}L${X(i)} ${Y(v)}" stroke="${col[m]}" fill="none" stroke-width="${m === focus ? 3.5 : 2}" ${m === "relative-participant" ? 'stroke-dasharray="5 4"' : ""}/>`;
      svg += `<circle cx="${X(i)}" cy="${Y(v)}" r="${i === origin ? 5 : 2.5}" fill="${col[m]}"/>`;
      prev = v;
    });
  }
  for (let i = 0; i < 10; i++)
    svg += `<text x="${X(i)}" y="308" text-anchor="middle" font-size="14">${i}</text>`;
  svg +=
    '<text x="65" y="342" font-size="14">Origin preset · canonical origin 0 has ratio 1</text>';
  $("#response").innerHTML = svg;
  text(
    "#chart-note",
    `${series.reduce((n, s) => n + s.values.filter((v) => v === null).length, 0)} numerical gaps among 40 values in this view. Canonical and participant-relative curves coincide; the dashed relative curve overlays the conventional control.`,
  );
}
function ratioTable() {
  const rows = origins(data, scene, coefficient, rotation);
  const ref = rows[0].values["canonical-ego"];
  $("#ratios").replaceChildren();
  for (const row of rows) {
    const tr = document.createElement("tr");
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = `${row.origin_index}: (${row.translation.join(", ")})`;
    tr.append(label);
    for (const method of methods) {
      const td = document.createElement("td");
      const value = row.values[method];
      td.textContent =
        ref.status !== "finite"
          ? "No finite reference"
          : value.status === "finite"
            ? format(value.risk / ref.risk)
            : `Gap (${value.status})`;
      tr.append(td);
    }
    $("#ratios").append(tr);
  }
}
function conversion() {
  if (!current) return;
  const labels = [
    "World-coordinate pair",
    "Ego origin + heading",
    "Same participant-relative value",
  ];
  const width = Math.max(220, $("#steps").getBoundingClientRect().width);
  const vertical = width < 800;
  const boxWidth = vertical ? width - 20 : (width - 80) / 3;
  $("#steps").setAttribute("viewBox", `0 0 ${width} ${vertical ? 325 : 140}`);
  $("#steps").innerHTML = labels
    .map((label, i) => {
      const x = vertical ? 10 : 10 + i * (boxWidth + 30);
      const y = vertical ? 10 + i * 110 : 25;
      const detail =
        i === 0
          ? "Use explicit world poses"
          : i === 1
            ? "Conventional two-stage adapter"
            : format(current.values["canonical-ego"].risk);
      const arrow =
        i >= 2
          ? ""
          : vertical
            ? `<path d="M${width / 2} ${y + 88}v19m-6-6 6 6 6-6"/>`
            : `<path d="M${x + boxWidth + 3} 67h24m-7-6 7 6-7 6"/>`;
      const center = x + boxWidth / 2;
      const narrow = boxWidth < 300;
      const lines = narrow
        ? [
            ["World-coordinate pair"],
            ["Ego origin + heading"],
            ["Same participant-", "relative value"],
          ][i]
        : [label];
      const title = lines
        .map(
          (line, j) =>
            `<tspan x="${center}" y="${y + (lines.length > 1 ? 24 + j * 19 : 34)}">${line}</tspan>`,
        )
        .join("");
      return `<rect class="${i === stage ? "lit" : ""}" x="${x}" y="${y}" width="${boxWidth}" height="85" rx="15"/><text class="${i === stage ? "lit-text" : ""}" x="${x + boxWidth / 2}" y="${y + 34}" text-anchor="middle" font-size="16">${title}</text><text class="${i === stage ? "lit-text" : ""}" x="${x + boxWidth / 2}" y="${y + (lines.length > 1 ? 68 : 60)}" text-anchor="middle" font-size="14">${detail}</text>${arrow}`;
    })
    .join("");
}
new ResizeObserver(() => {
  if (ready()) {
    sceneFigure();
    conversion();
  }
}).observe($("#steps").parentElement);
function render() {
  current = selected(data, scene, coefficient, rotation, origin);
  buttons(
    "#scenes",
    data.config.scenes.map((s) => ({
      id: s.id,
      label: s.id.replaceAll("-", " "),
    })),
    scene,
    (v) =>
      choose(() => {
        scene = v;
      }),
  );
  buttons(
    "#coefficients",
    data.config.coefficients.map((c) => ({
      id: c.id,
      label: c.id.replaceAll("-", " "),
    })),
    coefficient,
    (v) =>
      choose(() => {
        coefficient = v;
      }),
  );
  buttons(
    "#rotations",
    data.config.rotations_degrees.map((v, i) => ({ id: i, label: `${v}°` })),
    rotation,
    (v) =>
      choose(() => {
        rotation = v;
      }),
  );
  buttons(
    "#origins",
    data.config.translations.map((t, i) => ({
      id: i,
      label: `${i}: (${t.join(", ")})`,
    })),
    origin,
    (v) =>
      choose(() => {
        origin = v;
      }, false),
  );
  buttons(
    "#focus",
    methods.map((m) => ({ id: m, label: names[m] })),
    focus,
    (v) =>
      choose(() => {
        focus = v;
      }, false),
  );
  for (const b of $("#focus").children)
    b.style.borderColor =
      colors()[methods[Array.from($("#focus").children).indexOf(b)]];
  text(
    "#coefficient-values",
    `c0…c4 = ${data.config.coefficients.find((c) => c.id === coefficient).c.join(", ")}. Positive authored constants, not calibrated.`,
  );
  text("#status", `Verified ${current.id}. Saved authored coordinate audit.`);
  $("#values").replaceChildren();
  for (const m of methods) {
    const tr = document.createElement("tr");
    if (m === focus) tr.classList.add("focused");
    for (const value of [
      names[m],
      format(current.values[m].ds),
      format(current.values[m].dl),
      format(current.values[m].risk),
      current.values[m].status,
    ]) {
      const td = document.createElement("td");
      td.textContent = value;
      tr.append(td);
    }
    if (current.values[m].status !== "finite")
      tr.classList.add("status-numerical");
    $("#values").append(tr);
  }
  text(
    "#agreement",
    current.values["canonical-ego"].status === "singular"
      ? "Both the canonical conversion and participant-relative adapter are singular. No finite magnitude is defined."
      : `Canonical conversion: ${format(current.values["canonical-ego"].risk)}. Participant-relative adapter: ${format(current.values["relative-participant"].risk)}. The conventional control and adapter agree within the frozen tolerance.`,
  );
  sceneFigure();
  responseFigure();
  ratioTable();
  conversion();
}
function download(name, body, type) {
  const a = document.createElement("a"),
    url = URL.createObjectURL(new Blob([body], { type }));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function load() {
  const epoch = ++loadEpoch;
  stop();
  data = undefined;
  current = undefined;
  $("#workspace").hidden = true;
  $("#json").disabled = $("#csv").disabled = true;
  $("#retry").hidden = true;
  text("#status", "Loading and checking saved calculations…");
  try {
    const p = await fetch("release.json", { cache: "no-store" });
    if (!p.ok) throw Error(`release.json returned ${p.status}`);
    const pin = await p.json();
    if (
      pin.data_sha256 !==
      "523e053580133a9bb27733dc88073fc6035c814e35a00dfdd4161a1343137aac"
    )
      throw Error("Unexpected saved evidence pin");
    const r = await fetch("data.json", { cache: "no-store" });
    if (!r.ok) throw Error(`data.json returned ${r.status}`);
    const raw = await r.arrayBuffer(),
      h = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", raw)),
        (x) => x.toString(16).padStart(2, "0"),
      ).join("");
    if (h !== pin.data_sha256) throw Error("Saved evidence hash mismatch");
    if (epoch !== loadEpoch) return;
    data = JSON.parse(new TextDecoder().decode(raw));
    if (data.cases.length !== 2080) throw Error("Coordinate census missing");
    $("#workspace").hidden = false;
    $("#json").disabled = $("#csv").disabled = false;
    restore();
    render();
  } catch (e) {
    if (epoch !== loadEpoch) return;
    data = undefined;
    current = undefined;
    $("#workspace").hidden = true;
    $("#json").disabled = $("#csv").disabled = true;
    text(
      "#status",
      `Evidence unavailable: ${e.message}. Stale audit hidden; exports disabled.`,
    );
    $("#retry").hidden = false;
  }
}
$("#note").oninput = () => {
  if (!ready()) return;
  notes.set(key(), $("#note").value);
  try {
    localStorage.setItem(key(), $("#note").value);
  } catch {}
};
$("#json").onclick = () => {
  if (!ready()) return;
  download(
    "frame-accord-audit.json",
    JSON.stringify(audit(data, current, focus, $("#note").value), null, 2) +
      "\n",
    "application/json",
  );
};
$("#csv").onclick = () => {
  if (!ready()) return;
  download("frame-accord-origins.csv", csv(data, current), "text/csv");
};
$("#retry").onclick = load;
$("#play").onclick = () => {
  if (!ready()) return;
  if (timer) {
    stop();
    return;
  }
  if (motion.matches) {
    stage = (stage + 1) % 3;
    conversion();
    return;
  }
  stage = 0;
  conversion();
  text("#play", "Stop conversion");
  timer = setInterval(() => {
    if (stage >= 2) {
      stop();
      return;
    }
    stage++;
    conversion();
  }, 700);
};
$("#theme").onclick = () => {
  document.body.classList.toggle("dark");
  text(
    "#theme",
    document.body.classList.contains("dark") ? "Light mode" : "Dark mode",
  );
  if (ready()) render();
};
motion.addEventListener("change", stop);
$("#note").addEventListener("focus", stop);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
new IntersectionObserver(
  (es) => {
    if (!es[0].isIntersecting) stop();
  },
  { threshold: 0 },
).observe($("#steps"));
load();
