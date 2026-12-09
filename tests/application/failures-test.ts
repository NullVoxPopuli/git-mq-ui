import { click, visit } from "@ember/test-helpers";
import { module, test } from "qunit";
import { setupApplicationTest } from "ember-qunit";

import { buttonNamed, idOf, setupBridge } from "#test-helpers/bridge.ts";

module("Failures", function (hooks) {
  setupApplicationTest(hooks);
  setupBridge(hooks);

  test("shows a card for each quarantined item", async function (assert) {
    await visit("/failures");

    assert.dom("article").exists({ count: 2 });

    const metrics = `article[aria-labelledby='failure-${idOf("feat-metrics")}']`;

    assert.dom(metrics).includesText("gate 'test' failed with exit code 3");
    assert.dom(`${metrics} pre`).includesText("FAIL: found BROKEN marker");

    const conflict = `article[aria-labelledby='failure-${idOf("bump-version-again")}']`;

    assert.dom(conflict).includesText("rebase conflict in src/version.js");
  });

  test("retry and claim run right away", async function (assert) {
    await visit("/failures");

    const card = `article[aria-labelledby='failure-${idOf("feat-metrics")}']`;

    await click(buttonNamed("Retry", card));
    await click(buttonNamed("Claim", card));

    assert.verifySteps([`retry ${idOf("feat-metrics")}`, `claim ${idOf("feat-metrics")}`]);
  });

  test("discard asks first", async function (assert) {
    await visit("/failures");

    const card = `article[aria-labelledby='failure-${idOf("feat-metrics")}']`;

    await click(`${card} footer button[aria-label='Discard']`);
    assert.verifySteps([]);

    await click(`${card} footer button[data-variant='danger']`);
    assert.verifySteps([`cancel ${idOf("feat-metrics")}`]);
  });

  test("the full gate log loads when opened", async function (assert) {
    await visit("/failures");

    const card = `article[aria-labelledby='failure-${idOf("feat-metrics")}']`;

    assert.dom(`${card} details pre`).doesNotExist();

    await click(`${card} details summary`);

    assert.dom(`${card} details pre`).includesText("all checks passed");
  });
});
