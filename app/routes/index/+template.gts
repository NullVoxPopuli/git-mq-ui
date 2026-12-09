import { MqAction } from "#components/mq-action.gts";
import { BisectFlow, QueueFlow } from "#components/queue-flow.gts";
import { Stat } from "#components/stat.gts";
import { StateBadge } from "#components/state-badge.gts";
import { ago, shortSha } from "#utils/format.ts";

import type { TOC } from "@ember/component/template-only";
import type { Snapshot } from "#app/bridge.ts";

const toneOfFailures = (count: number) => (count > 0 ? "bad" : undefined);

const recentFailures = (snapshot: Snapshot) => snapshot.failures.value?.slice(0, 3) ?? [];

<template>
  {{#let @model as |snapshot|}}
    {{#if snapshot.status.value}}
      {{#let snapshot.status.value as |status|}}
        <header class="page-header">
          <h1>Overview</h1>
          <MqAction @action="drain" @label="Drain once" @variant="primary" />
        </header>

        <p class="next surface" aria-label="Next step">
          <span class="next__label">Next</span>
          {{status.next_action}}
        </p>

        {{#if status.active_batch}}
          <p class="muted">
            Batch #{{status.active_batch.batch_number}}
            started
            {{ago status.active_batch.started_at snapshot.takenAt}}
            on
            <code>{{shortSha status.active_batch.base_sha}}</code>.
          </p>
        {{/if}}
        <QueueFlow @snapshot={{snapshot}} />

        <div class="tiles">
          <Stat @label="Queued" @value={{status.counts.queued}} />
          <Stat @label="Testing" @value={{status.counts.testing}} />
          <Stat @label="Landed" @value={{status.counts.landed}} @tone="good" />
          <Stat
            @label="Quarantined"
            @value={{status.counts.quarantined}}
            @tone={{toneOfFailures status.counts.quarantined}}
          />
          <Stat
            @label="Behind {{status.target_branch}}"
            @value={{status.behind_target}}
            @detail={{shortSha status.target_sha}}
          />
          <Stat
            @label="Batch size"
            @value={{status.stats.effective_batch_size}}
            @detail="{{status.stats.consecutive_failures}} failing in a row"
          />
        </div>

        {{#if status.paused}}
          <p class="paused" role="status">The queue is paused. Submits still enqueue.</p>
        {{/if}}

        {{#if snapshot.lastBisectTree}}
          <h2>Last bisect</h2>
          <BisectFlow @tree={{snapshot.lastBisectTree}} />
        {{/if}}

        {{#if snapshot.failures.value.length}}
          <h2>Failures</h2>
          <ul class="failures">
            {{#each (recentFailures snapshot) as |card|}}
              <li>
                <a href="/items/{{card.item_id}}">{{card.item_id}}</a>
                <StateBadge @label={{card.reason}} />
                <span>{{card.summary}}</span>
              </li>
            {{/each}}
          </ul>
          <a href="/failures">All failure cards</a>
        {{/if}}
      {{/let}}
    {{else}}
      <h1>Overview</h1>
      <p class="error" role="alert">{{snapshot.status.error}}</p>
    {{/if}}
  {{/let}}

  <style scoped>
    .next {
      display: flex;
      gap: var(--gap-3);
      align-items: baseline;
      padding: var(--padding-3) var(--padding-4);
      border: 1px solid var(--border-color);
      border-radius: calc(var(--radius) * 2);
      margin-block: 0 var(--gap-4);
    }

    .next__label {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      opacity: 0.75;
    }

    .paused {
      font-weight: 600;
    }

    .batch {
      padding: var(--padding-3) var(--padding-4);
      border: 1px solid var(--border-color);
      border-radius: calc(var(--radius) * 2);

      & p {
        margin-block-start: 0;
      }
    }

    .gates,
    .items,
    .failures {
      display: flex;
      flex-direction: column;
      gap: var(--gap-2);
      padding: 0;
      list-style: none;
    }

    .gates li,
    .failures li {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: var(--gap-2);
    }
  </style>
</template> satisfies TOC<{ Args: { model: Snapshot } }>;
