(function () {
  'use strict';

  const THEMES = {
    todos: 'Todos los temas',
    amor: 'Amor y desamor',
    humor: 'Humor y camp',
    narcisismo: 'Narcisismo y límites',
    salud: 'Salud mental',
    fiesta: 'Fiesta y noche',
    identidad: 'Identidad queer',
    copla: 'Copla y España',
    inculto: 'Cuarto álbum'
  };

  const PAGE_SIZE = 18;
  const data = Array.isArray(window.GAYFOLK_VIDEOCLIPS) ? window.GAYFOLK_VIDEOCLIPS : [];

  const filterBar = document.getElementById('filter-bar');
  const searchInput = document.getElementById('video-search');
  const grid = document.getElementById('video-grid');
  const resultsMeta = document.getElementById('results-meta');
  const loadMoreBtn = document.getElementById('load-more-btn');

  let activeTheme = 'todos';
  let query = '';
  let visibleCount = PAGE_SIZE;
  let activePlayer = null;

  function normalize(text) {
    return text.trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u0308]/g, '');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDate(iso) {
    if (!iso) return '';
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    const m = months[parseInt(parts[1], 10) - 1] || parts[1];
    return `${parseInt(parts[2], 10)} ${m} ${parts[0]}`;
  }

  function getFiltered() {
    const q = normalize(query);
    return data.filter((v) => {
      const matchTheme = activeTheme === 'todos' || (v.g && v.g.includes(activeTheme));
      const matchQuery = !q || normalize(v.t).includes(q) || (v.a && normalize(v.a).includes(q));
      return matchTheme && matchQuery;
    });
  }

  function createCard(v) {
    const article = document.createElement('article');
    article.className = 'video-card';

    const thumb = `https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/hqdefault.jpg`;
    const tagsHtml = (v.g || [])
      .map((code) => {
        const cls = code === 'inculto' ? 'tag-pill tag-pill--gold' : 'tag-pill';
        const label = code === 'inculto' ? '4.º álbum' : (THEMES[code] || code);
        return `<span class="${cls}">${escapeHtml(label)}</span>`;
      })
      .join('');

    const metaParts = [];
    if (v.a) metaParts.push(escapeHtml(v.a));
    if (v.f) metaParts.push(escapeHtml(formatDate(v.f)));

    article.innerHTML = `
      <div class="video-stage">
        <img src="${thumb}" alt="Miniatura del videoclip oficial ${escapeHtml(v.t)} de Mike Sain't Louis" loading="lazy" width="480" height="360" />
        <button type="button" class="video-play-btn" data-yt="${escapeHtml(v.id)}" data-title="${escapeHtml(v.t)}" aria-label="Reproducir videoclip ${escapeHtml(v.t)} en YouTube">
          <span class="play-badge" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
          </span>
        </button>
        ${v.d ? `<span class="duration-tag">${escapeHtml(v.d)}</span>` : ''}
      </div>
      <div class="video-body">
        <h3 class="video-title">${escapeHtml(v.t)}</h3>
        ${metaParts.length ? `<div class="video-meta">${metaParts.join(' · ')}</div>` : ''}
        <div class="video-tags">${tagsHtml}</div>
      </div>
    `;
    return article;
  }

  function render(append = false) {
    const filtered = getFiltered();
    const slice = filtered.slice(0, visibleCount);

    const start = append ? grid.children.length : 0;
    if (!append) {
      grid.replaceChildren();
      activePlayer = null;
    }

    if (slice.length === 0) {
      grid.innerHTML = '<div class="empty-state"><p>No hay videoclips que coincidan. Cambia de tema o reinicia la búsqueda.</p><button type="button" class="btn reset-btn">Limpiar filtros</button></div>';
      resultsMeta.textContent = 'Sin coincidencias en este filtro';
      loadMoreBtn.hidden = true;
      return;
    }

    const frag = document.createDocumentFragment();
    slice.slice(start).forEach((v) => frag.appendChild(createCard(v)));
    grid.appendChild(frag);

    const unit = filtered.length === 1 ? 'videoclip' : 'videoclips';
    const theme = activeTheme === 'todos' ? '' : ` · ${THEMES[activeTheme]}`;
    resultsMeta.textContent = `${slice.length} de ${filtered.length} ${unit}${theme}`;

    loadMoreBtn.hidden = slice.length >= filtered.length;
    if (append) grid.children[start]?.querySelector('.video-play-btn')?.focus();
  }

  // Event delegation for lazy YouTube nocookie embed
  grid.addEventListener('click', (e) => {
    if (e.target.closest('.reset-btn')) {
      query = searchInput.value = '';
      selectTheme('todos');
      searchInput.focus();
      return;
    }
    const btn = e.target.closest('.video-play-btn');
    if (!btn) return;
    const ytId = btn.getAttribute('data-yt');
    const title = btn.getAttribute('data-title') || 'Videoclip oficial de Mike Sain\'t Louis';
    const stage = btn.closest('.video-stage');
    if (!ytId || !stage) return;

    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0`;
    iframe.title = `Videoclip oficial: ${title}`;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';

    if (activePlayer) activePlayer.stage.replaceChildren(...activePlayer.original);
    activePlayer = { stage, original: [...stage.childNodes] };
    stage.replaceChildren(iframe);
    iframe.focus();
  });

  function selectTheme(key) {
    activeTheme = key;
    visibleCount = PAGE_SIZE;
    filterBar.querySelectorAll('.chip').forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.theme === key));
    });
    render();
  }

  // Render filter chips
  Object.entries(THEMES).forEach(([key, label]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip';
    btn.dataset.theme = key;
    btn.textContent = label;
    btn.setAttribute('aria-pressed', key === activeTheme ? 'true' : 'false');
    btn.addEventListener('click', () => selectTheme(key));
    filterBar.appendChild(btn);
  });

  searchInput.addEventListener('input', () => {
    query = searchInput.value;
    visibleCount = PAGE_SIZE;
    render();
  });

  loadMoreBtn.addEventListener('click', () => {
    visibleCount += PAGE_SIZE;
    render(true);
  });

  render();
})();
