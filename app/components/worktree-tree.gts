import { ago } from "#app/utils/format.ts";

import { StateBadge } from "./state-badge.gts";

import type { TOC } from "@ember/component/template-only";
import type { DagNode } from "#app/bridge.ts";

/**
 * A worktree made with `--from` is a child of its parent,
 * and lands after it.
 */
export function rootsOf(nodes: DagNode[]) {
  const names = new Set(nodes.map((node) => node.name));

  return nodes.filter((node) => !node.from.some((parent) => names.has(parent)));
}

function childrenOf(node: DagNode, nodes: DagNode[]) {
  return nodes.filter((each) => each.from[0] === node.name);
}

const stateOf = (node: DagNode) => {
  if (node.expired) return "expired";
  if (node.landed) return "landed";
  if (node.archived) return "archived";

  return node.state;
};

const Node: TOC<{ Args: { node: DagNode; nodes: DagNode[]; now: number } }> = <template>
  <li>
    <article class="node surface" aria-labelledby="wt-{{@node.name}}">
      <header class="node__header">
        <h3 id="wt-{{@node.name}}">{{@node.name}}</h3>
        <StateBadge @label={{stateOf @node}} />
        {{#if @node.queue_state}}
          <StateBadge @label={{@node.queue_state}} />
        {{/if}}
      </header>
      <dl>
        <dt>Branch</dt>
        <dd><code>{{@node.branch}}</code></dd>
        {{#if @node.owner}}
          <dt>Owner</dt>
          <dd>{{@node.owner}}</dd>
        {{/if}}
        {{#if @node.deps.length}}
          <dt>Lands after</dt>
          <dd>{{#each @node.deps as |dep|}}<code>{{dep}}</code> {{/each}}</dd>
        {{/if}}
        {{#if @node.submitted_item_id}}
          <dt>Queue item</dt>
          <dd><a href="/items/{{@node.submitted_item_id}}">{{@node.submitted_item_id}}</a></dd>
        {{/if}}
        {{#if @node.failure_id}}
          <dt>Failure</dt>
          <dd><a href="/items/{{@node.failure_id}}">{{@node.failure_id}}</a></dd>
        {{/if}}
        <dt>Lease ends</dt>
        <dd>{{ago @node.expires_at @now}}</dd>
        <dt>Path</dt>
        <dd><code>{{@node.path}}</code></dd>
      </dl>
    </article>
    {{#let (childrenOf @node @nodes) as |children|}}
      {{#if children.length}}
        <ul>
          {{#each children as |child|}}
            <Node @node={{child}} @nodes={{@nodes}} @now={{@now}} />
          {{/each}}
        </ul>
      {{/if}}
    {{/let}}
  </li>

  <style scoped>
    li {
      list-style: none;
    }

    ul {
      padding-inline-start: 1.5rem;
      margin-inline-start: 0.75rem;
      border-inline-start: 1px dashed var(--border-color);
    }

    .node {
      padding: var(--padding-3) var(--padding-4);
      border: 1px solid var(--border-color);
      border-radius: calc(var(--radius) * 2);
      margin-block: var(--gap-2);
    }

    .node__header {
      display: flex;
      align-items: baseline;
      gap: var(--gap-2);
    }

    h3 {
      margin: 0;
      font-size: 1rem;
      font-family: ui-monospace, monospace;
    }

    dl {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: var(--gap-1) var(--gap-4);
      margin: var(--gap-2) 0 0;
      font-size: 0.875rem;
    }

    dt {
      opacity: 0.75;
    }

    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
  </style>
</template>;

export const WorktreeTree: TOC<{ Args: { nodes: DagNode[]; now: number } }> = <template>
  <ul class="tree" aria-label="Worktrees">
    {{#each (rootsOf @nodes) as |node|}}
      <Node @node={{node}} @nodes={{@nodes}} @now={{@now}} />
    {{/each}}
  </ul>

  <style scoped>
    .tree {
      padding: 0;
      margin: 0;
    }
  </style>
</template>;
