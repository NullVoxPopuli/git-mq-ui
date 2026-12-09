import { Pagination } from "nvp.ui/pagination";
import { Table } from "nvp.ui/table";

import { FilterBar } from "#components/filter-bar.gts";
import { StateBadge } from "#components/state-badge.gts";
import { seconds } from "#utils/format.ts";

import type { TOC } from "@ember/component/template-only";
import type { ItemRow, Page } from "#app/bridge.ts";
import type { CellSignature, TableColumn } from "nvp.ui/table";

const ItemCell: TOC<CellSignature<ItemRow>> = <template>
  <a href="/items/{{@row.data.id}}">{{@row.data.title}}</a>
  <div class="id">{{@row.data.id}}</div>

  <style scoped>
    .id {
      font-family: ui-monospace, monospace;
      font-size: 0.8125rem;
      opacity: 0.75;
    }
  </style>
</template>;

const StateCell: TOC<CellSignature<ItemRow>> = <template>
  <StateBadge @label={{@row.data.state}} @reason={{@row.data.reason}} />
</template>;

const SubmittedCell: TOC<CellSignature<ItemRow>> = <template>
  <time datetime={{iso @row.data.submitted_at}}>{{local @row.data.submitted_at}}</time>
</template>;

const VerifyCell: TOC<CellSignature<ItemRow>> = <template>
  {{seconds @row.data.verify_secs}}
</template>;

function iso(ts: number) {
  return new Date(ts * 1000).toISOString();
}

function local(ts: number) {
  return new Date(ts * 1000).toLocaleString();
}

const columns: TableColumn<ItemRow>[] = [
  { key: "title", name: "Item", sortable: true, Cell: ItemCell },
  { key: "state", name: "State", sortable: true, Cell: StateCell, nowrap: true },
  { key: "priority", name: "Priority", sortable: true },
  { key: "owner", name: "Owner", sortable: true },
  { key: "submitted_at", name: "Submitted", sortable: true, Cell: SubmittedCell, nowrap: true },
  { key: "verify_secs", name: "Verify", sortable: true, Cell: VerifyCell, align: "end" },
];

const states = ["all", "queued", "testing", "landed", "quarantined"];

<template>
  <header class="page-header">
    <h1>Items</h1>
  </header>

  <FilterBar
    @param="state"
    @label="Filter by state"
    @choices={{states}}
    @placeholder="id, title, branch, owner"
  />

  <Table @caption="Queue items" @columns={{columns}} @data={{@model.data}}>
    <:empty>No items match.</:empty>
    <:footer>
      <span>{{@model.total}} items</span>
      <Pagination @totalPages={{@model.totalPages}} />
    </:footer>
  </Table>
</template> satisfies TOC<{ Args: { model: Page<ItemRow> } }>;
