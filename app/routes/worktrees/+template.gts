import { WorktreeTree } from "#components/worktree-tree.gts";

import type { TOC } from "@ember/component/template-only";
import type { Snapshot } from "#app/bridge.ts";

<template>
  <header class="page-header">
    <h1>Worktrees</h1>
  </header>
  <p class="muted">
    Leased worktrees from
    <code>git mq wt new</code>. A worktree made with
    <code>--from</code>
    sits under its parent and lands after it.
  </p>

  {{#let @model.worktrees as |dag|}}
    {{#if dag.error}}
      <p class="error" role="alert">{{dag.error}}</p>
    {{else if dag.value.nodes.length}}
      {{#if dag.value.ready.length}}
        <p>Ready to submit: {{#each dag.value.ready as |name|}}<code>{{name}}</code> {{/each}}</p>
      {{/if}}
      {{#if dag.value.claimable.length}}
        <p>Claimable: {{#each dag.value.claimable as |name|}}<code>{{name}}</code> {{/each}}</p>
      {{/if}}
      <WorktreeTree @nodes={{dag.value.nodes}} @now={{@model.takenAt}} />
    {{else}}
      <p>No leased worktrees.</p>
    {{/if}}
  {{/let}}
</template> satisfies TOC<{ Args: { model: Snapshot } }>;
