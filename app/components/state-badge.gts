import type { TOC } from "@ember/component/template-only";

/**
 * Item states, bisect outcomes, event kinds, and lease states share one look:
 * green for done, red for failed, blue for in progress.
 */
const tone: Record<string, string> = {
  landed: "good",
  passed: "good",
  active: "good",
  ok: "good",
  installed: "good",
  quarantined: "bad",
  failed: "bad",
  missing: "bad",
  expired: "bad",
  abandoned: "bad",
  testing: "busy",
  bisected: "busy",
  running: "busy",
  queued: "wait",
  submitted: "wait",
};

const toneOf = (label: string) => tone[label] ?? "plain";

export const StateBadge: TOC<{ Args: { label: string; reason?: string | null } }> = <template>
  <span class="badge" data-tone={{toneOf @label}}>
    {{@label}}{{#if @reason}}<span class="badge__reason">: {{@reason}}</span>{{/if}}
  </span>

  <style scoped>
    .badge {
      --tone: var(--color-text);
      border: 1px solid color-mix(in oklab, var(--tone) 45%, transparent);
      background: color-mix(in oklab, var(--tone) 12%, transparent);
      border-radius: 999px;
      padding: 0 0.5rem;
      font-size: 0.8125rem;
      line-height: 1.375rem;
      white-space: nowrap;
    }

    .badge[data-tone="good"] {
      --tone: light-dark(#1a7f37, #3fb950);
    }

    .badge[data-tone="bad"] {
      --tone: light-dark(#cf222e, #f85149);
    }

    .badge[data-tone="busy"] {
      --tone: light-dark(#0969da, #58a6ff);
    }

    .badge[data-tone="wait"] {
      --tone: light-dark(#9a6700, #d29922);
    }

    .badge__reason {
      opacity: 0.85;
    }
  </style>
</template>;
