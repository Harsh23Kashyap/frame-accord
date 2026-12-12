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
function text(s, v) {
  $(s).textContent = v;
}
function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  text("#play", "Play conversion");
}
function key() {
  return `frame-accord-note-${scene}-${coefficient}-${rotation}`;
}
function restore() {
  try {
    $("#note").value = localStorage.getItem(key()) || "";
  } catch {
    $("#note").value = "";
  }
}
function choose(update, restoreNote = true) {
  stop();
  update();
  stage = 0;
  if (restoreNote) restore();
  render();
}
function buttons(id, items, value, onSelect) {
  const box = $(id);
  box.replaceChildren();
  for (const item of items) {
    const b = document.createElement("button");
    b.textContent = item.label;
    b.setAttribute("aria-pressed", String(item.id === value));
    b.onclick = () => onSelect(item.id);
    box.append(b);
  }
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
  const s = data.config.scenes.find((s) => s.id === scene),
    points = [s.ego, s.other],
    cx = (s.ego[0] + s.other[0]) / 2,
    cy = (s.ego[1] + s.other[1]) / 2,
    extent = Math.max(
      20,
      Math.abs(s.ego[0] - s.other[0]) + 12,
      Math.abs(s.ego[1] - s.other[1]) + 12,
    ),
    scale = 250 / extent,
    X = (x) => 300 + (x - cx) * scale,
    Y = (y) => 180 - (y - cy) * scale;
  let svg = "";
  for (let i = 0; i <= 10; i++) {
    const p = 50 + i * 50;
    svg += `<path class="grid" d="M${p} 30V310M50 ${30 + i * 28}H550"/>`;
  }
  svg += `<path d="M${X(s.ego[0])} ${Y(s.ego[1])}L${X(s.other[0])} ${Y(s.other[1])}" stroke="${colors()["relative-ego"]}" stroke-dasharray="5 5" fill="none"/>`;
  points.forEach((p, i) => {
    const px = X(p[0]),
      py = Y(p[1]),
      heading = i ? s.other_heading : s.ego_heading,
      coords = i ? current.transformed.other : current.transformed.ego;
    svg += `<g transform="translate(${px} ${py}) rotate(${-heading})"><rect class="${i ? "other-car" : "ego-car"}" x="-23" y="-12" width="46" height="24" rx="6"/><path class="car-mark" d="m9-6 7 6-7 6"/></g><text x="${Math.min(450, Math.max(10, px - 50))}" y="${Math.max(18, py + (i ? 38 : -25))}" font-size="15">${i ? "Other" : "Ego"}</text>`;
  });
  svg += `<text x="30" y="325" font-size="15">Ego coordinates: ${current.transformed.ego.map((v) => v.toFixed(3)).join(", ")}</text><text x="30" y="352" font-size="15">Other coordinates: ${current.transformed.other.map((v) => v.toFixed(3)).join(", ")}</text><text x="30" y="385" font-size="14">Fixed physical view · coordinate rotation ${current.rotation_degrees}°</text>`;
  $("#scene").innerHTML = svg;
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
    svg += `<path class="response-grid" d="M65 ${y}H610"/><text x="55" y="${y + 5}" text-anchor="end" font-size="13">10^${v.toFixed(1)}</text>`;
  }
  svg += `<path d="M65 ${Y(0)}H610" stroke="${col["canonical-ego"]}" stroke-dasharray="3 5"/><text x="70" y="${Y(0) - 7}" font-size="13">canonical origin 0 = 1</text><path d="M${X(origin)} 35V285" stroke="${col[focus]}" stroke-dasharray="2 4"/>`;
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
    '<text x="65" y="342" font-size="14">Saved origin index · magnitude ratio on log10 scale</text>';
  $("#response").innerHTML = svg;
  text(
    "#chart-note",
    `${series.reduce((n, s) => n + s.values.filter((v) => v === null).length, 0)} numerical gaps among 40 values in this view. Canonical and participant-relative curves coincide; the dashed relative curve overlays the conventional control.`,
  );
}
function conversion() {
  const labels = [
    "World-coordinate pair",
    "Ego origin + heading",
    "Same participant-relative value",
  ];
  $("#steps").innerHTML = labels
    .map(
      (l, i) =>
        `<rect class="${i === stage ? "lit" : ""}" x="${10 + i * 300}" y="30" width="270" height="85" rx="15"/><text class="${i === stage ? "lit-text" : ""}" x="${145 + i * 300}" y="66" text-anchor="middle" font-size="16">${l}</text><text class="${i === stage ? "lit-text" : ""}" x="${145 + i * 300}" y="91" text-anchor="middle" font-size="14">${i === 0 ? "Use explicit world poses" : i === 1 ? "Conventional two-stage adapter" : format(current.values["canonical-ego"].risk)}</text>${i < 2 ? `<path d="M${282 + i * 300} 72h24m-8-7 8 7-8 7"/>` : ""}`,
    )
    .join("");
}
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
  stop();
  $("#workspace").hidden = true;
  $("#json").disabled = $("#csv").disabled = true;
  $("#retry").hidden = true;
  text("#status", "Loading and checking saved calculations…");
  try {
    const p = await fetch("release.json", { cache: "no-store" });
    if (!p.ok) throw Error(`release.json returned ${p.status}`);
    const pin = await p.json(),
      r = await fetch("data.json", { cache: "no-store" });
    if (!r.ok) throw Error(`data.json returned ${r.status}`);
    const raw = await r.arrayBuffer(),
      h = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", raw)),
        (x) => x.toString(16).padStart(2, "0"),
      ).join("");
    if (h !== pin.data_sha256) throw Error("Saved evidence hash mismatch");
    data = JSON.parse(new TextDecoder().decode(raw));
    if (data.cases.length !== 2080) throw Error("Coordinate census missing");
    $("#workspace").hidden = false;
    $("#json").disabled = $("#csv").disabled = false;
    restore();
    render();
  } catch (e) {
    text(
      "#status",
      `Evidence unavailable: ${e.message}. Stale audit hidden; exports disabled.`,
    );
    $("#retry").hidden = false;
  }
}
$("#note").oninput = () => {
  try {
    localStorage.setItem(key(), $("#note").value);
  } catch {}
};
$("#json").onclick = () =>
  download(
    "frame-accord-audit.json",
    JSON.stringify(audit(data, current, focus, $("#note").value), null, 2) +
      "\n",
    "application/json",
  );
$("#csv").onclick = () =>
  download("frame-accord-origins.csv", csv(data, current), "text/csv");
$("#retry").onclick = load;
$("#play").onclick = () => {
  if (timer) {
    stop();
    return;
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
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
  if (data) render();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
new IntersectionObserver(
  (es) => {
    if (!es[0].isIntersecting) stop();
  },
  { threshold: 0 },
).observe($("#desk"));
load();
