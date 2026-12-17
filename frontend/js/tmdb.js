// TMDB access. {} in MOVIE_URL is replaced by the movie id.
// NOTE: this key is visible to anyone who opens the site (normal for a free read-only TMDB key).
const API_KEY = "050cb1d9b8ec53dd9429ec315accc49f";
const BASE = "https://api.themoviedb.org/3";
const MOVIE_URL = `${BASE}/movie/{}?api_key=${API_KEY}&language=en-US`;
const IMG = "https://image.tmdb.org/t/p/";

const cache = new Map();

const getJSON = (url) =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(`TMDB ${r.status}`);
    return r.json();
  });

export const poster = (path, size = "w500") => `${IMG}${size}${path}`;

/** Movie details (poster_path, release_date, vote_average, overview). Cached per id. */
export function fetchMovie(id) {
  if (!cache.has(id)) {
    cache.set(id, getJSON(MOVIE_URL.replace("{}", id)).catch(() => { cache.delete(id); return null; }));
  }
  return cache.get(id);
}

/** Popular movies for a year and/or genre id. Pages are fetched in parallel. */
export async function discover({ year, genre }, pages = 4) {
  const q = new URLSearchParams({ api_key: API_KEY, language: "en-US", sort_by: "vote_count.desc", include_adult: "false" });
  if (year) q.set("primary_release_year", year);
  if (genre) q.set("with_genres", genre);
  const results = await Promise.all(
    Array.from({ length: pages }, (_, i) => getJSON(`${BASE}/discover/movie?${q}&page=${i + 1}`).catch(() => ({ results: [] })))
  );
  const movies = results.flatMap((r) => r.results);
  movies.forEach((m) => cache.has(m.id) || cache.set(m.id, Promise.resolve(m))); // saves later requests
  return movies;
}
