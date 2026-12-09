# git-mq-ui

A desktop app that shows the state of a [git-mq](https://github.com/stefanpenner/git-mq) merge queue: queued and landed items, failure cards, bisected batches, stacked worktrees, stats, and health.

![A drain on the queue map: the batch runs its gates and bisects out a broken commit, the bisect tree shows the splits, and a click on the failed card opens its failure card](docs/demo.gif)

## Install

1. Install git-mq, so that `git mq` works in a terminal:

   ```sh
   cargo install --git https://github.com/stefanpenner/git-mq
   ```

2. Download the app for your system from the [latest release](https://github.com/NullVoxPopuli/git-mq-ui/releases/latest):

   | System | File                                                         |
   | ------ | ------------------------------------------------------------ |
   | Linux  | `.AppImage` (any distribution), `.deb`, or `.tar.gz`         |
   | macOS  | `.dmg` or `.zip`, `arm64` for Apple Silicon, `x64` for Intel |

3. Open the app and choose a repository that has a `.mq.toml`.

On Linux, make the AppImage executable first: `chmod +x git-mq-ui-*.AppImage`.

On macOS, the app has no Developer ID signature yet, so macOS blocks the first launch. After you copy it to Applications, run this once:

```sh
xattr -dr com.apple.quarantine /Applications/git-mq.app
```

To open a repository directly, pass it on the command line, for example `./git-mq-ui-*.AppImage --repo=/path/to/repo`.

The app finds `git mq` through the `PATH` of your login shell, also when you open it from a desktop menu or the Dock.

## Run from source

```sh
pnpm install
pnpm start                                  # build, then open the app
pnpm electron . --repo=/path/to/repo        # open a repository directly, after a build
pnpm package                                # installers for this system, in release/
```

The app runs the `git mq` commands in that repository every 2 seconds. It uses the JSON output of `status`, `failures`, `worktree dag`, `stats`, and `doctor`, and it reads the event log and gate logs in `.git/mq/`.

## Pages

| Page      | Shows                                                                           |
| --------- | ------------------------------------------------------------------------------- |
| Overview  | The queue map, counts, the next step from git-mq, and the last bisect as a tree |
| Items     | Every queue item, with sort, filter by state, search, and pages                 |
| Failures  | The failure cards, with Retry, Claim, and Discard                               |
| Batches   | Each drain: what landed, what was quarantined, and the gate logs                |
| Worktrees | Leased worktrees, with stacked ones under their parent                          |
| Stats     | Traffic, errors, saturation, and latency (`git mq stats`)                       |
| Health    | Config, hooks, and the push policy (`git mq doctor`)                            |
| Events    | The event log, with sort, filter by kind, search, and pages                     |

The header has Pause or Resume, and the Overview has Drain once (`git mq drain --once --push`).

The queue map shows the queue left to right: worktrees, queued items, the running batch with its gates, recent results, and the target branch. A stacked worktree is indented under its parent. Click a card to open the item. The map is drawn with [ember-xyflow](https://github.com/betocantu93/ember-flow).

| Overview                              | Failures                             |
| ------------------------------------- | ------------------------------------ |
| ![Overview](docs/overview-light.png)  | ![Failures](docs/failures-light.png) |
| Items                                 | Batches                              |
| ![Items](docs/items-light.png)        | ![Batches](docs/batches-light.png)   |
| Worktrees                             | Stats                                |
| ![Worktrees](docs/worktrees-dark.png) | ![Stats](docs/stats-dark.png)        |

## Develop

```sh
pnpm dev             # Vite and Electron, with reload
pnpm test            # app tests in Chrome, against tests/fixtures/demo.json
pnpm test:electron   # the git-mq bridge, against a real demo repository
pnpm lint
```

To publish a release, push a `v*` tag, for example `git tag v0.1.0 && git push origin v0.1.0`. The Release workflow builds Linux (x64, arm64) and macOS (x64, arm64) and attaches the files to a GitHub release.

`scripts/demo-repo.sh <dir>` makes a repository with git-mq activity in every state. The tests, the fixture, and the screenshots use it:

```sh
scripts/demo-repo.sh /tmp/git-mq-demo
node scripts/fixture.mjs /tmp/git-mq-demo/app       # tests/fixtures/demo.json
node scripts/screenshots.mjs /tmp/git-mq-demo/app   # docs/*.png
```

The app is an [ember.nvp](https://github.com/NullVoxPopuli/ember.nvp) app with the NVP layout and [nvp.ui](https://github.com/NullVoxPopuli/nvp.ui) components. `electron/` holds the main process. The page talks to it only through the calls in `electron/preload.cjs`.
