import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);
const MARKER = "__GIT_MQ_UI_PATH__";

/**
 * An app opened from the Dock, Finder, or a desktop menu does not get the PATH
 * that the user's shell profile sets, so `git mq` from ~/.cargo/bin is not found.
 *
 * This asks the login shell for its PATH, and also adds the usual install folders.
 */
export async function usePathOfLoginShell() {
  const shell = process.env.SHELL || (process.platform === "darwin" ? "/bin/zsh" : "/bin/sh");
  const found = [];

  try {
    const { stdout } = await exec(shell, ["-ilc", `printf '${MARKER}%s${MARKER}' "$PATH"`], {
      timeout: 5000,
    });
    const match = stdout.split(MARKER)[1];

    if (match) found.push(match);
  } catch {
    /**
     * A broken or slow profile must not stop the app from opening.
     */
  }

  const extra = [join(homedir(), ".cargo", "bin"), "/opt/homebrew/bin", "/usr/local/bin"];
  const entries = found
    .concat(process.env.PATH ?? "", extra)
    .join(delimiter)
    .split(delimiter)
    .filter(Boolean);

  process.env.PATH = Array.from(new Set(entries)).join(delimiter);
}
