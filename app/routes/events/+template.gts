import { Pagination } from "nvp.ui/pagination";
import { Table } from "nvp.ui/table";

import { FilterBar } from "#components/filter-bar.gts";
import { StateBadge } from "#components/state-badge.gts";
import { seconds, shortSha } from "#utils/format.ts";

import type { TOC } from "@ember/component/template-only";
import type { EventRow, Page } from "#app/bridge.ts";
import type { CellSignature, TableColumn } from "nvp.ui/table";

const TimeCell: TOC<CellSignature<EventRow>> = <template>
  <time datetime={{iso @row.data.ts}}>{{local @row.data.ts}}</time>
</template>;

const KindCell: TOC<CellSignature<EventRow>> = <template>
  <StateBadge @label={{@row.data.kind}} />
</template>;

const ItemCell: TOC<CellSignature<EventRow>> = <template>
  {{#if @row.data.item_id}}
    {{#if (isWorktree @row.data.kind)}}
      <a href="/worktrees">{{@row.data.item_id}}</a>
    {{else}}
      <a href="/items/{{@row.data.item_id}}">{{@row.data.item_id}}</a>
    {{/if}}
  {{/if}}
</template>;

const DetailCell: TOC<CellSignature<EventRow>> = <template>
  {{#if @row.data.sha}}<code>{{shortSha @row.data.sha}}</code>{{/if}}
  {{#if @row.data.duration_secs}}<span>{{seconds @row.data.duration_secs}}</span>{{/if}}
  {{@row.data.detail}}
</template>;

function iso(ts: number) {
  return new Date(ts * 1000).toISOString();
}

function local(ts: number) {
  return new Date(ts * 1000).toLocaleString();
}

function isWorktree(kind: string) {
  return kind.startsWith("wt_");
}

const columns: TableColumn<EventRow>[] = [
  { key: "ts", name: "Time", sortable: true, Cell: TimeCell, nowrap: true },
  { key: "kind", name: "Event", sortable: true, Cell: KindCell, nowrap: true },
  { key: "item_id", name: "Item", sortable: true, Cell: ItemCell },
  { key: "batch_number", name: "Batch", sortable: true, align: "end" },
  { key: "detail", name: "Detail", Cell: DetailCell },
];

const kinds = [
  "all",
  "submitted",
  "landed",
  "quarantined",
  "retried",
  "cancelled",
  "claimed",
  "wt_new",
  "wt_rm",
];

<template>
  <header class="page-header">
    <h1>Events</h1>
  </header>

  <FilterBar
    @param="kind"
    @label="Filter by event"
    @choices={{kinds}}
    @placeholder="item, detail, sha"
  />

  <Table @caption="Queue events" @columns={{columns}} @data={{@model.data}}>
    <:empty>No events match.</:empty>
    <:footer>
      <span>{{@model.total}} events</span>
      <Pagination @totalPages={{@model.totalPages}} />
    </:footer>
  </Table>
</template> satisfies TOC<{ Args: { model: Page<EventRow> } }>;
