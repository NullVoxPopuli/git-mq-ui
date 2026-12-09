import type { TOC } from "@ember/component/template-only";

export const Stat: TOC<{
  Element: HTMLDivElement;
  Args: { label: string; value: string | number; detail?: string; tone?: string };
}> = <template>
  <div class="stat surface" data-tone={{@tone}} ...attributes>
    <span class="stat__label">{{@label}}</span>
    <span class="stat__value">{{@value}}</span>
    {{#if @detail}}
      <span class="stat__detail">{{@detail}}</span>
    {{/if}}
  </div>

  <style scoped>
    .stat {
      display: flex;
      flex-direction: column;
      gap: var(--gap-1);
      padding: var(--padding-3) var(--padding-4);
      border: 1px solid var(--border-color);
      border-radius: calc(var(--radius) * 2);
      min-width: 9rem;
    }

    .stat__label {
      font-size: 0.8125rem;
      opacity: 0.75;
    }

    .stat__value {
      font-size: 1.75rem;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      line-height: 1.2;
    }

    .stat__detail {
      font-size: 0.8125rem;
      opacity: 0.75;
    }

    .stat[data-tone="bad"] .stat__value {
      color: light-dark(#cf222e, #f85149);
    }

    .stat[data-tone="good"] .stat__value {
      color: light-dark(#1a7f37, #3fb950);
    }
  </style>
</template>;
