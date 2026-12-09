import type { BisectNode, DagNode, QueueItem, Snapshot } from "#app/bridge.ts";
import type { Edge, Node } from "ember-xyflow";

/**
 * The queue as a left-to-right graph:
 *
 *   worktrees → queued → the active batch → landed / quarantined → target branch
 *
 * Positions come from fixed columns, so a refresh never moves a card
 * unless its state changed.
 */

export const CARD_WIDTH = 220;

const CARD_HEIGHT = 64;
const GAP = 56;
const COLUMN = CARD_WIDTH + GAP;
const INDENT = 24;
const ROW = 84;
const TOP = 48;
const RECENT_LANDED = 6;

export interface ItemData extends Record<string, unknown> {
  item: QueueItem;
}

export interface LeaseData extends Record<string, unknown> {
  lease: DagNode;
}

export interface BatchData extends Record<string, unknown> {
  number: number | null;
  gates: { name: string; status: string; elapsed: number }[];
}

export interface TargetData extends Record<string, unknown> {
  branch: string;
  sha: string;
  behind: number;
  paused: boolean;
}

export interface LaneData extends Record<string, unknown> {
  label: string;
}

export type QueueNode =
  | Node<ItemData, "item">
  | Node<LeaseData, "lease">
  | Node<BatchData, "batch">
  | Node<TargetData, "target">
  | Node<LaneData, "lane">;

export interface QueueGraph {
  nodes: QueueNode[];
  edges: Edge[];
}

const PRIORITY_ORDER = { urgent: 0, high: 1, normal: 2, low: 3 };

function byQueueOrder(a: QueueItem, b: QueueItem) {
  return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.submitted_at - b.submitted_at;
}

const fixed = { draggable: false, connectable: false, selectable: false } as const;

/**
 * ember-xyflow gives a node that cannot be selected or dragged no pointer events,
 * even with a click handler on the flow. A node's own style wins, so cards that
 * open a page ask for the clicks back.
 */
const clickable = { ...fixed, style: { pointerEvents: "all" } } as const;

function lane(id: string, label: string, x: number): QueueNode {
  return { id: `lane-${id}`, type: "lane", position: { x, y: 0 }, data: { label }, ...fixed };
}

function itemNode(item: QueueItem, x: number, y: number, parentId?: string): QueueNode {
  return {
    id: `item-${item.id}`,
    type: "item",
    position: { x, y },
    data: { item },
    ...(parentId ? { parentId, extent: "parent" as const } : {}),
    ...clickable,
  };
}

/**
 * Worktrees in stack order: each parent, then the worktrees stacked on it.
 */
function stackOrder(leases: DagNode[]) {
  const names = new Set(leases.map((lease) => lease.name));
  const result: { lease: DagNode; depth: number }[] = [];
  const seen = new Set<string>();

  const visit = (lease: DagNode, depth: number) => {
    if (seen.has(lease.name)) return;

    seen.add(lease.name);
    result.push({ lease, depth });

    for (const child of leases) {
      if (child.from[0] === lease.name) visit(child, depth + 1);
    }
  };

  for (const lease of leases) {
    if (!lease.from.some((parent) => names.has(parent))) visit(lease, 0);
  }

  /**
   * A cycle has no root, so anything left over goes at the end.
   */
  for (const lease of leases) visit(lease, 0);

  return result;
}

export function queueGraph(snapshot: Snapshot): QueueGraph {
  const status = snapshot.status.value;
  const leases = (snapshot.worktrees.value?.nodes ?? []).filter(
    (lease) => !lease.landed && !lease.archived,
  );

  if (!status) return { nodes: [], edges: [] };

  const nodes: QueueNode[] = [];
  const edges: Edge[] = [];
  const shown = new Set<string>();

  /**
   * Worktrees in one column. A stacked worktree is indented under its parent.
   */
  const stacked = stackOrder(leases);

  if (stacked.length) nodes.push(lane("worktrees", "Worktrees", 0));

  stacked.forEach(({ lease, depth }, row) => {
    nodes.push({
      id: `lease-${lease.name}`,
      type: "lease",
      position: { x: depth * INDENT, y: TOP + row * ROW },
      data: { lease },
      ...clickable,
    });

    for (const parent of lease.from) {
      if (leases.some((each) => each.name === parent)) {
        edges.push({
          id: `stack-${parent}-${lease.name}`,
          source: `lease-${parent}`,
          sourceHandle: "below",
          target: `lease-${lease.name}`,
          type: "smoothstep",
          class: "edge--stack",
        });
      }
    }
  });

  const deepest = stacked.reduce((max, { depth }) => Math.max(max, depth), 0);
  const leaseWidth = stacked.length ? CARD_WIDTH + deepest * INDENT + GAP : 0;

  const queuedX = leaseWidth;
  const batchX = queuedX + COLUMN;
  const resultX = batchX + COLUMN + 24;
  const targetX = resultX + COLUMN;

  /**
   * Queued items, in the order a drain takes them.
   */
  const queued = status.items
    .filter((item) => item.state.state === "queued")
    .toSorted(byQueueOrder);

  nodes.push(lane("queued", `Queued (${queued.length})`, queuedX));
  queued.forEach((item, row) => {
    nodes.push(itemNode(item, queuedX, TOP + row * ROW));
    shown.add(item.id);
    edges.push({
      id: `wait-${item.id}`,
      source: `item-${item.id}`,
      target: "batch",
      type: "smoothstep",
      class: "edge--waiting",
    });
  });

  /**
   * The active batch is a group: gates on top, the items it tests below.
   */
  const batch = status.active_batch;
  const testing = batch
    ? status.items.filter((item) => batch.items.includes(item.id))
    : status.items.filter((item) => item.state.state === "testing");
  const gatesHeight = 56;
  const batchHeight = Math.max(1, testing.length) * ROW + gatesHeight + 24;

  nodes.push(lane("batch", batch ? `Testing (batch #${batch.batch_number})` : "Testing", batchX));
  nodes.push({
    id: "batch",
    type: "batch",
    position: { x: batchX - 12, y: TOP },
    data: {
      number: batch?.batch_number ?? null,
      gates: (batch?.gates ?? []).map((gate) => ({
        name: gate.name,
        status: gate.status,
        elapsed: gate.elapsed_secs,
      })),
    },
    style: { width: `${CARD_WIDTH + 24}px`, height: `${batchHeight}px` },
    ...fixed,
  });
  testing.forEach((item, row) => {
    nodes.push(itemNode(item, 12, gatesHeight + row * ROW, "batch"));
    shown.add(item.id);
  });

  /**
   * Results: the newest landed items, then every open failure.
   */
  const landed = status.items
    .filter((item) => item.state.state === "landed")
    .toSorted((a, b) => (b.finished_at ?? 0) - (a.finished_at ?? 0))
    .slice(0, RECENT_LANDED);
  const failed = status.items.filter(
    (item) => item.state.state === "quarantined" && item.state.reason !== "cancelled",
  );

  nodes.push(lane("results", "Results", resultX));
  landed.concat(failed).forEach((item, row) => {
    const isLanded = item.state.state === "landed";
    const y = TOP + row * ROW + (isLanded ? 0 : 24);

    nodes.push(itemNode(item, resultX, y));
    shown.add(item.id);
    edges.push({
      id: `outcome-${item.id}`,
      source: "batch",
      target: `item-${item.id}`,
      type: "smoothstep",
      class: isLanded ? "edge--landed" : "edge--failed",
    });

    if (isLanded) {
      edges.push({
        id: `land-${item.id}`,
        source: `item-${item.id}`,
        target: "target",
        type: "smoothstep",
        class: "edge--landed",
      });
    }
  });

  nodes.push(lane("target", "Target", targetX));
  nodes.push({
    id: "target",
    type: "target",
    position: { x: targetX, y: TOP },
    data: {
      branch: status.target_branch,
      sha: status.target_sha,
      behind: status.behind_target,
      paused: status.paused,
    },
    ...fixed,
  });

  if (testing.length) {
    edges.push({
      id: "batch-target",
      source: "batch",
      target: "target",
      type: "smoothstep",
      animated: true,
      class: "edge--testing",
    });
  }

  /**
   * A worktree points at the item it submitted, and `--after` links items.
   */
  for (const lease of leases) {
    const id = lease.submitted_item_id ?? lease.failure_id;

    if (id && shown.has(id)) {
      edges.push({
        id: `submit-${lease.name}`,
        source: `lease-${lease.name}`,
        target: `item-${id}`,
        type: "smoothstep",
        class: "edge--submit",
      });
    }
  }

  for (const item of status.items) {
    for (const dep of item.after) {
      if (shown.has(item.id) && shown.has(dep)) {
        edges.push({
          id: `after-${dep}-${item.id}`,
          source: `item-${dep}`,
          target: `item-${item.id}`,
          type: "smoothstep",
          label: "after",
          class: "edge--after",
        });
      }
    }
  }

  return { nodes, edges };
}

export interface BisectData extends Record<string, unknown> {
  outcome: string;
  items: string[];
}

export type BisectFlowNode = Node<BisectData, "bisect">;

/**
 * The bisect as a top-down tree: each leaf gets its own slot,
 * and a parent sits above the middle of its children.
 */
export function bisectGraph(tree: BisectNode) {
  const nodes: BisectFlowNode[] = [];
  const edges: Edge[] = [];
  let slot = 0;

  const place = (node: BisectNode, path: string, depth: number): number => {
    const childXs = node.children.map((child, index) =>
      place(child, `${path}.${index}`, depth + 1),
    );
    const x = childXs.length
      ? ((childXs[0] ?? 0) + (childXs.at(-1) ?? 0)) / 2
      : slot++ * (CARD_WIDTH + 24);

    nodes.push({
      id: path,
      type: "bisect",
      position: { x, y: depth * (CARD_HEIGHT + 56) },
      data: { outcome: node.outcome, items: node.items },
      ...clickable,
    });

    node.children.forEach((_, index) => {
      edges.push({
        id: `${path}-${index}`,
        source: path,
        target: `${path}.${index}`,
        type: "smoothstep",
        class: `edge--${node.children[index]?.outcome ?? "unknown"}`,
      });
    });

    return x;
  };

  place(tree, "bisect", 0);

  return { nodes, edges };
}
