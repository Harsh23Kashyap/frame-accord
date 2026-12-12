import fs from "node:fs";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { selected, origins, audit, csv, methods } from "../website/engine.mjs";
const d = JSON.parse(fs.readFileSync("website/data.json")),
  r = JSON.parse(fs.readFileSync("results/first/records.json")),
  s = JSON.parse(fs.readFileSync("results/first/summary.json"));
assert.deepEqual(d.cases, r);
assert.deepEqual(d.summary, s);
assert.deepEqual(d.config, JSON.parse(fs.readFileSync("STUDY_INPUTS.json")));
let values = 0;
for (const row of r) {
  assert.deepEqual(
    selected(
      d,
      row.scene,
      row.coefficient,
      row.rotation_index,
      row.origin_index,
    ),
    row,
  );
  const group = origins(d, row.scene, row.coefficient, row.rotation_index);
  assert.equal(group.length, 10);
  const a = audit(d, row, methods[0], "review note");
  assert.deepEqual(a.selected_case, row);
  assert.deepEqual(a.origin_cases, group);
  assert.equal(a.note, "review note");
  const lines = csv(d, row).trim().split("\n");
  assert.equal(lines.length, 41);
  for (let i = 0; i < 40; i++) {
    const cells = lines[i + 1].split(",");
    const source = group[Math.floor(i / 4)],
      m = methods[i % 4];
    assert.ok(Number(cells[4]) === source.values[m].ds);
    assert.ok(Number(cells[5]) === source.values[m].dl);
    assert.equal(cells[9], source.values[m].status);
  }
  values += 4;
}
assert.equal(values, 8320);
assert.equal(
  crypto
    .createHash("sha256")
    .update(fs.readFileSync("website/data.json"))
    .digest("hex"),
  JSON.parse(fs.readFileSync("website/release.json")).data_sha256,
);
console.log(
  "All2080cases/8320values,ten-origin groups,JSON/CSV source projections and release pin passed",
);
