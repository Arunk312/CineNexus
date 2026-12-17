// Loads the exported JSON files and answers search / recommendation queries.
//   movies.json          -> [{ movie_id, title }, ...]
//   recommendations.json -> { "<movie_id>": [id, id, id, id, id], ... }
export async function loadData() {
  const [list, recs] = await Promise.all(
    ["data/movies.json", "data/recommendations.json"].map((url) =>
      fetch(url).then((r) => {
        if (!r.ok) throw new Error(`${url} (${r.status})`);
        return r.json();
      })
    )
  );
  const byId = new Map();
  list.forEach((m) => byId.has(m.movie_id) || byId.set(m.movie_id, { ...m, key: m.title.toLowerCase() }));
  return { byId, movies: [...byId.values()], recs };
}

/** Titles starting with the query first, then titles containing it. */
export function search(data, query, limit = 30) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const starts = [], inside = [];
  for (const m of data.movies) {
    if (m.key.startsWith(q)) starts.push(m);
    else if (m.key.includes(q)) inside.push(m);
  }
  return [...starts, ...inside].slice(0, limit);
}

export const recommend = (data, id) =>
  (data.recs[id] || []).map((rid) => data.byId.get(rid)).filter(Boolean);
