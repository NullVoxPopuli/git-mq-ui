import { FailureCard } from "#components/failure-card.gts";

import type { TOC } from "@ember/component/template-only";
import type { Snapshot } from "#app/bridge.ts";

<template>
  <header class="page-header">
    <h1>Failures</h1>
  </header>
  <p class="muted">
    A failed batch is bisected, so each card names the one commit that broke a gate. Retry puts it
    back in the queue, Claim takes it for a fixer, and Discard drops it.
  </p>

  {{#let @model.failures as |failures|}}
    {{#if failures.error}}
      <p class="error" role="alert">{{failures.error}}</p>
    {{else if failures.value.length}}
      <div class="cards">
        {{#each failures.value as |card|}}
          <FailureCard @card={{card}} @now={{@model.takenAt}} />
        {{/each}}
      </div>
    {{else}}
      <p>No failures. Every submitted commit landed or is still queued.</p>
    {{/if}}
  {{/let}}

  <style scoped>
    .cards {
      display: flex;
      flex-direction: column;
      gap: var(--gap-4);
    }
  </style>
</template> satisfies TOC<{ Args: { model: Snapshot } }>;
