import { ago, shortSha } from "#app/utils/format.ts";

import { LogView } from "./log-view.gts";
import { MqAction } from "./mq-action.gts";
import { StateBadge } from "./state-badge.gts";

import type { TOC } from "@ember/component/template-only";
import type { FailureCard as Card } from "#app/bridge.ts";

/**
 * The same <= 2 KB card that `git mq failures` prints for an agent.
 */
export const FailureCard: TOC<{ Args: { card: Card; now: number } }> = <template>
  <article class="card surface" aria-labelledby="failure-{{@card.item_id}}">
    <header class="card__header">
      <h3 id="failure-{{@card.item_id}}">
        <a href="/items/{{@card.item_id}}">{{@card.item_id}}</a>
      </h3>
      <StateBadge @label={{@card.reason}} />
      {{#if @card.timestamp}}
        <span class="card__when">{{ago @card.timestamp @now}}</span>
      {{/if}}
    </header>

    <p class="card__summary">{{@card.summary}}</p>

    <dl class="card__facts">
      <dt>Gate</dt>
      <dd>{{@card.gate}}{{#if @card.exit_code}} (exit {{@card.exit_code}}){{/if}}</dd>
      <dt>Commit</dt>
      <dd><code>{{shortSha @card.sha}}</code> on <code>{{shortSha @card.base_sha}}</code></dd>
      {{#if @card.submitted_by}}
        <dt>Submitted by</dt>
        <dd>{{@card.submitted_by}}</dd>
      {{/if}}
      {{#if @card.session}}
        <dt>Session</dt>
        <dd><code>{{@card.session}}</code></dd>
      {{/if}}
      {{#if @card.worktree_path}}
        <dt>Worktree</dt>
        <dd><code>{{@card.worktree_path}}</code></dd>
      {{/if}}
      <dt>Next step</dt>
      <dd>{{@card.next_action}}</dd>
    </dl>

    {{#if @card.tail}}
      <pre class="card__tail" aria-label="Last lines of output">{{@card.tail}}</pre>
    {{/if}}

    <p class="card__retry">
      <code>{{@card.retry_command}}</code>
    </p>

    {{#if @card.log_path}}
      <LogView @path={{@card.log_path}} @label="Full gate log" />
    {{/if}}

    <footer class="card__actions">
      <MqAction @action="retry" @id={{@card.item_id}} @label="Retry" @variant="primary" />
      <MqAction @action="claim" @id={{@card.item_id}} @label="Claim" />
      <MqAction @action="cancel" @id={{@card.item_id}} @label="Discard" @confirm={{true}} />
    </footer>
  </article>

  <style scoped>
    .card {
      display: flex;
      flex-direction: column;
      gap: var(--gap-3);
      padding: var(--padding-4);
      border: 1px solid var(--border-color);
      border-inline-start: 4px solid light-dark(#cf222e, #f85149);
      border-radius: calc(var(--radius) * 2);
    }

    .card__header {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: var(--gap-3);
    }

    h3 {
      margin: 0;
      font-size: 1rem;
      font-family: ui-monospace, monospace;
    }

    .card__when {
      margin-inline-start: auto;
      opacity: 0.75;
      font-size: 0.875rem;
    }

    .card__summary {
      margin: 0;
      font-weight: 600;
    }

    .card__facts {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: var(--gap-1) var(--gap-4);
      margin: 0;
      font-size: 0.875rem;
    }

    dt {
      opacity: 0.75;
    }

    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }

    .card__tail {
      margin: 0;
      padding: var(--padding-3);
      max-height: 14rem;
      overflow: auto;
      border-radius: var(--radius);
      border: 1px solid var(--border-color);
      font-size: 0.8125rem;
      white-space: pre-wrap;
    }

    .card__retry {
      margin: 0;
      font-size: 0.8125rem;
      overflow-wrap: anywhere;
    }

    .card__actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--gap-2);
    }
  </style>
</template>;
