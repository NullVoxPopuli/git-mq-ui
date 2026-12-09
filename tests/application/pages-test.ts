import { click, currentURL, visit } from "@ember/test-helpers";
import { module, test } from "qunit";
import { setupApplicationTest } from "ember-qunit";

import { idOf, setupBridge } from "#test-helpers/bridge.ts";

module("Pages", function (hooks) {
  setupApplicationTest(hooks);
  setupBridge(hooks);

  test("the sidebar reaches every page", async function (assert) {
    await visit("/");

    const pages: [string, string][] = [
      ["/queue", "Items"],
      ["/failures", "Failures"],
      ["/batches", "Batches"],
      ["/worktrees", "Worktrees"],
      ["/stats", "Stats"],
      ["/health", "Health"],
      ["/events", "Events"],
      ["/", "Overview"],
    ];

    for (const [href, heading] of pages) {
      await click(`.nvp__application-shell__sidebar a[href='${href}']`);

      assert.strictEqual(currentURL(), href);
      assert.dom("h1").hasText(heading);
      assert
        .dom(`.nvp__application-shell__sidebar a[href='${href}']`)
        .hasAttribute("aria-current", "page");
    }
  });

  test("an item shows its commit, failure card, and history", async function (assert) {
    await visit(`/items/${idOf("feat-metrics")}`);

    assert.dom("h1").hasText("Add metrics counter");
    assert.dom("main dl").includesText("claude-7");
    assert.dom("main").includesText("src/metrics.js | 1 +");
    assert.dom("article").includesText("gate 'test' failed with exit code 3");
    assert.dom(".nvp__timeline").includesText("submitted");
    assert.dom(".nvp__timeline").includesText("quarantined");
  });

  test("batches show their items and the bisect", async function (assert) {
    await visit("/batches");

    assert.dom("section[id^='batch-']").exists({ count: 3 });
    assert.dom("#batch-3").includesText("4 tested, 3 landed, 1 quarantined.");
    assert.dom("#batch-3 [aria-label='Bisect steps'] .ember-flow__node").exists({ count: 5 });
    assert.dom("#batch-2").includesText("1 with conflicts");
    assert.dom("#batch-2 [aria-label='Bisect steps']").doesNotExist();
  });

  test("stacked worktrees sit under their parent", async function (assert) {
    await visit("/worktrees");

    assert.dom("[aria-label='Worktrees'] > li").exists({ count: 2 });
    assert.dom("[aria-labelledby='wt-api'] + ul [aria-labelledby='wt-api-client']").exists();
    assert.dom("[aria-labelledby='wt-api-client']").includesText("Lands after api");
  });

  test("stats and health", async function (assert) {
    await visit("/stats");

    assert.dom("main").includesText("Submitted 11");
    assert.dom("main").includesText("Bisects 2");

    await visit("/health");

    assert.dom("main dl").includesText("pre-push hook installed");
    assert.dom("main dl").includesText("Gates 2");
  });

  test("events filter by kind", async function (assert) {
    await visit("/events");
    await click("a[href$='kind=landed']");

    assert.strictEqual(currentURL(), "/events?kind=landed");
    assert.dom(".nvp__table__row").exists({ count: 5 });
  });
});

module("Without a repository", function (hooks) {
  setupApplicationTest(hooks);
  setupBridge(hooks, { repo: null });

  test("asks for a repository", async function (assert) {
    await visit("/");

    assert.dom("h1").hasText("Open a repository");
    assert.dom(".nvp__application-shell__sidebar a").doesNotExist();

    await click("main button");

    assert.verifySteps(["chooseRepo"]);
    assert.dom("h1").hasText("Overview");
  });

  test("opens a recent repository", async function (assert) {
    await visit("/");
    await click("main li button");

    assert.verifySteps(["setRepo /home/me/acme"]);
    assert.dom("h1").hasText("Overview");
  });
});
