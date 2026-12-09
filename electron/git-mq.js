import { execFile } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { isAbsolute, join, relative, resolve } from "node:path";
import { promisify } from "node:util";

import { eventRows, eventTable, itemRow, itemTable, query } from "./table.js";

const exec = promisify(execFile);

/**
 * git-mq prints JSON on stdout when stdout is not a TTY,
 * and it also exits with 1 for some results that still carry JSON
 * (a preflight conflict, a failed claim).
 */
async function run(cwd, args) {
  try {
    const { stdout } = await exec("git", ["mq", ...args, "--json"], {
      cwd,
      maxBuffer: 32 * 1024 * 1024,
      env: { ...process.env, NO_COLOR: "1" },
    });

    return parse(stdout);
  } catch (error) {
    if (error.stdout?.trim()) {
      return parse(error.stdout);
    }

    throw new Error(explain(error), { cause: error });
  }
}

function parse(stdout) {
  /**
   * `drain --once --until-empty` and friends print one JSON value per line.
   */
  const lines = stdout.trim().split("\n").filter(Boolean);

  if (lines.length === 1) return JSON.parse(lines[0]);

  return lines.map((line) => JSON.parse(line));
}

function explain(error) {
  const stderr = String(error.stderr ?? "").trim();

  if (/'mq' is not a git command/.test(stderr)) {
    return "git-mq is not installed. Install it with `cargo install --git https://github.com/stefanpenner/git-mq`.";
  }

  return stderr || error.message;
}

async function settle(promise) {
  try {
    return { value: await promise };
  } catch (error) {
    return { error: error.message };
  }
}

async function git(cwd, args) {
  const { stdout } = await exec("git", args, { cwd, maxBuffer: 32 * 1024 * 1024 });

  return stdout;
}

export async function mqDir(repo) {
  const common = (await git(repo, ["rev-parse", "--git-common-dir"])).trim();

  return join(resolve(repo, common), "mq");
}

async function readJsonLines(path) {
  let text;

  try {
    text = await readFile(path, "utf8");
  } catch {
    return [];
  }

  const result = [];

  for (const line of text.split("\n")) {
    if (!line.trim()) continue;

    try {
      result.push(JSON.parse(line));
    } catch {
      /**
       * A drain can be halfway through writing the last line.
       */
    }
  }

  return result;
}

async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch {
    return undefined;
  }
}

/**
 * Each drain run is one batch.
 *
 * metrics.jsonl has the totals, events.jsonl says which item went where,
 * and logs/ keeps the gate output for the most recent batches.
 */
async function batches(dir, events) {
  const metrics = await readJsonLines(join(dir, "metrics.jsonl"));
  let logs = [];

  try {
    logs = await readdir(join(dir, "logs"));
  } catch {
    /**
     * There are no logs before the first drain.
     */
  }

  const result = [];

  for (const metric of metrics) {
    if (metric.kind !== "batch") continue;

    const number = metric.batch_number;
    const prefix = `batch-${number}-`;

    result.push({
      number,
      finishedAt: metric.ts,
      size: metric.batch_size,
      landed: metric.landed,
      quarantined: metric.quarantined,
      conflicts: metric.conflicts,
      bisects: metric.bisects,
      verifySecs: metric.verify_secs,
      items: events
        .filter((event) => event.batch_number === number)
        .map((event) => ({
          id: event.item_id,
          outcome: event.kind,
          sha: event.sha,
          detail: event.detail,
        })),
      logs: logs
        .filter((name) => name.startsWith(prefix) && name.endsWith(".log"))
        .map((name) => ({
          gate: name.slice(prefix.length, -".log".length),
          path: join(dir, "logs", name),
        })),
    });
  }

  return result.reverse();
}

/**
 * Everything the UI shows, read in one go so that every page
 * agrees on the same moment in time.
 */
export async function snapshot(repo) {
  const dir = await mqDir(repo);
  const [status, failures, worktrees, stats, doctor, globalStats] = await Promise.all([
    settle(run(repo, ["status"])),
    settle(run(repo, ["failures", "--all"])),
    settle(run(repo, ["worktree", "dag"])),
    settle(run(repo, ["stats"])),
    settle(run(repo, ["doctor"])),
    settle(run(repo, ["stats", "--global"])),
  ]);
  const events = await readJsonLines(join(dir, "events.jsonl"));
  const state = await readJson(join(dir, "state.json"));

  return {
    repo,
    takenAt: Math.floor(Date.now() / 1000),
    status,
    failures,
    worktrees,
    stats,
    globalStats,
    doctor,
    events: events.slice(-500).reverse(),
    batches: await batches(dir, events),
    lastBisectTree: state?.last_bisect_tree ?? null,
  };
}

export async function items(repo, params) {
  const status = await run(repo, ["status"]);

  return query(status.items.map(itemRow), params, itemTable);
}

export async function events(repo, params) {
  const all = await readJsonLines(join(await mqDir(repo), "events.jsonl"));

  return query(eventRows(all), params, eventTable);
}

export async function itemDetail(repo, sha) {
  if (!/^[0-9a-f]{7,64}$/.test(sha)) {
    throw new Error(`Not a commit sha: ${sha}`);
  }

  const [show, stat] = await Promise.all([
    git(repo, ["show", "--no-patch", "--format=%H%n%an <%ae>%n%aI%n%B", sha]),
    git(repo, ["show", "--format=", "--stat=120", sha]),
  ]);
  const [hash, author, date, ...body] = show.split("\n");

  return {
    sha: hash,
    author,
    date,
    message: body.join("\n").trim(),
    stat: stat.trimEnd(),
  };
}

/**
 * Only files inside .git/mq/logs can be read, because the path comes from the page.
 */
export async function readLog(repo, path) {
  const logs = join(await mqDir(repo), "logs");
  const inside = relative(logs, resolve(path));

  if (!inside || inside.startsWith("..") || isAbsolute(inside)) {
    throw new Error(`Not a git-mq log: ${path}`);
  }

  try {
    return await readFile(join(logs, inside), "utf8");
  } catch {
    return "";
  }
}

const ACTIONS = {
  pause: () => ["pause"],
  resume: () => ["resume"],
  drain: () => ["drain", "--once", "--push"],
  retry: (id) => ["retry", id],
  cancel: (id) => ["cancel", id],
  claim: (id, owner) => ["claim", id, "--owner", owner || "git-mq-ui"],
};

export function action(repo, name, id, owner) {
  const args = ACTIONS[name];

  if (!args) {
    throw new Error(`Unknown action: ${name}`);
  }

  if (name in { retry: 1, cancel: 1, claim: 1 } && !/^\w[\w.-]*$/.test(id ?? "")) {
    throw new Error(`Not a queue item id: ${id}`);
  }

  return run(repo, args(id, owner));
}

export async function isRepo(path) {
  try {
    await git(path, ["rev-parse", "--git-dir"]);

    return true;
  } catch {
    return false;
  }
}
