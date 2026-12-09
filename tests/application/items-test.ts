import { click, currentURL, fillIn, triggerEvent, visit } from "@ember/test-helpers";
import { module, test } from "qunit";
import { setupApplicationTest } from "ember-qunit";

import { setupBridge } from "#test-helpers/bridge.ts";

function titles() {
  return Array.from(document.querySelectorAll(".nvp__table__row td:first-child a"), (a) =>
    a.textContent?.trim(),
  );
}

module("Items", function (hooks) {
  setupApplicationTest(hooks);
  setupBridge(hooks);

  test("lists every item, newest first", async function (assert) {
    await visit("/queue");

    assert.dom(".nvp__table__row").exists({ count: 11 });
    assert.dom(".nvp__table__footer").includesText("11 items");
  });

  test("filters by state with links", async function (assert) {
    await visit("/queue");
    await click("a[href$='state=quarantined']");

    assert.strictEqual(currentURL(), "/queue?state=quarantined");
    assert.deepEqual(titles().toSorted(), ["Add metrics counter", "Bump version to 3"]);
  });

  test("sorts by a column header", async function (assert) {
    await visit("/queue?state=queued");
    await click("th a[href*='sort=title']");

    assert.strictEqual(currentURL(), "/queue?sort=title&state=queued");
    assert.deepEqual(titles(), [
      "Add CSV export",
      "Add CSV import",
      "Add retry backoff",
      "Document the API",
    ]);
    assert.dom("th[aria-sort='ascending']").hasText("Item");
  });

  test("searches", async function (assert) {
    await visit("/queue");
    await fillIn("input[type='search']", "csv");
    await triggerEvent("form[role='search']", "submit");

    assert.strictEqual(currentURL(), "/queue?page=1&q=csv");
    assert.deepEqual(titles().toSorted(), ["Add CSV export", "Add CSV import"]);
  });
});
