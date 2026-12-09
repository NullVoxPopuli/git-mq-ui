/**
 * The types of what `git mq <command> --json` prints,
 * and of the calls that electron/preload.cjs gives the page.
 */

export type Priority = "low" | "normal" | "high" | "urgent";

export type QuarantineReason =
  | "gate_failed"
  | "rebase_conflict"
  | "dep_failed"
  | "dep_cycle"
  | "timeout"
  | "cancelled"
  | "abandoned"
  | "unknown";

export type ItemState =
  | { state: "queued" }
  | { state: "testing" }
  | { state: "landed" }
  | { state: "quarantined"; reason: QuarantineReason };

export interface QueueItem {
  id: string;
  slug: string;
  sha: string;
  branch: string;
  ref_name: string;
  priority: Priority;
  after: string[];
  submitted_at: number;
  state: ItemState;
  landed_sha?: string;
  finished_at?: number;
  verify_secs?: number;
  failure_summary?: string;
  repro_cmd?: string;
  submitted_by?: string;
  session?: string;
  base_sha?: string;
  lease_id?: string;
  title?: string;
}

export interface GateProgress {
  name: string;
  status: string;
  elapsed_secs: number;
}

export interface BisectNode {
  items: string[];
  outcome: string;
  children: BisectNode[];
}

export interface ActiveBatch {
  batch_number: number;
  items: string[];
  base_sha: string;
  started_at: number;
  gates: GateProgress[];
  current_gate?: string;
  bisect_tree?: BisectNode;
}

export interface LatencyDist {
  count: number;
  min_secs: number;
  p50_secs: number;
  p95_secs: number;
  p99_secs: number;
  max_secs: number;
  avg_secs: number;
}

export interface QueueStats {
  total_submitted: number;
  landed: number;
  quarantined: number;
  queued: number;
  testing: number;
  queue_depth: number;
  batches_total: number;
  avg_batch_size: number;
  effective_batch_size: number;
  consecutive_failures: number;
  failure_rate: number;
  gate_failure_count: number;
  gate_failure_rate: number;
  conflict_count: number;
  conflict_rate: number;
  landed_per_hr: number;
  active_landed_per_hr: number;
  peak_1h_landed: number;
  avg_verify_secs: number;
  avg_queue_wait_secs: number;
  verify_latency: LatencyDist;
  wait_latency: LatencyDist;
}

export interface History {
  submits: number;
  stacked_submits: number;
  batches: number;
  landed: number;
  quarantined: number;
  conflicts: number;
  bisects: number;
  claims: number;
  fixes_dispatched: number;
  fixes_completed: number;
  fixes_failed: number;
  wt_created: number;
  wt_stacked: number;
  wt_pruned: number;
  wt_archived: number;
  wt_reaped: number;
  peak_1h_landed: number;
  verify_latency: LatencyDist;
}

export interface GlobalStats extends History {
  repos_count: number;
}

export interface Stats extends QueueStats {
  history: History;
}

export interface Status {
  repo: string;
  target_branch: string;
  target_sha: string;
  behind_target: number;
  paused: boolean;
  daemon_pid: number | null;
  counts: { queued: number; testing: number; landed: number; quarantined: number };
  active_batch: ActiveBatch | null;
  stats: QueueStats;
  next_action: string;
  items: QueueItem[];
}

export interface FailureCard {
  schema_version: number;
  kind: string;
  item_id: string;
  slug: string;
  sha: string;
  base_sha: string;
  reason: QuarantineReason;
  gate: string;
  exit_code: number | null;
  summary: string;
  tail: string;
  retry_command: string;
  next_action: string;
  log_path: string;
  failed_ref: string;
  submitted_by?: string;
  session?: string;
  origin_session?: string;
  worktree_path?: string;
  lease_id?: string;
  branch?: string;
  timestamp?: number;
}

export interface DagNode {
  name: string;
  state: string;
  landed: boolean;
  archived: boolean;
  path: string;
  branch: string;
  from: string[];
  deps: string[];
  dependents: string[];
  owner?: string;
  session?: string;
  origin_session?: string;
  expires_at: number;
  expired: boolean;
  submitted_item_id?: string;
  queue_state?: string;
  failure_id?: string;
}

export interface Dag {
  nodes: DagNode[];
  edges: { from: string; to: string }[];
  claimable: string[];
  ready: string[];
}

export interface Doctor {
  ok: boolean;
  repo_root: string;
  common_dir: string;
  remote: string | null;
  target_branch: string;
  target_sha: string;
  config_source: string;
  trusted_config_on_target: boolean;
  gates_count: number;
  paused: boolean;
  worktree_exists: boolean;
  direct_push_policy: string;
  pre_push_hook: string;
  pre_push_hook_path: string;
  pre_commit_hook: string;
  pre_commit_hook_path: string;
}

export interface MqEvent {
  ts: number;
  kind: string;
  item_id?: string;
  batch_number?: number;
  sha?: string;
  duration_secs?: number;
  detail?: string;
}

export interface Batch {
  number: number;
  finishedAt: number;
  size: number;
  landed: number;
  quarantined: number;
  conflicts: number;
  bisects: number;
  verifySecs: number;
  items: { id: string; outcome: string; sha?: string; detail?: string }[];
  logs: { gate: string; path: string }[];
}

/**
 * One git-mq command can fail while the others work,
 * for example `stats` in a repository with no history.
 */
export type Result<T> = { value: T; error?: undefined } | { value?: undefined; error: string };

export interface Snapshot {
  repo: string;
  takenAt: number;
  status: Result<Status>;
  failures: Result<FailureCard[]>;
  worktrees: Result<Dag>;
  stats: Result<Stats>;
  globalStats: Result<GlobalStats>;
  doctor: Result<Doctor>;
  events: MqEvent[];
  batches: Batch[];
  lastBisectTree: BisectNode | null;
}

export interface Commit {
  sha: string;
  author: string;
  date: string;
  message: string;
  stat: string;
}

export interface ItemRow {
  id: string;
  title: string;
  branch: string;
  sha: string;
  state: ItemState["state"];
  reason: QuarantineReason | null;
  priority: Priority;
  owner: string | null;
  after: string[];
  submitted_at: number;
  finished_at: number | null;
  verify_secs: number | null;
}

export interface EventRow extends MqEvent {
  index: number;
}

/**
 * The URL query params of a table page, passed through to the bridge.
 */
export type TableParams = Record<string, string | undefined>;

export interface Page<T> {
  data: T[];
  total: number;
  page: number;
  totalPages: number;
}

export type ActionName = "pause" | "resume" | "drain" | "retry" | "cancel" | "claim";

export interface GitMqBridge {
  getRepo(): Promise<{ repo: string | null; recent: string[] }>;
  setRepo(path: string): Promise<string>;
  chooseRepo(): Promise<string | null>;
  snapshot(): Promise<Snapshot>;
  items(params: TableParams): Promise<Page<ItemRow>>;
  events(params: TableParams): Promise<Page<EventRow>>;
  commit(sha: string): Promise<Commit>;
  log(path: string): Promise<string>;
  action(name: ActionName, id?: string, owner?: string): Promise<unknown>;
}

declare global {
  interface Window {
    gitMq?: GitMqBridge;
  }
}

export function bridge(): GitMqBridge {
  if (!window.gitMq) {
    throw new Error("git-mq-ui runs inside its Electron shell. Start it with `pnpm start`.");
  }

  return window.gitMq;
}
