import Route from "@ember/routing/route";

import { bridge } from "#app/bridge.ts";

import type { ApplicationModel } from "../application/+route.ts";
import type { TableParams } from "#app/bridge.ts";

export default class EventsRoute extends Route {
  model() {
    const { repo } = this.modelFor("application") as ApplicationModel;

    /**
     * Without a repository, the application template renders no outlet.
     */
    if (!repo) return { data: [], total: 0, page: 1, totalPages: 1 };

    return bridge().events(this.paramsFor("application") as TableParams);
  }
}
