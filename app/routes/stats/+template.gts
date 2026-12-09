import { Stat } from "#components/stat.gts";
import { decimal, percent, seconds } from "#utils/format.ts";

import type { TOC } from "@ember/component/template-only";
import type { LatencyDist, Snapshot } from "#app/bridge.ts";

const failureTone = (rate: number) => (rate > 0.2 ? "bad" : undefined);

const fixes = (done: number, dispatched: number) => `${done} of ${dispatched}`;

const Latency: TOC<{ Args: { label: string; dist: LatencyDist } }> = <template>
  <table class="latency">
    <caption>{{@label}}</caption>
    <thead>
      <tr>
        <th scope="col">count</th>
        <th scope="col">min</th>
        <th scope="col">p50</th>
        <th scope="col">p95</th>
        <th scope="col">p99</th>
        <th scope="col">max</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>{{@dist.count}}</td>
        <td>{{seconds @dist.min_secs}}</td>
        <td>{{seconds @dist.p50_secs}}</td>
        <td>{{seconds @dist.p95_secs}}</td>
        <td>{{seconds @dist.p99_secs}}</td>
        <td>{{seconds @dist.max_secs}}</td>
      </tr>
    </tbody>
  </table>

  <style scoped>
    .latency {
      border-collapse: collapse;
      margin-block-end: var(--gap-4);
      font-variant-numeric: tabular-nums;
    }

    caption {
      text-align: start;
      font-weight: 600;
      padding-block-end: var(--gap-2);
    }

    th,
    td {
      padding: var(--padding-1) var(--padding-4);
      border-bottom: 1px solid var(--border-color);
      text-align: end;
    }

    th {
      font-weight: 500;
      opacity: 0.75;
    }
  </style>
</template>;

<template>
  <header class="page-header">
    <h1>Stats</h1>
  </header>

  {{#let @model.stats as |stats|}}
    {{#if stats.value}}
      {{#let stats.value as |s|}}
        <h2>Traffic</h2>
        <div class="tiles">
          <Stat @label="Submitted" @value={{s.total_submitted}} />
          <Stat @label="Landed" @value={{s.landed}} @tone="good" />
          <Stat
            @label="Batches"
            @value={{s.batches_total}}
            @detail="{{decimal s.avg_batch_size}} items each"
          />
          <Stat
            @label="Landed per hour"
            @value={{decimal s.landed_per_hr}}
            @detail="{{decimal s.active_landed_per_hr}} while active"
          />
          <Stat @label="Best hour" @value={{s.peak_1h_landed}} />
        </div>

        <h2>Errors</h2>
        <div class="tiles">
          <Stat
            @label="Failure rate"
            @value={{percent s.failure_rate}}
            @tone={{failureTone s.failure_rate}}
          />
          <Stat
            @label="Gate failures"
            @value={{s.gate_failure_count}}
            @detail={{percent s.gate_failure_rate}}
          />
          <Stat
            @label="Conflicts"
            @value={{s.conflict_count}}
            @detail={{percent s.conflict_rate}}
          />
          <Stat @label="Bisects" @value={{s.history.bisects}} />
          <Stat
            @label="Fixes done"
            @value={{fixes s.history.fixes_completed s.history.fixes_dispatched}}
            @detail="{{s.history.fixes_failed}} failed"
          />
        </div>

        <h2>Saturation</h2>
        <div class="tiles">
          <Stat
            @label="Queue depth"
            @value={{s.queue_depth}}
            @detail="{{s.queued}} queued, {{s.testing}} testing"
          />
          <Stat @label="Batch size now" @value={{s.effective_batch_size}} />
          <Stat @label="Failing batches in a row" @value={{s.consecutive_failures}} />
        </div>

        <h2>Latency</h2>
        <Latency @label="Verify" @dist={{s.verify_latency}} />
        <Latency @label="Wait in queue" @dist={{s.wait_latency}} />

        <h2>Worktrees</h2>
        <div class="tiles">
          <Stat
            @label="Created"
            @value={{s.history.wt_created}}
            @detail="{{s.history.wt_stacked}} stacked"
          />
          <Stat @label="Pruned" @value={{s.history.wt_pruned}} />
          <Stat @label="Archived" @value={{s.history.wt_archived}} />
          <Stat @label="Claims" @value={{s.history.claims}} />
        </div>
      {{/let}}
    {{else}}
      <p class="error" role="alert">{{stats.error}}</p>
    {{/if}}
  {{/let}}

  {{#let @model.globalStats.value as |g|}}
    {{#if g}}
      <h2>All repositories on this machine</h2>
      <div class="tiles">
        <Stat @label="Repositories" @value={{g.repos_count}} />
        <Stat @label="Submitted" @value={{g.submits}} />
        <Stat @label="Landed" @value={{g.landed}} @tone="good" />
        <Stat @label="Quarantined" @value={{g.quarantined}} />
        <Stat @label="Batches" @value={{g.batches}} />
      </div>
    {{/if}}
  {{/let}}
</template> satisfies TOC<{ Args: { model: Snapshot } }>;
