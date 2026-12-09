import { StateBadge } from "./state-badge.gts";

import type { TOC } from "@ember/component/template-only";
import type { BisectNode } from "#app/bridge.ts";

/**
 * A failed batch splits in two until each failing item is alone.
 * Each level of the list is one split.
 */
const Node: TOC<{ Args: { node: BisectNode } }> = <template>
  <li>
    <div class="node">
      <StateBadge @label={{@node.outcome}} />
      <span class="node__items">
        {{#each @node.items as |id|}}
          <a href="/items/{{id}}">{{id}}</a>
        {{/each}}
      </span>
    </div>
    {{#if @node.children.length}}
      <ul>
        {{#each @node.children as |child|}}
          <Node @node={{child}} />
        {{/each}}
      </ul>
    {{/if}}
  </li>

  <style scoped>
    li {
      list-style: none;
      position: relative;
    }

    ul {
      padding-inline-start: 1.25rem;
      border-inline-start: 1px dashed var(--border-color);
      margin-inline-start: 0.75rem;
    }

    .node {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: var(--gap-2);
      padding-block: var(--padding-1);
    }

    .node__items {
      display: flex;
      flex-wrap: wrap;
      gap: var(--gap-2);
      font-family: ui-monospace, monospace;
      font-size: 0.875rem;
    }
  </style>
</template>;

export const BisectTree: TOC<{ Element: HTMLUListElement; Args: { tree: BisectNode } }> = <template>
  <ul class="bisect-tree" aria-label="Bisect steps" ...attributes>
    <Node @node={{@tree}} />
  </ul>

  <style scoped>
    .bisect-tree {
      padding: 0;
      margin: 0;
    }
  </style>
</template>;
