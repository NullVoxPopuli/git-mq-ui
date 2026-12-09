/**
 * Takes the README screenshots and the demo video with the real app
 * against a demo repository from scripts/demo-repo.sh.
 *
 *   pnpm vite build
 *   scripts/demo-repo.sh /tmp/git-mq-demo
 *   node scripts/screenshots.mjs /tmp/git-mq-demo/app
 *
 * THEME=dark takes the dark theme.
 * VIDEO=1 records the demo video instead, best with DEMO_GATE_SECS=3 for the demo repository.
 * The files go to docs/.
 */
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";

import electronPath from "electron";
import { _electron } from "playwright-core";

const exec = promisify(execFile);
const repo = resolve(process.argv[2] ?? "");
const root = resolve(import.meta.dirname, "..");
const out = join(root, "docs");
const userData = await mkdtemp(join(tmpdir(), "git-mq-ui-"));
const frames = await mkdtemp(join(tmpdir(), "git-mq-ui-frames-"));
const theme = process.env.THEME ?? "light";

await mkdir(out, { recursive: true });

const app = await _electron.launch({
  executablePath: electronPath,
  args: [root, `--repo=${repo}`, `--user-data-dir=${userData}`, "--force-device-scale-factor=1"],
});

const page = await app.firstWindow();

await page.emulateMedia({ colorScheme: theme });
await page.waitForSelector("h1");

/**
 * The window manager can still resize the window while it opens,
 * so the size is set once the page is up, locked, and checked.
 */
await app.evaluate(({ BrowserWindow }) => {
  const window = BrowserWindow.getAllWindows()[0];

  window.setContentSize(1280, 800);
  window.setResizable(false);
});
await page.waitForFunction(() => innerWidth === 1280 && innerHeight === 800);

/**
 * The flows fit their view once, at the first size, so the page loads again.
 */
await page.reload();
await page.waitForSelector("h1");

const pause = (ms) => page.waitForTimeout(ms);

async function go(path, heading) {
  await page.evaluate((url) => {
    const link = Object.assign(document.createElement("a"), { href: url });

    document.body.append(link);
    link.click();
    link.remove();
  }, path);
  await page.getByRole("heading", { level: 1, name: heading }).waitFor();
  await pause(400);
}

async function shot(name) {
  await page.screenshot({ path: join(out, `${name}-${theme}.png`) });
}

if (process.env.VIDEO) {
  const recording = record();

  await video();
  await recording.stop();
} else {
  await screenshots();
}

async function screenshots() {
  await go("/", "Overview");
  await shot("overview");
  await pause(800);

  await go("/queue", "Items");
  await shot("items");
  await pause(800);

  await go("/queue?state=quarantined", "Items");
  await pause(800);

  await go("/failures", "Failures");
  await shot("failures");
  await pause(800);

  await go("/batches", "Batches");
  await page.getByText("Gate log: test").first().click();
  await pause(600);
  await shot("batches");
  await pause(800);

  await go("/items/" + (await firstFailure()), /./);
  await shot("item");
  await pause(800);

  await go("/worktrees", "Worktrees");
  await shot("worktrees");
  await pause(800);

  await go("/stats", "Stats");
  await shot("stats");
  await pause(800);

  await go("/health", "Health");
  await shot("health");
  await pause(800);

  await go("/events", "Events");
  await shot("events");
  await pause(800);
}

/**
 * Drains the queue from the UI and follows it on the queue map:
 * the batch runs its gates, the bisect splits it, and the results land.
 */
async function video() {
  const map = page.getByRole("region", { name: "Queue map" });

  await go("/", "Overview");
  await pause(1500);
  await page.getByRole("button", { name: "Drain once" }).click();
  await map.getByText("Testing (batch #4)").waitFor({ timeout: 60_000 });
  await map.scrollIntoViewIfNeeded();
  await pause(1500);
  await map.getByText("No batch is running").waitFor({ timeout: 120_000 });
  await pause(2500);

  const bisect = page.getByRole("region", { name: "Bisect steps" });

  await bisect.scrollIntoViewIfNeeded();
  await pause(3000);

  await map.scrollIntoViewIfNeeded();
  await pause(800);
  await map.locator(".ember-flow__controls-fitview").click();
  await pause(1500);
  await map.locator(".ember-flow__node", { hasText: "Add retry backoff" }).click();
  await page.getByRole("heading", { level: 1, name: "Add retry backoff" }).waitFor();
  await pause(2500);

  await go("/batches", "Batches");
  await pause(2500);
}

/**
 * Screenshots in a loop, with the time each frame stayed on screen,
 * then ffmpeg joins them into docs/demo.mp4 and docs/demo.gif.
 *
 * Set FFMPEG when ffmpeg is not on PATH.
 */
function record() {
  const shots = [];
  let recording = true;

  const loop = (async () => {
    while (recording) {
      const path = join(frames, `${String(shots.length).padStart(5, "0")}.png`);

      await page.screenshot({ path });
      shots.push({ path, at: performance.now() });
    }
  })();

  return {
    async stop() {
      recording = false;
      await loop;

      const list = shots
        .map((shot, i) => {
          const next = shots[i + 1]?.at ?? shot.at + 1000;

          return `file '${shot.path}'\nduration ${((next - shot.at) / 1000).toFixed(3)}`;
        })
        .join("\n");
      const listPath = join(frames, "frames.txt");

      await writeFile(listPath, `${list}\nfile '${shots.at(-1).path}'\n`);

      const ffmpeg = process.env.FFMPEG ?? "ffmpeg";
      const input = ["-y", "-f", "concat", "-safe", "0", "-i", listPath];

      await exec(
        ffmpeg,
        input.concat([
          "-vf",
          "scale=1280:800,setsar=1,fps=30,format=yuv420p",
          "-c:v",
          "libx264",
          "-crf",
          "28",
          join(out, "demo.mp4"),
        ]),
      );
      await exec(
        ffmpeg,
        input.concat([
          "-vf",
          "scale=960:600:flags=lanczos,setsar=1,fps=10,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none",
          join(out, "demo.gif"),
        ]),
      );
    },
  };
}

async function firstFailure() {
  return page.evaluate(async () => (await window.gitMq.snapshot()).failures.value[0].item_id);
}

await app.close();

await rm(userData, { recursive: true, force: true });
await rm(frames, { recursive: true, force: true });
