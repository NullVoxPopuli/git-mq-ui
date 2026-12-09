import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { service } from "@ember/service";

import { Button } from "nvp.ui/button";
import { getPromiseState } from "reactiveweb/get-promise-state";

import { bridge } from "#app/bridge.ts";
import { message } from "#app/utils/format.ts";

import type RouterService from "@ember/routing/router-service";

interface Signature {
  Args: {
    label?: string;
    variant?: "primary";
  };
}

export class RepoPicker extends Component<Signature> {
  @service declare router: RouterService;

  @tracked request: Promise<unknown> | undefined;

  get error() {
    return this.request ? getPromiseState(this.request).error : undefined;
  }

  choose = () => {
    this.request = bridge()
      .chooseRepo()
      .then((repo) => repo && this.router.refresh());
  };

  <template>
    <Button @variant={{@variant}} @onClick={{this.choose}}>
      {{if @label @label "Open repository…"}}
    </Button>
    {{#if this.error}}
      <p role="alert">{{message this.error}}</p>
    {{/if}}
  </template>
}

export class RecentRepo extends Component<{ Args: { path: string } }> {
  @service declare router: RouterService;

  @tracked request: Promise<unknown> | undefined;

  get error() {
    return this.request ? getPromiseState(this.request).error : undefined;
  }

  open = () => {
    this.request = bridge()
      .setRepo(this.args.path)
      .then(() => this.router.refresh());
  };

  <template>
    <Button @variant="bare" @onClick={{this.open}}>{{@path}}</Button>
    {{#if this.error}}
      <p role="alert">{{message this.error}}</p>
    {{/if}}
  </template>
}
