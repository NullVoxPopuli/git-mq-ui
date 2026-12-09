export function shortSha(sha: string | null | undefined) {
  return sha ? sha.slice(0, 8) : "";
}

export function seconds(value: number | null | undefined) {
  if (value === null || value === undefined) return "–";
  if (value < 1) return `${Math.round(value * 1000)} ms`;
  if (value < 90) return `${value.toFixed(1)} s`;

  return `${(value / 60).toFixed(1)} min`;
}

export function percent(ratio: number | null | undefined) {
  if (ratio === null || ratio === undefined) return "–";

  return `${(ratio * 100).toFixed(1)}%`;
}

export function decimal(value: number | null | undefined) {
  if (value === null || value === undefined) return "–";

  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

const units: [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
  ["second", 1],
];

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

/**
 * `now` comes from the snapshot, so that a page shows one moment in time.
 */
export function ago(ts: number | null | undefined, now: number) {
  if (!ts) return "–";

  const diff = ts - now;

  for (const [unit, size] of units) {
    if (Math.abs(diff) >= size || unit === "second") {
      return relative.format(Math.round(diff / size), unit);
    }
  }

  return "";
}

export function dateTime(ts: number | null | undefined) {
  if (!ts) return "";

  return new Date(ts * 1000).toISOString();
}

export function basename(path: string | null | undefined) {
  if (!path) return "";

  return path.split(/[\\/]/).filter(Boolean).at(-1) ?? path;
}

export function message(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
