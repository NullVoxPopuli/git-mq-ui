import { eventRows, eventTable, itemRow, itemTable, query } from "../../electron/table.js";
import fixture from "../fixtures/demo.json";

import type { Commit, GitMqBridge, Snapshot, Status } from "#app/bridge.ts";

/**
 * Stands in for electron/preload.cjs.
 *
 * The data is what the real bridge returned for scripts/demo-repo.sh,
 * so only the IPC transport is fake.
 * Calls that change the queue are recorded with `assert.step`.
 */
export function setupBridge(
  hooks: NestedHooks,
  options: { repo?: string | null; edit?: (status: Status) => void } = {},
) {
  hooks.beforeEach(function (assert) {
    const snapshot = structuredClone(fixture.snapshot) as unknown as Snapshot;
    const status = structuredClone(fixture.snapshot.status.value) as unknown as Status;

    options.edit?.(status);
    snapshot.status = { value: status };

    let repo = options.repo === undefined ? snapshot.repo : options.repo;

    const bridge: GitMqBridge = {
      getRepo: () => Promise.resolve({ repo, recent: [snapshot.repo] }),
      setRepo: (path) => {
        assert.step(`setRepo ${path}`);
        repo = path;

        return Promise.resolve(path);
      },
      chooseRepo: () => {
        assert.step("chooseRepo");
        repo = snapshot.repo;

        return Promise.resolve(repo);
      },
      snapshot: () => Promise.resolve(structuredClone(snapshot)),
      items: (params) => Promise.resolve(query(status.items.map(itemRow), params, itemTable)),
      events: (params) =>
        Promise.resolve(query(eventRows(snapshot.events.toReversed()), params, eventTable)),
      commit: (sha) => Promise.resolve((fixture.commits as Record<string, Commit>)[sha] as Commit),
      log: (path) => Promise.resolve((fixture.logs as Record<string, string>)[path] ?? ""),
      action: (name, id) => {
        assert.step(id ? `${name} ${id}` : name);

        if (name === "pause") status.paused = true;
        if (name === "resume") status.paused = false;

        return Promise.resolve({});
      },
    };

    window.gitMq = bridge;
  });

  hooks.afterEach(function () {
    delete window.gitMq;
  });
}

export const demo = fixture.snapshot;

/**
 * Queue ids end in a short sha, so tests find them by slug.
 */
export function idOf(slug: string) {
  const item = fixture.snapshot.status.value.items.find((each) => each.slug === slug);

  if (!item) throw new Error(`No demo item ${slug}`);

  return item.id;
}

export function buttonNamed(name: string, within = "#ember-testing") {
  const button = Array.from(document.querySelectorAll(`${within} button`)).find(
    (each) => each.textContent?.trim() === name,
  );

  if (!button) throw new Error(`No button named ${name}`);

  return button;
}
