const CFG = window.CONFIG || {};

const state = {
  category: "video",
};

const els = {
  tabs: document.querySelectorAll(".tab"),
  form: document.getElementById("search-form"),
  input: document.getElementById("search-input"),
  btn: document.getElementById("search-btn"),
  status: document.getElementById("status"),
  results: document.getElementById("results"),
  empty: document.getElementById("empty-state"),
  configWarning: document.getElementById("config-warning"),
  contributeModal: document.getElementById("contribute-modal"),
  contributeClose: document.getElementById("contribute-close"),
  openGoogleBtn: document.getElementById("open-google-search"),
  googleModal: document.getElementById("google-modal"),
  googleClose: document.getElementById("google-close"),
  googleForm: document.getElementById("google-search-form"),
  googleInput: document.getElementById("google-search-input"),
  googleBtn: document.getElementById("google-search-btn"),
  googleStatus: document.getElementById("google-status"),
  googleResults: document.getElementById("google-results"),
};

document.addEventListener("click", (e) => {
  if (e.target.closest("[data-open-contribute]")) {
    openContributeModal();
  }
});
els.contributeClose.addEventListener("click", closeContributeModal);
els.contributeModal.addEventListener("click", (e) => {
  if (e.target === els.contributeModal) closeContributeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !els.contributeModal.hidden) closeContributeModal();
  if (e.key === "Escape" && !els.googleModal.hidden) closeGoogleModal();
});

function openContributeModal() {
  els.contributeModal.hidden = false;
}
function closeContributeModal() {
  els.contributeModal.hidden = true;
}

els.openGoogleBtn.addEventListener("click", () => {
  els.googleModal.hidden = false;
  els.googleInput.value = els.input.value.trim();
  els.googleInput.focus();
});
els.googleClose.addEventListener("click", closeGoogleModal);
els.googleModal.addEventListener("click", (e) => {
  if (e.target === els.googleModal) closeGoogleModal();
});
function closeGoogleModal() {
  els.googleModal.hidden = true;
}

els.googleForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const query = els.googleInput.value.trim();
  if (!query) return;

  if (!CFG.GOOGLE_API_KEY || !CFG.GOOGLE_CX) {
    els.googleStatus.hidden = false;
    els.googleStatus.textContent =
      "Google-поиск не настроен: впишите GOOGLE_API_KEY и GOOGLE_CX в config.js (см. README).";
    els.googleResults.innerHTML = "";
    return;
  }

  els.googleBtn.disabled = true;
  els.googleStatus.hidden = false;
  els.googleStatus.textContent = "Ищу в Google...";
  els.googleResults.innerHTML = "";

  try {
    const items = await searchGoogle(query);
    els.googleBtn.disabled = false;
    if (items.length === 0) {
      els.googleStatus.textContent = "Google ничего не нашёл по этому запросу.";
      return;
    }
    els.googleStatus.hidden = true;
    els.googleResults.innerHTML = items.map(renderGoogleResult).join("");
  } catch (err) {
    console.error("Google search", err);
    els.googleBtn.disabled = false;
    els.googleStatus.textContent = "Не удалось получить результаты Google. Попробуйте позже.";
  }
});

async function searchGoogle(query) {
  const res = await fetch(
    `https://www.googleapis.com/customsearch/v1?key=${CFG.GOOGLE_API_KEY}&cx=${CFG.GOOGLE_CX}&q=${encodeURIComponent(query)}`
  );
  if (!res.ok) throw new Error(`Google CSE ${res.status}`);
  const data = await res.json();
  return data.items || [];
}

function renderGoogleResult(item) {
  return `
    <div class="google-result">
      <a class="google-result-title" href="${item.link}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a>
      <span class="google-result-url">${escapeHtml(item.displayLink || item.link)}</span>
      <p class="google-result-snippet">${escapeHtml(item.snippet || "")}</p>
    </div>
  `;
}

els.tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    els.tabs.forEach((t) => {
      t.classList.remove("active");
      t.setAttribute("aria-selected", "false");
    });
    tab.classList.add("active");
    tab.setAttribute("aria-selected", "true");
    state.category = tab.dataset.category;
  });
});

els.form.addEventListener("submit", (e) => {
  e.preventDefault();
  const query = els.input.value.trim();
  if (!query) return;
  runSearch(query, state.category);
});

async function runSearch(query, category) {
  els.btn.disabled = true;
  els.empty.hidden = true;
  els.results.innerHTML = "";
  setStatus("Ищу...");
  hideConfigWarning();

  const searchers = getSearchersFor(category);
  const missingKeys = searchers.filter((s) => !s.hasKey).map((s) => s.name);

  const activeSearchers = searchers.filter((s) => s.hasKey);
  if (activeSearchers.length === 0) {
    setStatus("");
    showConfigWarning();
    els.empty.hidden = false;
    els.btn.disabled = false;
    return;
  }

  const settled = await Promise.allSettled(
    activeSearchers.map((s) => s.run(query))
  );

  let cards = [];
  const failedSources = [];
  settled.forEach((result, i) => {
    if (result.status === "fulfilled") {
      cards = cards.concat(result.value);
    } else {
      failedSources.push(activeSearchers[i].name);
      console.error(activeSearchers[i].name, result.reason);
    }
  });

  els.btn.disabled = false;

  if (cards.length === 0) {
    setStatus(
      failedSources.length
        ? `Ничего не найдено. Не удалось получить ответ от: ${failedSources.join(", ")}.`
        : "Ничего не найдено. Попробуйте другой запрос."
    );
    els.results.innerHTML = `
      <div class="no-results">
        <p>Не получилось найти то, что вы искали?</p>
        <button type="button" class="contribute-btn" data-open-contribute>
          📤 Отправить файл
        </button>
      </div>
    `;
    return;
  }

  let statusMsg = `Найдено: ${cards.length}`;
  if (missingKeys.length) statusMsg += ` (без ключей пропущены: ${missingKeys.join(", ")})`;
  if (failedSources.length) statusMsg += ` · ошибка у: ${failedSources.join(", ")}`;
  setStatus(statusMsg);

  els.results.innerHTML = cards.map(renderCard).join("");
}

function getSearchersFor(category) {
  switch (category) {
    case "video":
      return [
        { name: "Pexels", hasKey: !!CFG.PEXELS_API_KEY, run: searchPexelsVideos },
        { name: "Pixabay", hasKey: !!CFG.PIXABAY_API_KEY, run: searchPixabayVideos },
      ];
    case "photo":
      return [
        { name: "Pexels", hasKey: !!CFG.PEXELS_API_KEY, run: searchPexelsPhotos },
        { name: "Pixabay", hasKey: !!CFG.PIXABAY_API_KEY, run: searchPixabayPhotos },
      ];
    case "music":
      return [
        { name: "Jamendo", hasKey: !!CFG.JAMENDO_CLIENT_ID, run: searchJamendo },
      ];
    case "sfx":
      return [
        { name: "Freesound", hasKey: !!CFG.FREESOUND_API_KEY, run: searchFreesound },
      ];
    default:
      return [];
  }
}

// ---------- Pexels ----------

async function searchPexelsVideos(query) {
  const res = await fetch(
    `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&per_page=15`,
    { headers: { Authorization: CFG.PEXELS_API_KEY } }
  );
  if (!res.ok) throw new Error(`Pexels video ${res.status}`);
  const data = await res.json();
  return (data.videos || []).map((v) => {
    const file =
      v.video_files.find((f) => f.quality === "sd") || v.video_files[0];
    return {
      type: "video",
      thumb: v.image,
      mediaUrl: file ? file.link : null,
      title: `Видео от ${v.user?.name || "Pexels"}`,
      source: "Pexels",
      sourceUrl: v.url,
      downloadUrl: file ? file.link : v.url,
    };
  });
}

async function searchPexelsPhotos(query) {
  const res = await fetch(
    `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=15`,
    { headers: { Authorization: CFG.PEXELS_API_KEY } }
  );
  if (!res.ok) throw new Error(`Pexels photo ${res.status}`);
  const data = await res.json();
  return (data.photos || []).map((p) => ({
    type: "photo",
    thumb: p.src.medium,
    mediaUrl: p.src.medium,
    title: p.alt || `Фото от ${p.photographer}`,
    source: "Pexels",
    sourceUrl: p.url,
    downloadUrl: p.src.original,
  }));
}

// ---------- Pixabay ----------

async function searchPixabayVideos(query) {
  const res = await fetch(
    `https://pixabay.com/api/videos/?key=${CFG.PIXABAY_API_KEY}&q=${encodeURIComponent(query)}&per_page=15`
  );
  if (!res.ok) throw new Error(`Pixabay video ${res.status}`);
  const data = await res.json();
  return (data.hits || []).map((v) => {
    const file = v.videos.medium || v.videos.small || v.videos.tiny;
    return {
      type: "video",
      thumb: file ? file.thumbnail : null,
      mediaUrl: file ? file.url : null,
      title: v.tags || "Видео с Pixabay",
      source: "Pixabay",
      sourceUrl: `https://pixabay.com/videos/id-${v.id}/`,
      downloadUrl: file ? file.url : `https://pixabay.com/videos/id-${v.id}/`,
    };
  });
}

async function searchPixabayPhotos(query) {
  const res = await fetch(
    `https://pixabay.com/api/?key=${CFG.PIXABAY_API_KEY}&q=${encodeURIComponent(query)}&per_page=15`
  );
  if (!res.ok) throw new Error(`Pixabay photo ${res.status}`);
  const data = await res.json();
  return (data.hits || []).map((p) => ({
    type: "photo",
    thumb: p.webformatURL,
    mediaUrl: p.webformatURL,
    title: p.tags || "Фото с Pixabay",
    source: "Pixabay",
    sourceUrl: p.pageURL,
    downloadUrl: p.largeImageURL || p.webformatURL,
  }));
}

// ---------- Freesound (звуковые эффекты) ----------

async function searchFreesound(query) {
  const fields = "id,name,username,previews,url";
  const res = await fetch(
    `https://freesound.org/apiv2/search/text/?query=${encodeURIComponent(query)}&fields=${fields}&page_size=15&token=${CFG.FREESOUND_API_KEY}`
  );
  if (!res.ok) throw new Error(`Freesound ${res.status}`);
  const data = await res.json();
  return (data.results || []).map((s) => ({
    type: "audio",
    thumb: null,
    mediaUrl: s.previews ? s.previews["preview-hq-mp3"] : null,
    title: s.name,
    source: "Freesound",
    sourceUrl: s.url,
    downloadUrl: s.previews ? s.previews["preview-hq-mp3"] : s.url,
    author: s.username,
  }));
}

// ---------- Jamendo (музыка) ----------

async function searchJamendo(query) {
  const res = await fetch(
    `https://api.jamendo.com/v3.0/tracks/?client_id=${CFG.JAMENDO_CLIENT_ID}&format=json&limit=15&namesearch=${encodeURIComponent(query)}&include=musicinfo`
  );
  if (!res.ok) throw new Error(`Jamendo ${res.status}`);
  const data = await res.json();
  return (data.results || []).map((t) => ({
    type: "audio",
    thumb: t.image,
    mediaUrl: t.audio,
    title: `${t.name} — ${t.artist_name}`,
    source: "Jamendo",
    sourceUrl: t.shareurl,
    downloadUrl: t.audiodownload || t.audio,
    author: t.artist_name,
  }));
}

// ---------- Rendering ----------

function renderCard(item) {
  const media = renderMedia(item);
  return `
    <article class="card">
      <div class="card-media${item.type === "audio" ? " audio" : ""}">
        ${media}
      </div>
      <div class="card-body">
        <div class="card-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
        <div class="card-meta">
          <span class="source-badge">${item.source}</span>
          ${item.author ? `<span>${escapeHtml(item.author)}</span>` : ""}
        </div>
        <div class="card-actions">
          <a href="${item.sourceUrl}" target="_blank" rel="noopener noreferrer">Источник</a>
          <a class="primary" href="${item.downloadUrl}" target="_blank" rel="noopener noreferrer" download>Скачать</a>
        </div>
      </div>
    </article>
  `;
}

function renderMedia(item) {
  if (item.type === "photo") {
    return `<img src="${item.thumb}" alt="${escapeHtml(item.title)}" loading="lazy">`;
  }
  if (item.type === "video") {
    return item.mediaUrl
      ? `<video src="${item.mediaUrl}" poster="${item.thumb || ""}" controls preload="metadata"></video>`
      : `<img src="${item.thumb || ""}" alt="${escapeHtml(item.title)}" loading="lazy">`;
  }
  if (item.type === "audio") {
    return `
      ${item.thumb ? `<img src="${item.thumb}" alt="" style="width:64px;height:64px;border-radius:8px;object-fit:cover;margin-bottom:10px;">` : ""}
      <audio src="${item.mediaUrl || ""}" controls preload="none"></audio>
    `;
  }
  return "";
}

function setStatus(text) {
  els.status.hidden = !text;
  els.status.textContent = text;
}

function showConfigWarning() {
  els.configWarning.hidden = false;
}
function hideConfigWarning() {
  els.configWarning.hidden = true;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str || "";
  return div.innerHTML;
}
