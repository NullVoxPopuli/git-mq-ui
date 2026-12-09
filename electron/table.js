export const PAGE_SIZE = 20;

function compare(a, b) {
  if (a === b) return 0;
  if (a === undefined || a === null) return 1;
  if (b === undefined || b === null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;

  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

/**
 * Sorts, filters, and pages rows the way the app URL describes them:
 *
 *   sort=-submitted_at,id   {json:api} sort, `-` for descending
 *   page=2                  counted from 1
 *   q=auth                  text that one of `searchable` contains
 *   <field>=<value>         one param per filter field
 */
export function query(rows, params, { sortable, filterable, searchable, defaultSort }) {
  let result = rows;

  for (const field of filterable) {
    const value = params[field];

    if (value && value !== "all") {
      result = result.filter((row) => String(row[field]) === value);
    }
  }

  const text = params.q?.trim().toLowerCase();

  if (text) {
    result = result.filter((row) =>
      searchable.some((field) =>
        String(row[field] ?? "")
          .toLowerCase()
          .includes(text),
      ),
    );
  }

  const sorts = (params.sort || defaultSort)
    .split(",")
    .map((key) => (key.startsWith("-") ? { key: key.slice(1), desc: true } : { key, desc: false }))
    .filter(({ key }) => sortable.includes(key));

  result = result.toSorted((a, b) => {
    for (const { key, desc } of sorts) {
      const order = compare(a[key], b[key]);

      if (order !== 0) return desc ? -order : order;
    }

    return 0;
  });

  const total = result.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number.parseInt(params.page, 10) || 1), totalPages);

  return {
    data: result.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total,
    page,
    totalPages,
  };
}

export function itemRow(item) {
  return {
    id: item.id,
    title: item.title ?? item.slug,
    branch: item.branch,
    sha: item.sha,
    state: item.state.state,
    reason: item.state.reason ?? null,
    priority: item.priority,
    owner: item.submitted_by ?? null,
    after: item.after,
    submitted_at: item.submitted_at,
    finished_at: item.finished_at ?? null,
    verify_secs: item.verify_secs ?? null,
  };
}

export function eventRows(events) {
  return events.map((event, index) => ({ index, ...event }));
}

export const itemTable = {
  sortable: ["id", "title", "state", "priority", "owner", "submitted_at", "verify_secs"],
  filterable: ["state", "owner"],
  searchable: ["id", "title", "branch", "owner"],
  defaultSort: "-submitted_at",
};

export const eventTable = {
  sortable: ["ts", "index", "kind", "item_id", "batch_number"],
  filterable: ["kind"],
  searchable: ["kind", "item_id", "detail", "sha"],
  defaultSort: "-ts,-index",
};
