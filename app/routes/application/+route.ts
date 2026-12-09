import Route from "@ember/routing/route";
import { service } from "@ember/service";
import { isTesting, macroCondition } from "@embroider/macros";

import { setupTabster } from "ember-primitives/tabster";

import { bridge } from "#app/bridge.ts";

import type RouterService from "@ember/routing/router-service";
import type { Snapshot } from "#app/bridge.ts";

const POLL_MS = 2000;

export interface ApplicationModel {
  repo: string | null;
  recent: string[];
  snapshot: Snapshot | null;
}

export default class ApplicationRoute extends Route<ApplicationModel> {
  @service declare router: RouterService;

  /**
   * The table pages share these params, because only one table shows at a time.
   */
  queryParams = {
    sort: { refreshModel: true },
    page: { refreshModel: true },
    q: { refreshModel: true },
    state: { refreshModel: true },
    owner: { refreshModel: true },
    kind: { refreshModel: true },
  };

  #timer: ReturnType<typeof setInterval> | undefined;

  /**
   * The query params refresh this route, so beforeModel runs again on each change.
   * Tabster is set up once, because each setup also disposes it on teardown.
   */
  #tabster: Promise<void> | undefined;

  async beforeModel() {
    this.#tabster ??= setupTabster(this);
    await this.#tabster;
  }

  async model(): Promise<ApplicationModel> {
    const { repo, recent } = await bridge().getRepo();

    return {
      repo,
      recent,
      snapshot: repo ? await bridge().snapshot() : null,
    };
  }

  /**
   * Every page reads git-mq through a model hook,
   * so one refresh of the router brings all of them up to date.
   */
  activate() {
    if (macroCondition(isTesting())) return;

    this.#timer = setInterval(() => {
      if (document.visibilityState === "visible") void this.router.refresh();
    }, POLL_MS);
  }

  deactivate() {
    clearInterval(this.#timer);
  }
}
