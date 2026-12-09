import Route from "@ember/routing/route";

import type { ApplicationModel } from "../application/+route.ts";
import type { Snapshot } from "#app/bridge.ts";

export default class extends Route {
  model() {
    /**
     * Without a repository, the application template renders no outlet,
     * so this page only shows with a snapshot.
     */
    return (this.modelFor("application") as ApplicationModel).snapshot as Snapshot;
  }
}
