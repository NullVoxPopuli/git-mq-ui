import Route from "@ember/routing/route";

import { bridge } from "#app/bridge.ts";
import { message } from "#utils/format.ts";

import type { ApplicationModel } from "../application/+route.ts";
import type { Batch, Commit, FailureCard, MqEvent, QueueItem } from "#app/bridge.ts";

export interface ItemModel {
  id: string;
  now: number;
  item: QueueItem | undefined;
  commit: { value?: Commit; error?: string } | undefined;
  failure: FailureCard | undefined;
  batches: Batch[];
  events: MqEvent[];
}

export default class ItemRoute extends Route<ItemModel> {
  async model({ id }: { id: string }): Promise<ItemModel> {
    const { snapshot } = this.modelFor("application") as ApplicationModel;
    const item = snapshot?.status.value?.items.find((each) => each.id === id);

    return {
      id,
      now: snapshot?.takenAt ?? 0,
      item,
      commit: item
        ? await bridge()
            .commit(item.sha)
            .then(
              (value) => ({ value }),
              (error: unknown) => ({ error: message(error) }),
            )
        : undefined,
      failure: snapshot?.failures.value?.find((card) => card.item_id === id),
      batches:
        snapshot?.batches.filter((batch) => batch.items.some((each) => each.id === id)) ?? [],
      events: snapshot?.events.filter((event) => event.item_id === id) ?? [],
    };
  }
}
