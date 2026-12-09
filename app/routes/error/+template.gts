import { message } from "#utils/format.ts";

import type { TOC } from "@ember/component/template-only";

<template>
  <h1>Something went wrong</h1>
  <p class="error" role="alert">{{message @model}}</p>
</template> satisfies TOC<{ Args: { model: unknown } }>;
