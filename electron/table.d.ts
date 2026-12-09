import type { EventRow, ItemRow, MqEvent, Page, QueueItem, TableParams } from "#app/bridge.ts";

export interface TableConfig {
  sortable: string[];
  filterable: string[];
  searchable: string[];
  defaultSort: string;
}

export const PAGE_SIZE: number;
export const itemTable: TableConfig;
export const eventTable: TableConfig;

export function query<T>(rows: T[], params: TableParams, config: TableConfig): Page<T>;
export function itemRow(item: QueueItem): ItemRow;
export function eventRows(events: MqEvent[]): EventRow[];
