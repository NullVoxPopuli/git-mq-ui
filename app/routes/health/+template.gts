import { StateBadge } from "#components/state-badge.gts";

import type { TOC } from "@ember/component/template-only";
import type { Snapshot } from "#app/bridge.ts";

const yesNo = (value: boolean) => (value ? "yes" : "no");

const okOrMissing = (value: boolean) => (value ? "ok" : "missing");

<template>
  <header class="page-header">
    <h1>Health</h1>
  </header>
  <p class="muted">The result of <code>git mq doctor</code>.</p>

  {{#let @model.doctor as |doctor|}}
    {{#if doctor.value}}
      {{#let doctor.value as |d|}}
        <dl class="facts">
          <dt>Repository</dt>
          <dd><code>{{d.repo_root}}</code></dd>
          <dt>Remote</dt>
          <dd>{{if d.remote d.remote "none"}}</dd>
          <dt>Target</dt>
          <dd><code>{{d.target_branch}}</code> at <code>{{d.target_sha}}</code></dd>
          <dt>Config</dt>
          <dd>{{d.config_source}}</dd>
          <dt>.mq.toml on target</dt>
          <dd><StateBadge @label={{okOrMissing d.trusted_config_on_target}} /></dd>
          <dt>Gates</dt>
          <dd>{{d.gates_count}}</dd>
          <dt>Paused</dt>
          <dd>{{yesNo d.paused}}</dd>
          <dt>Drain worktree</dt>
          <dd><StateBadge @label={{okOrMissing d.worktree_exists}} /></dd>
          <dt>Direct pushes</dt>
          <dd>{{d.direct_push_policy}}</dd>
          <dt>pre-push hook</dt>
          <dd><StateBadge @label={{d.pre_push_hook}} /> <code>{{d.pre_push_hook_path}}</code></dd>
          <dt>pre-commit hook</dt>
          <dd><StateBadge @label={{d.pre_commit_hook}} />
            <code>{{d.pre_commit_hook_path}}</code></dd>
        </dl>
      {{/let}}
    {{else}}
      <p class="error" role="alert">{{doctor.error}}</p>
    {{/if}}
  {{/let}}

  <style scoped>
    .facts {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: var(--gap-2) var(--gap-4);
      align-items: baseline;
    }

    dt {
      opacity: 0.75;
    }

    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
  </style>
</template> satisfies TOC<{ Args: { model: Snapshot } }>;
