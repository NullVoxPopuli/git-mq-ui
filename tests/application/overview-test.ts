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
    assert.dom("[aria-label='Last bisect'] li").exists({ count: 5 });
    assert.dom("[aria-label='Last bisect']").includesText(idOf("feat-metrics"));
  });

  test("an item link opens the item", async function (assert) {
    await visit("/");
    await click(`[aria-label='Last bisect'] a[href='/items/${idOf("feat-metrics")}']`);

    assert.strictEqual(currentURL(), `/items/${idOf("feat-metrics")}`);
    assert.dom("h1").hasText("Add metrics counter");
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
