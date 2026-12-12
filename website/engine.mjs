export const names = {
  "world-unadapted": "World input, unadapted",
  "canonical-ego": "Canonical ego conversion",
  "relative-participant": "Relative participant",
  "relative-ego": "Relative ego heading",
};
export const methods = Object.keys(names);
export function selected(data, scene, coefficient, rotation, origin) {
  const r = data.cases.find(
    (r) =>
      r.scene === scene &&
      r.coefficient === coefficient &&
      r.rotation_index === rotation &&
      r.origin_index === origin,
  );
  if (!r) throw Error("Saved case missing");
  return r;
}
export function origins(data, scene, coefficient, rotation) {
  return data.cases
    .filter(
      (r) =>
        r.scene === scene &&
        r.coefficient === coefficient &&
        r.rotation_index === rotation,
    )
    .sort((a, b) => a.origin_index - b.origin_index);
}
export function format(x) {
  return x === null
    ? "undefined"
    : Math.abs(x) >= 1e5 || Math.abs(x) < 0.001
      ? x.toExponential(3)
      : x.toPrecision(5);
}
export function audit(data, row, focus, note) {
  return {
    study: "Frame Accord",
    selected_case: row,
    focus_method: focus,
    note,
    origin_cases: origins(data, row.scene, row.coefficient, row.rotation_index),
    scope: data.summary.scope,
  };
}
export function csv(data, row) {
  return (
    "origin,tx,ty,method,ds,dl,severity,denominator,magnitude,status\n" +
    origins(data, row.scene, row.coefficient, row.rotation_index)
      .flatMap((r) =>
        methods.map((m) => {
          const v = r.values[m];
          return [
            r.origin_index,
            ...r.translation,
            m,
            v.ds,
            v.dl,
            v.dv,
            v.denominator,
            v.risk === null ? "" : v.risk,
            v.status,
          ].join(",");
        }),
      )
      .join("\n") +
    "\n"
  );
}
