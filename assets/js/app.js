const $ = (selector) => document.querySelector(selector);
const movieGrid = $("#movieGrid");
const searchInput = $("#searchInput");
let activeCategory = "all";
const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function posterMarkup(movie) {
  const title = escapeHTML(movie.title);
  return `<img src="${escapeHTML(movie.poster || "")}" alt="${title} borítóképe" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'poster-placeholder',innerHTML:'<span>OSZI FILMEK</span><small>${title}</small>'}))">`;
}
async function loadMoviesFromVideosFolder() {
  // GitHub Pages nem engedi a böngészőnek egy mappa fájljainak közvetlen listázását.
  // GitHub API-n keresztül kérjük le a repository videos/ mappájának tartalmát.
  const host = location.hostname;
  const owner = host.endsWith(".github.io") ? host.slice(0, -".github.io".length) : "";
  const pathParts = location.pathname.split("/").filter(Boolean);
  const repo = owner ? (pathParts.length ? pathParts[0] : `${owner}.github.io`) : "";
  const apiUrl = owner && repo
    ? `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/videos`
    : "videos/index.json";

  try {
    const response = await fetch(apiUrl, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error(`A videos mappa nem olvasható (${response.status}).`);
    const files = await response.json();
    const videoFiles = Array.isArray(files)
      ? files.filter(file => file.type === "file" && /\.(mp4|webm|ogg|mov|m4v)$/i.test(file.name))
      : (Array.isArray(files.videos) ? files.videos : []);

    movies = videoFiles.map((file, index) => {
      const filename = typeof file === "string" ? file : file.name;
      const videoUrl = typeof file === "string" ? `videos/${encodeURIComponent(filename)}` : file.download_url;
      const baseName = filename.replace(/\.[^.]+$/, "");
      const title = baseName.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
      const posterBase = encodeURIComponent(baseName);
      return {
        id: `video-${index}-${baseName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        title: title || `Film ${index + 1}`,
        year: "",
        category: "Egyéb",
        rating: "",
        duration: "",
        description: "A videos mappából automatikusan beolvasott film.",
        poster: `images/posters/${posterBase}.jpg`,
        video: videoUrl || `videos/${encodeURIComponent(filename)}`,
        featured: false
      };
    });
  } catch (error) {
    console.error(error);
    movies = [];
    $("#resultsLabel").textContent = "A videos mappa nem olvasható";
    $("#emptyState").hidden = false;
    $("#emptyState").textContent = "Nem sikerült beolvasni a videos mappát. Ellenőrizd, hogy a weboldal GitHub Pages-en fut-e, és a videók a repository videos mappájában vannak-e.";
  }
}

function setupTicker() {
  const track = $("#tickerTrack");
  if (!movies.length) { track.innerHTML = '<span class="ticker-item">Még nincs feltöltött film a videos mappában</span>'; return; }
  const shuffled = [...movies].sort(() => Math.random() - .5);
  const cards = [...shuffled, ...shuffled].map(movie => `<div class="ticker-item"><div class="ticker-poster">${movie.poster ? `<img src="${escapeHTML(movie.poster)}" alt="" onerror="this.remove()">` : '▶'}</div><div class="ticker-copy"><strong>${escapeHTML(movie.title)}</strong><small>${escapeHTML(movie.category)} · ${escapeHTML(movie.year)}</small></div></div>`).join("");
  track.innerHTML = cards;
}
function setupCategories() {
  $("#categoryList").innerHTML = categories.map(cat => `<button class="category-tile" data-category="${escapeHTML(cat.name)}"><span>${cat.icon}</span><strong>${escapeHTML(cat.name)}</strong></button>`).join("");
  $("#categories").addEventListener("click", event => {
    const tile = event.target.closest("[data-category]");
    if (!tile) return;
    activeCategory = tile.dataset.category;
    renderMovies();
  });
}
function renderMovies() {
  const query = searchInput.value.trim().toLocaleLowerCase("hu");
  const filtered = movies.filter(movie => {
    const matchesText = `${movie.title} ${movie.category} ${movie.year}`.toLocaleLowerCase("hu").includes(query);
    return matchesText && (activeCategory === "all" || movie.category === activeCategory);
  });
  $("#resultsLabel").textContent = `${filtered.length} / ${movies.length} film`;
  $("#emptyState").hidden = filtered.length !== 0;
  movieGrid.innerHTML = filtered.map(movie => `<article class="movie-card" data-id="${escapeHTML(movie.id)}" tabindex="0" role="button" aria-label="${escapeHTML(movie.title)} adatlapja"><div class="poster-wrap">${posterMarkup(movie)}<span class="movie-tag">${escapeHTML(movie.category)}</span><div class="poster-overlay"><span class="play-circle">▶</span></div></div><h3 class="movie-title">${escapeHTML(movie.title)}</h3><div class="movie-sub"><span>${escapeHTML(movie.year)}</span><i>•</i><span>★ ${escapeHTML(movie.rating || "—")}</span></div></article>`).join("");
  movieGrid.querySelectorAll(".movie-card").forEach(card => {
    const open = () => showMovie(card.dataset.id);
    card.addEventListener("click", open);
    card.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
  $("#categories").querySelectorAll("[data-category]").forEach(tile => tile.classList.toggle("selected", tile.dataset.category === activeCategory));
}
function showMovie(id) {
  const movie = movies.find(item => item.id === id);
  if (!movie) return;
  $("#modalPoster").innerHTML = posterMarkup(movie);
  $("#modalCategory").textContent = movie.category;
  $("#modalTitle").textContent = movie.title;
  $("#modalMeta").textContent = [movie.year, movie.duration, movie.rating ? `★ ${movie.rating}` : ""].filter(Boolean).join(" • ") || movie.category;
  $("#modalDescription").textContent = movie.description || "Ehhez a filmhez még nem adtál meg leírást.";
  const watch = $("#watchButton");
  if (movie.video) { watch.href = movie.video; watch.hidden = false; watch.target = "_blank"; watch.rel = "noopener"; $("#modalHint").textContent = "A lejátszás a videófájl megnyitásával indul."; }
  else { watch.hidden = true; $("#modalHint").textContent = "Ehhez a filmhez még nincs videófájl megadva."; }
  $("#movieModal").classList.add("open");
  $("#movieModal").setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function closeModal() { $("#movieModal").classList.remove("open"); $("#movieModal").setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; }
$("#movieModal").addEventListener("click", e => { if (e.target.matches("[data-close]")) closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
searchInput.addEventListener("input", renderMovies);
setupCategories();
loadMoviesFromVideosFolder().then(() => { setupTicker(); renderMovies(); });
