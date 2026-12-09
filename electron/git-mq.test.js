/**
 * These tests run the real `git mq` against the demo repository
 * from scripts/demo-repo.sh, so git-mq must be on PATH.
 */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { after, before, describe, it } from "node:test";
import { promisify } from "node:util";

import { action, events, itemDetail, items, mqDir, readLog, snapshot } from "./git-mq.js";

const exec = promisify(execFile);
const script = resolve(import.meta.dirname, "../scripts/demo-repo.sh");

let dir;
let repo;

before(async () => {
  dir = await mkdtemp(join(tmpdir(), "git-mq-ui-test-"));
  await exec(script, [dir], { env: { ...process.env, DEMO_GATE_SECS: "0" } });
  repo = join(dir, "app");
});

after(async () => {
  await rm(dir, { recursive: true, force: true });
});

const ids = (rows) => rows.map((row) => row.id.replace(/-[0-9a-f]{8}$/, ""));

describe("snapshot", () => {
  it("reads every git-mq command", async () => {
    const result = await snapshot(repo);

    assert.deepEqual(result.status.value.counts, {
      queued: 4,
      testing: 0,
      landed: 5,
      quarantined: 2,
    });
    assert.deepEqual(result.failures.value.map((card) => card.reason).sort(), [
      "gate_failed",
      "rebase_conflict",
    ]);
    assert.deepEqual(
      result.worktrees.value.nodes.map((node) => node.name),
      ["api", "api-client", "docs"],
    );
    assert.deepEqual(result.worktrees.value.edges, [{ from: "api", to: "api-client" }]);
    assert.equal(result.doctor.value.ok, true);
    assert.equal(result.doctor.value.pre_push_hook, "installed");
    assert.equal(result.stats.value.landed, 5);
    assert.equal(result.globalStats.error ?? null, null);
  });

  it("joins each batch with the items it landed or quarantined", async () => {
    const { batches } = await snapshot(repo);

    assert.deepEqual(
      batches.map((batch) => [batch.number, batch.size, batch.landed, batch.quarantined]),
      [
        [3, 4, 3, 1],
        [2, 2, 1, 1],
        [1, 1, 1, 0],
      ],
    );
    assert.deepEqual(
      batches[0].items
        .map((item) => [item.id.replace(/-[0-9a-f]{8}$/, ""), item.outcome])
        .toSorted((x, y) => x[0].localeCompare(y[0])),
      [
        ["feat-auth", "landed"],
        ["feat-cache", "landed"],
        ["feat-metrics", "quarantined"],
        ["fix-typo", "landed"],
      ],
    );
    assert.deepEqual(
      batches[0].logs.map((log) => log.gate),
      ["lint", "test"],
    );
  });

  it("keeps the bisect tree of the last batch", async () => {
    const { lastBisectTree } = await snapshot(repo);
    /**
     * Items submitted in the same second queue in sha order, so halves are sorted here.
     */
    const shape = (node) => [
      node.outcome,
      node.items.length,
      node.children.map(shape).toSorted((x, y) => String(x).localeCompare(String(y))),
    ];

    assert.deepEqual(shape(lastBisectTree), [
      "bisected",
      4,
      [
        [
          "bisected",
          2,
          [
            ["landed", 1, []],
            ["quarantined", 1, []],
          ],
        ],
        ["landed", 2, []],
      ],
    ]);
  });
});

describe("items", () => {
  it("filters by state", async () => {
    const page = await items(repo, { state: "quarantined", sort: "title" });

    /**
     * The two version bumps conflict, and either one can land first.
     */
    assert.deepEqual(
      ids(page.data).map((id) => id.replace("-again", "")),
      ["feat-metrics", "bump-version"],
    );
    assert.equal(page.total, 2);
  });

  it("searches id, title, branch, and owner", async () => {
    const page = await items(repo, { q: "csv", sort: "title" });

    assert.deepEqual(ids(page.data), ["feat-export", "feat-import"]);
  });

  it("sorts with {json:api} syntax and pages", async () => {
    const page = await items(repo, { sort: "-title", page: "1" });

    assert.equal(page.data[0].title, "Fix title typo");
    assert.equal(page.totalPages, 1);
    assert.equal(page.total, 11);
  });
});

describe("events", () => {
  it("filters by kind", async () => {
    const page = await events(repo, { kind: "landed" });

    assert.equal(page.total, 5);
    assert.ok(page.data.every((event) => event.kind === "landed"));
  });
});

describe("files", () => {
  it("reads a gate log", async () => {
    const { batches } = await snapshot(repo);
    const log = await readLog(repo, batches[0].logs[1].path);

    assert.match(log, /FAIL: found BROKEN marker/);
  });

  it("refuses a path outside .git/mq/logs", async () => {
    const outside = join(await mqDir(repo), "state.json");

    await assert.rejects(readLog(repo, outside), /Not a git-mq log/);
  });

  it("reads a commit", async () => {
    const { status } = await snapshot(repo);
    const item = status.value.items.find((each) => each.slug === "feat-auth");
    const commit = await itemDetail(repo, item.sha);

    assert.equal(commit.message, "Add login helper");
    assert.match(commit.stat, /src\/auth\.js \| 1 \+/);
  });

  it("refuses an argument that is not a sha", async () => {
    await assert.rejects(itemDetail(repo, "--output=/tmp/x"), /Not a commit sha/);
  });
});

describe("actions", () => {
  it("pauses and resumes the queue", async () => {
    await action(repo, "pause");
    assert.equal((await snapshot(repo)).status.value.paused, true);

    await action(repo, "resume");
    assert.equal((await snapshot(repo)).status.value.paused, false);
  });

  it("discards a quarantined item, then drains the queue", async () => {
    const page = await items(repo, { state: "quarantined", q: "bump-version" });

    await action(repo, "cancel", page.data[0].id);
    await action(repo, "drain");

    const { status, failures } = await snapshot(repo);

    assert.equal(status.value.counts.queued, 0);
    assert.deepEqual(failures.value.map((card) => card.slug).sort(), [
      "feat-backoff",
      "feat-metrics",
    ]);
  });

  it("refuses an unknown action or an id that looks like a flag", () => {
    assert.throws(() => action(repo, "push"), /Unknown action/);
    assert.throws(() => action(repo, "retry", "--all"), /Not a queue item id/);
  });
});
