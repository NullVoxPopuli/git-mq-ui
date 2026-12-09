import { BisectTree } from "#components/bisect-tree.gts";
import { LogView } from "#components/log-view.gts";
import { StateBadge } from "#components/state-badge.gts";
import { ago, seconds, shortSha } from "#utils/format.ts";

import type { TOC } from "@ember/component/template-only";
import type { Batch, Snapshot } from "#app/bridge.ts";

const logLabel = (gate: string) => `Gate log: ${gate}`;

const isLatest = (batch: Batch, all: Batch[]) => all[0] === batch;

<template>
  <header class="page-header">
    <h1>Batches</h1>
  </header>
  <p class="muted">
    Each drain tests a batch of queued commits together. When a batch fails, git-mq splits it until
    it finds the commits that break, and lands the rest.
  </p>

  {{#each @model.batches as |batch|}}
    <section
      id="batch-{{batch.number}}"
      class="batch surface"
      aria-labelledby="batch-{{batch.number}}-title"
    >
      <header class="batch__header">
        <h2 id="batch-{{batch.number}}-title">Batch #{{batch.number}}</h2>
        {{#if batch.bisects}}
          <StateBadge @label="bisected" />
        {{/if}}
        <span class="muted">
          {{ago batch.finishedAt @model.takenAt}}, verify
          {{seconds batch.verifySecs}}
        </span>
      </header>

      <p>
        {{batch.size}}
        tested,
        {{batch.landed}}
        landed,
        {{batch.quarantined}}
        quarantined{{#if batch.conflicts}}, {{batch.conflicts}} with conflicts{{/if}}.
      </p>

      {{#if (isLatest batch @model.batches)}}
        {{#if batch.bisects}}
          {{#if @model.lastBisectTree}}
            <BisectTree @tree={{@model.lastBisectTree}} />
          {{/if}}
        {{/if}}
      {{/if}}

      <ul class="batch__items">
        {{#each batch.items as |item|}}
          <li>
            <StateBadge @label={{item.outcome}} />
            <a href="/items/{{item.id}}">{{item.id}}</a>
            {{#if item.sha}}<code>{{shortSha item.sha}}</code>{{/if}}
            {{#if item.detail}}<span class="muted">{{item.detail}}</span>{{/if}}
          </li>
        {{/each}}
      </ul>

      {{#each batch.logs as |gateLog|}}
        <LogView @path={{gateLog.path}} @label={{logLabel gateLog.gate}} />
      {{/each}}
    </section>
  {{else}}
    <p>No batches yet. Run a drain to test the queue.</p>
  {{/each}}

  <style scoped>
    .batch {
      padding: var(--padding-3) var(--padding-4);
      border: 1px solid var(--border-color);
      border-radius: calc(var(--radius) * 2);
      margin-block-end: var(--gap-4);
    }

    .batch__header {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: var(--gap-3);

      & h2 {
        margin: 0;
      }
    }

    .batch__items {
      display: flex;
      flex-direction: column;
      gap: var(--gap-2);
      padding: 0;
      list-style: none;
    }

    .batch__items li {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: var(--gap-2);
    }
  </style>
</template> satisfies TOC<{ Args: { model: Snapshot } }>;
