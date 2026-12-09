import { click, currentURL, visit } from "@ember/test-helpers";
import { module, test } from "qunit";
import { setupApplicationTest } from "ember-qunit";

import { buttonNamed, idOf, setupBridge } from "#test-helpers/bridge.ts";

module("Overview", function (hooks) {
  setupApplicationTest(hooks);
  setupBridge(hooks);

  test("shows the queue counts, the next step, and the last bisect", async function (assert) {
    await visit("/");

    assert.dom("h1").hasText("Overview");
    assert.dom("[aria-label='Next step']").includesText("4 item(s) queued");
    assert.dom(".tiles").includesText("Queued 4");
    assert.dom(".tiles").includesText("Landed 5");
    assert.dom(".tiles").includesText("Quarantined 2");
    assert.dom("[aria-label='Bisect steps'] .ember-flow__node").exists({ count: 5 });
    assert.dom("[aria-label='Bisect steps']").includesText(idOf("feat-metrics"));
  });

  test("an item link opens the item", async function (assert) {
    await visit("/");
    await click(`[aria-label='Bisect steps'] a[href='/items/${idOf("feat-metrics")}']`);

    assert.strictEqual(currentURL(), `/items/${idOf("feat-metrics")}`);
    assert.dom("h1").hasText("Add metrics counter");
  });

  test("the queue map puts each item in its column", async function (assert) {
    await visit("/");

    const map = "[aria-label='Queue map']";

    assert.dom(`${map} .ember-flow__node[data-id^='lease-']`).exists({ count: 3 });
    assert.dom(`${map} .ember-flow__node[data-id^='item-']`).exists({ count: 11 });
    assert.dom(`${map} [data-id='lane-queued']`).hasText("Queued (4)");
    assert.dom(`${map} [data-id='batch']`).hasText("No batch is running");
    assert.dom(`${map} [data-id='target']`).includesText("main");
    assert
      .dom(`${map} [data-id='item-${idOf("feat-metrics")}']`)
      .includesText("quarantined: gate_failed");
  });

  test("a card on the map opens its item", async function (assert) {
    await visit("/");

    const card = `[aria-label='Queue map'] [data-id='item-${idOf("feat-export")}']`;

    /**
     * Test clicks skip CSS, so this checks that a mouse can reach the card.
     */
    assert.dom(card).hasStyle({ pointerEvents: "all" });

    await click(card);

    assert.strictEqual(currentURL(), `/items/${idOf("feat-export")}`);
  });

  test("pause and resume", async function (assert) {
    await visit("/");
    await click(buttonNamed("Pause"));

    assert.verifySteps(["pause"]);

    await click(buttonNamed("Resume"));

    assert.verifySteps(["resume"]);
    assert.dom(buttonNamed("Pause")).exists();
  });

  test("drain once", async function (assert) {
    await visit("/");
    await click(buttonNamed("Drain once"));

    assert.verifySteps(["drain"]);
  });
});

module("Overview while a batch runs", function (hooks) {
  setupApplicationTest(hooks);
  setupBridge(hooks, {
    edit(status) {
      const ids = [idOf("feat-export"), idOf("feat-import")];

      for (const item of status.items) {
        if (ids.includes(item.id)) item.state = { state: "testing" };
      }

      status.active_batch = {
        batch_number: 4,
        items: ids,
        base_sha: status.target_sha,
        started_at: status.items[0]?.submitted_at ?? 0,
        gates: [
          { name: "lint", status: "passed", elapsed_secs: 3 },
          { name: "test", status: "running", elapsed_secs: 1 },
        ],
      };
    },
  });

  test("the batch holds its items and shows its gates", async function (assert) {
    await visit("/");

    const map = "[aria-label='Queue map']";

    assert.dom(`${map} [data-id='lane-batch']`).hasText("Testing (batch #4)");
    assert.dom(`${map} [data-id='batch'] li[data-status='passed']`).hasText("lint 3.0 s");
    assert.dom(`${map} [data-id='batch'] li[data-status='running']`).hasText("test 1.0 s");
    assert.dom(`${map} [data-id='lane-queued']`).hasText("Queued (2)");
    assert.dom(`${map} [data-id='item-${idOf("feat-export")}']`).includesText("testing");
    assert.dom(`${map} .ember-flow__edge.animated`).exists({ count: 1 });
  });
});
