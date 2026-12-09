import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";

import { getPromiseState } from "reactiveweb/get-promise-state";

import { bridge } from "#app/bridge.ts";
import { message } from "#app/utils/format.ts";

interface Signature {
  Args: {
    path: string;
    label: string;
  };
}

/**
 * Gate logs can be large, so a log loads when its section opens.
 */
export class LogView extends Component<Signature> {
  @tracked request: Promise<string> | undefined;

  get state() {
    return this.request ? getPromiseState(this.request) : undefined;
  }

  load = (event: Event) => {
    if ((event.target as HTMLDetailsElement).open && !this.request) {
      this.request = bridge().log(this.args.path);
    }
  };

  <template>
    <details class="log" {{on "toggle" this.load}}>
      <summary>{{@label}}</summary>
      {{#if this.state.isLoading}}
        <p>Loading…</p>
      {{else if this.state.error}}
        <p role="alert">{{message this.state.error}}</p>
      {{else if this.state.resolved}}
        <pre>{{this.state.resolved}}</pre>
      {{else if this.state}}
        <p>The log is empty. git-mq keeps only the most recent logs.</p>
      {{/if}}
    </details>

    <style scoped>
      summary {
        cursor: pointer;
      }

      pre {
        max-height: 24rem;
        overflow: auto;
        padding: var(--padding-3);
        border-radius: var(--radius);
        border: 1px solid var(--border-color);
        font-size: 0.8125rem;
        white-space: pre-wrap;
      }
    </style>
  </template>
}
