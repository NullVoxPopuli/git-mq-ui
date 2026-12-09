import Component from "@glimmer/component";
import { service } from "@ember/service";

import { qp, withQP } from "ember-primitives/qp";

import type RouterService from "@ember/routing/router-service";

interface Signature {
  Args: {
    /**
     * The query param that the choices set, for example `state`.
     */
    param: string;
    label: string;
    choices: string[];
    placeholder: string;
  };
}

/**
 * The filters live in the URL, like the sort and the page.
 * The choices are links, and the search box writes `q` when it is submitted.
 */
export class FilterBar extends Component<Signature> {
  @service declare router: RouterService;

  search = (event: SubmitEvent) => {
    event.preventDefault();

    const q = new FormData(event.target as HTMLFormElement).get("q");

    void this.router.transitionTo({
      queryParams: { q: typeof q === "string" ? q : "", page: "1" },
    });
  };

  isCurrent = (choice: string, current: string | undefined) =>
    choice === (current ?? "all") ? "page" : undefined;

  <template>
    <div class="filters">
      <nav aria-label={{@label}}>
        <ul class="filters__choices">
          {{#each @choices as |choice|}}
            <li>
              <a
                href={{withQP @param choice}}
                aria-current={{this.isCurrent choice (qp @param)}}
              >{{choice}}</a>
            </li>
          {{/each}}
        </ul>
      </nav>
      <form role="search" {{on "submit" this.search}}>
        <label>
          <span class="filters__label">Search</span>
          <input type="search" name="q" value={{qp "q"}} placeholder={{@placeholder}} />
        </label>
      </form>
    </div>

    <style scoped>
      .filters {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--gap-3);
        margin-block-end: var(--gap-3);
      }

      .filters__choices {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gap-1);
        padding: 0;
        margin: 0;
        list-style: none;
      }

      .filters__choices a {
        display: inline-block;
        padding: var(--padding-1) var(--padding-3);
        border: 1px solid var(--border-color);
        border-radius: 999px;
        color: inherit;
        text-decoration: none;
        font-size: 0.875rem;
      }

      .filters__choices a[aria-current="page"] {
        background: var(--color-primary);
        border-color: var(--color-primary);
        color: white;
      }

      label {
        display: flex;
        align-items: center;
        gap: var(--gap-2);
      }

      .filters__label {
        font-size: 0.875rem;
      }

      input {
        font: inherit;
        padding: var(--padding-1) var(--padding-2);
        border: 1px solid var(--border-color);
        border-radius: var(--radius);
        background: transparent;
        color: inherit;
        min-width: 14rem;
      }
    </style>
  </template>
}
