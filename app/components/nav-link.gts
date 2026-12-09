import Component from "@glimmer/component";
import { service } from "@ember/service";

import type RouterService from "@ember/routing/router-service";

interface Signature {
  Element: HTMLAnchorElement;
  Args: {
    route: string;
    href: string;
  };
  Blocks: { default: [] };
}

export class NavLink extends Component<Signature> {
  @service declare router: RouterService;

  get current() {
    return this.router.isActive(this.args.route) ? "page" : undefined;
  }

  <template>
    <a href={{@href}} aria-current={{this.current}} ...attributes>{{yield}}</a>
  </template>
}
