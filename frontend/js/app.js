import { loadData, search, recommend } from "./recommender.js";
import { fetchMovie, discover, poster } from "./tmdb.js";

const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const GENRES = { Action: 28, Adventure: 12, Animation: 16, Comedy: 35, Crime: 80, Documentary: 99, Drama: 18,
  Family: 10751, Fantasy: 14, History: 36, Horror: 27, Music: 10402, Mystery: 9648, Romance: 10749,
  "Science Fiction": 878, Thriller: 53, War: 10752, Western: 37 };

const input = $("#q"), sugg = $("#sugg"), out = $("#results");
let data, selected = null;

const art = (path, size) => path ? `<img src="${poster(path, size)}" alt="" loading="lazy">` : `<span class="noart">🎬</span>`;
const info = (d) => [d?.release_date?.slice(0, 4), d?.vote_average ? `★ ${d.vote_average.toFixed(1)}` : ""].filter(Boolean).join(" · ");

/* ---------- recommendations (centre column) ---------- */
const card = (m, i) => `
  <article class="rec loading" data-rec="${m.movie_id}">
    <header><span class="n">${i + 1}</span><h3>${esc(m.title)}</h3></header>
    <p class="meta">Loading details...</p>
    <div class="poster"></div>
    <p class="ov"></p>
  </article>`;

async function fill(id) {
  const d = await fetchMovie(id);
  const el = out.querySelector(`[data-rec="${id}"]`);
  if (!el) return;
  el.classList.remove("loading");
  el.querySelector(".meta").textContent = info(d) || "Details unavailable";
  el.querySelector(".poster").innerHTML = art(d?.poster_path, "w500");
  el.querySelector(".ov").textContent = d?.overview || "";
}

function showRecs() {
  const typed = input.value.trim().toLowerCase();
  const id = selected ?? data.movies.find((m) => m.key === typed)?.movie_id ?? search(data, typed, 1)[0]?.movie_id;
  if (!id) {
    out.innerHTML = `<p class="status">Type a movie name, pick it from the list, then press Recommend.</p>`;
    return;
  }
  selected = id;
  const base = data.byId.get(id);
  input.value = base.title;
  closeList();
  const list = recommend(data, id);
  out.innerHTML = `<h2 class="sec">5 movies like ${esc(base.title)}</h2>
    <div class="col">${list.map(card).join("")}</div>`;
  list.forEach((m) => fill(m.movie_id));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- side panels (year-wise / genre-wise) ---------- */
async function loadSide(listEl, params) {
  listEl.innerHTML = `<li class="status">Loading...</li>`;
  const found = (await discover(params)).filter((m) => data.byId.has(m.id)).slice(0, 12);
  listEl.innerHTML = found.length
    ? found.map((m) => `<li><button class="row" data-pick="${m.id}">
        <span class="th">${art(m.poster_path, "w92")}</span>
        <span class="rt"><b>${esc(m.title)}</b><small>${info(m)}</small></span></button></li>`).join("")
    : `<li class="status">No movies found.</li>`;
}

function initPanels() {
  const yearSel = $("#year");
  for (let y = 2017; y >= 1960; y--) yearSel.add(new Option(y, y));
  yearSel.value = 2015;
  yearSel.addEventListener("change", () => loadSide($("#yearList"), { year: yearSel.value }));

  $("#genres").innerHTML = Object.keys(GENRES).map((g) =>
    `<button class="chip${g === "Action" ? " on" : ""}" data-genre="${g}">${g}</button>`).join("");
  $("#genres").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-genre]");
    if (!chip) return;
    $("#genres .on")?.classList.remove("on");
    chip.classList.add("on");
    $("#genreName").textContent = chip.dataset.genre;
    loadSide($("#genreList"), { genre: GENRES[chip.dataset.genre] });
  });

  loadSide($("#yearList"), { year: yearSel.value });
  loadSide($("#genreList"), { genre: GENRES.Action });
}

document.addEventListener("click", (e) => {
  const pick = e.target.closest("[data-pick]");
  if (!pick) return;
  selected = Number(pick.dataset.pick);
  showRecs();
});

/* ---------- search box ---------- */
const closeList = () => { sugg.hidden = true; };

input.addEventListener("input", () => {
  selected = null;
  const hits = data ? search(data, input.value) : [];
  sugg.innerHTML = hits.map((m) => `<li role="option" data-id="${m.movie_id}">${esc(m.title)}</li>`).join("");
  sugg.hidden = !hits.length;
});
sugg.addEventListener("mousedown", (e) => {
  const li = e.target.closest("li");
  if (!li) return;
  selected = Number(li.dataset.id);
  input.value = data.byId.get(selected).title;
  closeList();
});
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") showRecs();
  if (e.key === "Escape") closeList();
});
input.addEventListener("blur", closeList);
$("#go").addEventListener("click", showRecs);

/* ---------- boot ---------- */
loadData()
  .then((d) => { data = d; initPanels(); })
  .catch((err) => {
    out.innerHTML = `<p class="status error">Could not load ${esc(err.message)}. Put movies.json and recommendations.json in
      <code>frontend/data/</code> and open the site through a server (Netlify or <code>python -m http.server</code>).</p>`;
  });
