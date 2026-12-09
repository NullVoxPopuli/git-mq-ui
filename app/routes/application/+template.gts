import "#app/styles.css";

import { ApplicationShell } from "nvp.ui/application-shell";
import { Navigation } from "nvp.ui/navigation";
import { NavigationList } from "nvp.ui/navigation-list";
import { ThemeToggle } from "nvp.ui/theme-toggle";

import { MqAction } from "#components/mq-action.gts";
import { NavLink } from "#components/nav-link.gts";
import { RecentRepo, RepoPicker } from "#components/repo-picker.gts";
import { basename } from "#utils/format.ts";

import type { ApplicationModel } from "./+route.ts";
import type { TOC } from "@ember/component/template-only";

<template>
  <ApplicationShell>
    <:headerLeft>
      <span class="brand">git-mq</span>
      {{#if @model.repo}}
        <span class="repo" title={{@model.repo}}>{{basename @model.repo}}</span>
        {{#let @model.snapshot.status.value as |status|}}
          {{#if status}}
            <span class="target">→ {{status.target_branch}}</span>
          {{/if}}
        {{/let}}
      {{/if}}
    </:headerLeft>
    <:headerRight>
      {{#if @model.repo}}
        {{#let @model.snapshot.status.value as |status|}}
          {{#if status.paused}}
            <MqAction @action="resume" @label="Resume" @variant="primary" />
          {{else if status}}
            <MqAction @action="pause" @label="Pause" />
          {{/if}}
        {{/let}}
        <RepoPicker @label="Switch…" />
      {{/if}}
      <ThemeToggle />
    </:headerRight>
    <:nav>
      {{#if @model.repo}}
        <Navigation aria-label="Pages">
          <NavigationList @label="Queue">
            <li><NavLink @route="index" @href="/">Overview</NavLink></li>
            <li><NavLink @route="queue" @href="/queue">Items</NavLink></li>
            <li>
              <NavLink @route="failures" @href="/failures">
                Failures
                <Count @value={{@model.snapshot.failures.value.length}} />
              </NavLink>
            </li>
            <li><NavLink @route="batches" @href="/batches">Batches</NavLink></li>
          </NavigationList>
          <NavigationList @label="Repository">
            <li>
              <NavLink @route="worktrees" @href="/worktrees">
                Worktrees
                <Count @value={{@model.snapshot.worktrees.value.nodes.length}} />
              </NavLink>
            </li>
            <li><NavLink @route="stats" @href="/stats">Stats</NavLink></li>
            <li><NavLink @route="health" @href="/health">Health</NavLink></li>
            <li><NavLink @route="events" @href="/events">Events</NavLink></li>
          </NavigationList>
        </Navigation>
      {{/if}}
    </:nav>
    <:default>
      <div class="page">
        {{#if @model.repo}}
          {{outlet}}
        {{else}}
          <Welcome @recent={{@model.recent}} />
        {{/if}}
      </div>
    </:default>
  </ApplicationShell>

  <style scoped>
    .brand {
      font-weight: 700;
    }

    .repo {
      font-family: ui-monospace, monospace;
    }

    .target {
      opacity: 0.75;
      font-size: 0.875rem;
    }

    .page {
      padding: var(--padding-4);
      max-width: 72rem;
    }
  </style>
</template> satisfies TOC<{ Args: { model: ApplicationModel } }>;

const Count: TOC<{ Args: { value: number | undefined } }> = <template>
  {{#if @value}}
    <span class="count">{{@value}}</span>
  {{/if}}

  <style scoped>
    .count {
      margin-inline-start: var(--gap-2);
      padding: 0 0.4rem;
      border-radius: 999px;
      font-size: 0.75rem;
      border: 1px solid var(--border-color);
    }
  </style>
</template>;

const Welcome: TOC<{ Args: { recent: string[] } }> = <template>
  <section class="welcome" aria-labelledby="welcome-title">
    <h1 id="welcome-title">Open a repository</h1>
    <p>
      Choose a git repository that uses
      <a href="https://github.com/stefanpenner/git-mq" target="_blank" rel="noopener noreferrer">
        git-mq</a>. The app reads the queue with the
      <code>git mq</code>
      commands, so git-mq must be on your PATH.
    </p>
    <RepoPicker @label="Choose repository…" @variant="primary" />

    {{#if @recent.length}}
      <h2>Recent</h2>
      <ul class="welcome__recent">
        {{#each @recent as |path|}}
          <li><RecentRepo @path={{path}} /></li>
        {{/each}}
      </ul>
    {{/if}}
  </section>

  <style scoped>
    .welcome {
      max-width: 40rem;
    }

    .welcome__recent {
      padding: 0;
      list-style: none;
    }
  </style>
</template>;
