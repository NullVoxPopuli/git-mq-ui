/**
 * Writes tests/fixtures/demo.json: what the bridge returns for the demo repository.
 * The app tests serve it from a fake bridge.
 *
 *   DEMO_GATE_SECS=0 scripts/demo-repo.sh /tmp/git-mq-demo
 *   node scripts/fixture.mjs /tmp/git-mq-demo/app
 */
import { writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

import { itemDetail, readLog, snapshot } from "../electron/git-mq.js";

const repo = resolve(process.argv[2] ?? "");
const result = await snapshot(repo);
const commits = {};
const logs = {};

for (const item of result.status.value.items) {
  commits[item.sha] = await itemDetail(repo, item.sha);
}

for (const batch of result.batches) {
  for (const log of batch.logs) {
    logs[log.path] = await readLog(repo, log.path);
  }
}

/**
 * The fixture must not depend on where the demo was built.
 */
const json = JSON.stringify({ snapshot: result, commits, logs }, null, 2)
  .replaceAll(repo, "/home/me/acme")
  .replaceAll(dirname(repo), "/home/me");

await writeFile(join(import.meta.dirname, "../tests/fixtures/demo.json"), `${json}\n`);
