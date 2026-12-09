import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { service } from "@ember/service";

import { Button } from "nvp.ui/button";
import { InlineConfirmButton } from "nvp.ui/inline-confirm-button";
import { getPromiseState } from "reactiveweb/get-promise-state";

import { bridge } from "#app/bridge.ts";
import { message } from "#app/utils/format.ts";

import type RouterService from "@ember/routing/router-service";
import type { ActionName } from "#app/bridge.ts";
import type { Signature as ButtonSignature } from "nvp.ui/button";

interface Signature {
  Args: {
    action: ActionName;
    id?: string;
    label: string;
    variant?: ButtonSignature["Args"]["variant"];
    /**
     * Ask before the action runs, for actions that throw work away.
     */
    confirm?: boolean;
  };
}

/**
 * Runs one git-mq command, then reloads every page.
 */
export class MqAction extends Component<Signature> {
  @service declare router: RouterService;

  @tracked request: Promise<unknown> | undefined;

  get state() {
    return this.request ? getPromiseState(this.request) : undefined;
  }

  get busy() {
    return this.state?.isLoading ? "Wait for this command to finish." : undefined;
  }

  run = async () => {
    this.request = bridge()
      .action(this.args.action, this.args.id)
      .finally(() => this.router.refresh());

    await this.request;
  };

  <template>
    <span class="mq-action">
      {{#if @confirm}}
        <InlineConfirmButton
          @label={{@label}}
          @variant={{@variant}}
          @confirmVariant="danger"
          @pendingLabel="Running…"
          @onConfirm={{this.run}}
        >{{@label}}</InlineConfirmButton>
      {{else}}
        <Button @variant={{@variant}} @disabled={{this.busy}} @onClick={{this.run}}>
          {{#if this.busy}}Running…{{else}}{{@label}}{{/if}}
        </Button>
      {{/if}}
      {{#if this.state.error}}
        <span class="mq-action__error" role="alert">{{message this.state.error}}</span>
      {{/if}}
    </span>

    <style scoped>
      .mq-action {
        display: inline-flex;
        align-items: center;
        flex-wrap: wrap;
        gap: var(--gap-2);
      }

      .mq-action__error {
        color: light-dark(#cf222e, #f85149);
        font-size: 0.875rem;
      }
    </style>
  </template>
}
