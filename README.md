# git-mq-ui

A desktop app that shows the state of a [git-mq](https://github.com/stefanpenner/git-mq) merge queue: queued and landed items, failure cards, bisected batches, stacked worktrees, stats, and health.

![The app drains a queue: the active batch runs its gates, a broken commit is bisected out, and the failure card shows up](docs/demo.gif)

## Run it

1. Install git-mq, so that `git mq` works in a terminal:

   ```sh
   cargo install --git https://github.com/stefanpenner/git-mq
   ```

2. Install the dependencies and start the app:

   ```sh
   pnpm install
   pnpm start
   ```

3. Choose a repository that has a `.mq.toml`.

To open a repository directly, pass it on the command line:

```sh
pnpm vite build
pnpm electron . --repo=/path/to/repo
```

The app runs the `git mq` commands in that repository every 2 seconds. It uses the JSON output of `status`, `failures`, `worktree dag`, `stats`, and `doctor`, and it reads the event log and gate logs in `.git/mq/`.

## Pages

| Page      | Shows                                                                                   |
| --------- | --------------------------------------------------------------------------------------- |
| Overview  | Counts, the next step from git-mq, the active batch with its gates, and the last bisect |
| Items     | Every queue item, with sort, filter by state, search, and pages                         |
| Failures  | The failure cards, with Retry, Claim, and Discard                                       |
| Batches   | Each drain: what landed, what was quarantined, and the gate logs                        |
| Worktrees | Leased worktrees, with stacked ones under their parent                                  |
| Stats     | Traffic, errors, saturation, and latency (`git mq stats`)                               |
| Health    | Config, hooks, and the push policy (`git mq doctor`)                                    |
| Events    | The event log, with sort, filter by kind, search, and pages                             |

The header has Pause or Resume, and the Overview has Drain once (`git mq drain --once --push`).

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

`scripts/demo-repo.sh <dir>` makes a repository with git-mq activity in every state. The tests, the fixture, and the screenshots use it:

```sh
scripts/demo-repo.sh /tmp/git-mq-demo
node scripts/fixture.mjs /tmp/git-mq-demo/app       # tests/fixtures/demo.json
node scripts/screenshots.mjs /tmp/git-mq-demo/app   # docs/*.png
```

The app is an [ember.nvp](https://github.com/NullVoxPopuli/ember.nvp) app with the NVP layout and [nvp.ui](https://github.com/NullVoxPopuli/nvp.ui) components. `electron/` holds the main process. The page talks to it only through the calls in `electron/preload.cjs`.
