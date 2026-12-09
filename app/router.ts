import EmbroiderRouter from "@embroider/router";

import { properLinks } from "ember-primitives/proper-links";
import { scrollRestoration } from "ember-primitives/scroll-restoration";

import config from "#config";

@properLinks
@scrollRestoration
export default class Router extends EmbroiderRouter {
  location = config.locationType;
  rootURL = config.rootURL;
}

Router.map(function () {
  this.route("queue");
  this.route("item", { path: "/items/:id" });
  this.route("failures");
  this.route("batches");
  this.route("worktrees");
  this.route("stats");
  this.route("health");
  this.route("events");
});
