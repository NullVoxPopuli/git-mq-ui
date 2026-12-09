import { Timeline } from "nvp.ui/timeline";

import { FailureCard } from "#components/failure-card.gts";
import { MqAction } from "#components/mq-action.gts";
import { StateBadge } from "#components/state-badge.gts";
import { ago, seconds, shortSha } from "#utils/format.ts";

import type { ItemModel } from "./+route.ts";
import type { TOC } from "@ember/component/template-only";
import type { ItemState } from "#app/bridge.ts";

const statusOf = (kind: string) => (kind === "landed" ? "complete" : "incomplete");

const indicatorOf = (kind: string) =>
  kind === "landed" ? "✓" : kind === "quarantined" ? "✕" : "•";

const reasonOf = (state: ItemState) => (state.state === "quarantined" ? state.reason : undefined);

const isQueued = (state: string) => state === "queued";

<template>
  {{#if @model.item}}
    {{#let @model.item as |item|}}
      <header class="page-header">
        <h1>{{if item.title item.title item.slug}}</h1>
        <StateBadge @label={{item.state.state}} @reason={{reasonOf item.state}} />
        {{#if (isQueued item.state.state)}}
          <MqAction @action="cancel" @id={{item.id}} @label="Cancel" @confirm={{true}} />
        {{/if}}
      </header>

      <dl class="facts">
        <dt>Id</dt>
        <dd><code>{{item.id}}</code></dd>
        <dt>Branch</dt>
        <dd><code>{{item.branch}}</code></dd>
        <dt>Commit</dt>
        <dd><code>{{item.sha}}</code></dd>
        {{#if item.base_sha}}
          <dt>Base</dt>
          <dd><code>{{shortSha item.base_sha}}</code></dd>
        {{/if}}
        {{#if item.landed_sha}}
          <dt>Landed as</dt>
          <dd><code>{{item.landed_sha}}</code></dd>
        {{/if}}
        <dt>Priority</dt>
        <dd>{{item.priority}}</dd>
        {{#if item.after.length}}
          <dt>After</dt>
          <dd>
            {{#each item.after as |dep|}}
              <a href="/items/{{dep}}">{{dep}}</a>
            {{/each}}
          </dd>
        {{/if}}
        {{#if item.submitted_by}}
          <dt>Submitted by</dt>
          <dd>{{item.submitted_by}}</dd>
        {{/if}}
        {{#if item.session}}
          <dt>Session</dt>
          <dd><code>{{item.session}}</code></dd>
        {{/if}}
        {{#if item.lease_id}}
          <dt>Worktree</dt>
          <dd><a href="/worktrees">{{item.lease_id}}</a></dd>
        {{/if}}
        <dt>Submitted</dt>
        <dd>{{ago item.submitted_at @model.now}}</dd>
        {{#if item.finished_at}}
          <dt>Finished</dt>
          <dd>{{ago item.finished_at @model.now}}</dd>
        {{/if}}
        {{#if item.verify_secs}}
          <dt>Verify time</dt>
          <dd>{{seconds item.verify_secs}}</dd>
        {{/if}}
        {{#if item.repro_cmd}}
          <dt>Repro</dt>
          <dd><code>{{item.repro_cmd}}</code></dd>
        {{/if}}
      </dl>

      {{#if @model.failure}}
        <h2>Failure card</h2>
        <FailureCard @card={{@model.failure}} @now={{@model.now}} />
      {{else if item.failure_summary}}
        <h2>Failure</h2>
        <pre class="block">{{item.failure_summary}}</pre>
      {{/if}}

      <h2>Commit</h2>
      {{#if @model.commit.value}}
        <p class="muted">{{@model.commit.value.author}}, {{@model.commit.value.date}}</p>
        <pre class="block">{{@model.commit.value.message}}</pre>
        <pre class="block">{{@model.commit.value.stat}}</pre>
      {{else if @model.commit.error}}
        <p class="error" role="alert">{{@model.commit.error}}</p>
      {{/if}}

      {{#if @model.batches.length}}
        <h2>Batches</h2>
        <ul>
          {{#each @model.batches as |batch|}}
            <li><a href="/batches#batch-{{batch.number}}">Batch #{{batch.number}}</a></li>
          {{/each}}
        </ul>
      {{/if}}

      <h2>History</h2>
      <Timeline as |Item|>
        {{#each @model.events as |event|}}
          <Item @status={{statusOf event.kind}} @indicator={{indicatorOf event.kind}}>
            <strong>{{event.kind}}</strong>
            <span class="muted">{{ago event.ts @model.now}}</span>
            {{#if event.batch_number}}in batch #{{event.batch_number}}{{/if}}
            {{#if event.detail}}<div>{{event.detail}}</div>{{/if}}
          </Item>
        {{/each}}
      </Timeline>
    {{/let}}
  {{else}}
    <h1>{{@model.id}}</h1>
    <p>This item is not in the queue state. git-mq can prune old items.</p>
  {{/if}}

  <style scoped>
    .facts {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: var(--gap-1) var(--gap-4);
      margin: 0;
    }

    dt {
      opacity: 0.75;
    }

    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }

    .block {
      padding: var(--padding-3);
      border-radius: var(--radius);
      border: 1px solid var(--border-color);
      font-size: 0.8125rem;
      white-space: pre-wrap;
      overflow: auto;
    }
  </style>
</template> satisfies TOC<{ Args: { model: ItemModel } }>;
