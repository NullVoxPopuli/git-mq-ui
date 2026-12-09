import "ember-xyflow/style.css";
import "#app/styles/queue-flow.css";

import Component from "@glimmer/component";
import { service } from "@ember/service";
import { htmlSafe } from "@ember/template";

import { colorScheme } from "ember-primitives/color-scheme";
import { Background, Controls, EmberFlow, Handle, Position } from "ember-xyflow";

import { seconds, shortSha } from "#utils/format.ts";
import { bisectGraph, queueGraph } from "#utils/queue-graph.ts";

import { StateBadge } from "./state-badge.gts";

import type { TOC } from "@ember/component/template-only";
import type RouterService from "@ember/routing/router-service";
import type { BisectNode, Snapshot } from "#app/bridge.ts";
import type {
  BatchData,
  BisectFlowNode,
  ItemData,
  LaneData,
  LeaseData,
  TargetData,
} from "#utils/queue-graph.ts";
import type { Node, NodeProps } from "ember-xyflow";

const reasonOf = (data: ItemData) =>
  data.item.state.state === "quarantined" ? data.item.state.reason : undefined;

const ItemNode: TOC<{ Args: NodeProps<Node<ItemData, "item">> }> = <template>
  <Handle @type="target" @position={{Position.Left}} />
  <div class="qf-card" data-state={{@data.item.state.state}}>
    <a class="qf-card__title nodrag nopan" href="/items/{{@data.item.id}}">
      {{if @data.item.title @data.item.title @data.item.slug}}
    </a>
    <div class="qf-card__meta">
      <StateBadge @label={{@data.item.state.state}} @reason={{reasonOf @data}} />
      {{#if @data.item.submitted_by}}
        <span>{{@data.item.submitted_by}}</span>
      {{/if}}
    </div>
  </div>
  <Handle @type="source" @position={{Position.Right}} />
</template>;

const LeaseNode: TOC<{ Args: NodeProps<Node<LeaseData, "lease">> }> = <template>
  <Handle @type="target" @position={{Position.Left}} />
  <div class="qf-card qf-card--lease" data-expired={{@data.lease.expired}}>
    <a class="qf-card__title nodrag nopan" href="/worktrees">{{@data.lease.name}}</a>
    <div class="qf-card__meta">
      <code>{{@data.lease.branch}}</code>
      {{#if @data.lease.owner}}<span>{{@data.lease.owner}}</span>{{/if}}
    </div>
  </div>
  <Handle @type="source" @position={{Position.Right}} />
  <Handle @type="source" @position={{Position.Bottom}} @id="below" class="qf-handle--below" />
</template>;

const BatchNode: TOC<{ Args: NodeProps<Node<BatchData, "batch">> }> = <template>
  <Handle @type="target" @position={{Position.Left}} />
  <div class="qf-batch" data-active={{if @data.number "true"}}>
    {{#if @data.number}}
      <ol class="qf-batch__gates" aria-label="Gates">
        {{#each @data.gates as |gate|}}
          <li data-status={{gate.status}}>
            <span class="qf-batch__gate-name">{{gate.name}}</span>
            <span class="qf-batch__gate-time">{{seconds gate.elapsed}}</span>
          </li>
        {{/each}}
      </ol>
    {{else}}
      <p class="qf-batch__idle">No batch is running</p>
    {{/if}}
  </div>
  <Handle @type="source" @position={{Position.Right}} />
</template>;

const TargetNode: TOC<{ Args: NodeProps<Node<TargetData, "target">> }> = <template>
  <Handle @type="target" @position={{Position.Left}} />
  <div class="qf-card qf-card--target">
    <span class="qf-card__title">{{@data.branch}}</span>
    <div class="qf-card__meta">
      <code>{{shortSha @data.sha}}</code>
      {{#if @data.paused}}<StateBadge @label="paused" />{{/if}}
    </div>
  </div>
</template>;

const LaneNode: TOC<{ Args: NodeProps<Node<LaneData, "lane">> }> = <template>
  <span class="qf-lane">{{@data.label}}</span>
</template>;

const nodeTypes = {
  item: ItemNode,
  lease: LeaseNode,
  batch: BatchNode,
  target: TargetNode,
  lane: LaneNode,
};

const fitViewOptions = { padding: 0.08 };

/**
 * A new snapshot arrives every 2 seconds.
 * The flow gets new arrays only when the graph changed,
 * so cards are not measured again for nothing.
 */
function stableGraph<T>() {
  let last: { key: string; value: T } | undefined;

  return (value: T) => {
    const key = JSON.stringify(value);

    if (last?.key !== key) last = { key, value };

    return last.value;
  };
}

const themeOf = () => (colorScheme.isDark ? "dark" : "light");

/**
 * Nodes that cannot be selected or dragged get no pointer events,
 * unless the flow has a click handler. The card links need the clicks.
 */
function linkOf(node: { type?: string; data: Record<string, unknown> }) {
  if (node.type === "item") return `/items/${(node.data as ItemData).item.id}`;
  if (node.type === "lease") return "/worktrees";

  if (node.type === "bisect") {
    const [only] = (node.data as BisectFlowNode["data"]).items;

    return only ? `/items/${only}` : undefined;
  }

  return undefined;
}

class Flow<Args extends object> extends Component<{ Element: HTMLDivElement; Args: Args }> {
  @service declare router: RouterService;

  open = ({
    event,
    node,
  }: {
    event: MouseEvent;
    node: { type?: string; data: Record<string, unknown> };
  }) => {
    /**
     * A click on a link in the card already navigates.
     */
    if ((event.target as Element).closest("a")) return;

    const url = linkOf(node);

    if (url) void this.router.transitionTo(url);
  };
}

export class QueueFlow extends Flow<{ snapshot: Snapshot }> {
  #stable = stableGraph<ReturnType<typeof queueGraph>>();

  get graph() {
    return this.#stable(queueGraph(this.args.snapshot));
  }

  <template>
    <div class="qf" role="region" aria-label="Queue map" ...attributes>
      <EmberFlow
        @nodes={{this.graph.nodes}}
        @edges={{this.graph.edges}}
        @nodeTypes={{nodeTypes}}
        @nodesDraggable={{false}}
        @nodesConnectable={{false}}
        @elementsSelectable={{false}}
        @onNodeClick={{this.open}}
        @fitView={{true}}
        @fitViewOptions={{fitViewOptions}}
        @minZoom={{0.2}}
        @forceColorMode={{(themeOf)}}
      >
        <Background @gap={{18}} />
        <Controls @showInteractive={{false}} />
      </EmberFlow>
    </div>
  </template>
}

const BisectNodeView: TOC<{
  Args: NodeProps<BisectFlowNode>;
}> = <template>
  <Handle @type="target" @position={{Position.Top}} />
  <div class="qf-card" data-state={{@data.outcome}}>
    <StateBadge @label={{@data.outcome}} />
    <ul class="qf-card__items">
      {{#each @data.items as |id|}}
        <li><a class="nodrag nopan" href="/items/{{id}}">{{id}}</a></li>
      {{/each}}
    </ul>
  </div>
  <Handle @type="source" @position={{Position.Bottom}} />
</template>;

const bisectNodeTypes = { bisect: BisectNodeView };

export class BisectFlow extends Flow<{ tree: BisectNode }> {
  #stable = stableGraph<ReturnType<typeof bisectGraph>>();

  get graph() {
    return this.#stable(bisectGraph(this.args.tree));
  }

  get height() {
    const depth = this.graph.nodes.reduce((deepest, node) => Math.max(deepest, node.position.y), 0);

    return htmlSafe(`height: ${Math.min(32, Math.max(14, depth / 16 + 12))}rem`);
  }

  <template>
    <div class="qf" role="region" aria-label="Bisect steps" style={{this.height}} ...attributes>
      <EmberFlow
        @nodes={{this.graph.nodes}}
        @edges={{this.graph.edges}}
        @nodeTypes={{bisectNodeTypes}}
        @nodesDraggable={{false}}
        @nodesConnectable={{false}}
        @elementsSelectable={{false}}
        @onNodeClick={{this.open}}
        @fitView={{true}}
        @fitViewOptions={{fitViewOptions}}
        @zoomOnScroll={{false}}
        @preventScrolling={{false}}
        @forceColorMode={{(themeOf)}}
      >
        <Background @gap={{18}} />
      </EmberFlow>
    </div>
  </template>
}
