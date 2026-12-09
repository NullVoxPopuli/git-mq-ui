/**
 * This config simultaneously supports apps, libraries, typescript, etc.
 *
 * but in a way that abstracts the dependencies and configuration
 * out of your project.
 *
 * Handles: (G)TS + (G)JS, QUnit, Supporting Node files
 *          for apps and libraries
 */
import globals from "globals";

import { configs } from "@nullvoxpopuli/eslint-configs";

export default [
  ...configs.ember(import.meta.dirname),
  {
    files: ["electron/**/*.{js,cjs}", "scripts/**/*.mjs"],
    languageOptions: { globals: globals.node },
  },
  {
    /**
     * page.evaluate() callbacks run in the app window.
     */
    files: ["scripts/**/*.mjs"],
    languageOptions: { globals: globals.browser },
  },
];
