(() => {
  const applicationUrl = `${location.origin}/app/#/application`;
  const assetPrefix = document.body.dataset.assetPrefix || '../';
  const assetUrl = (path) => `${assetPrefix}${path}`;
  const titleSlug = (title) => String(title || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  function encodePreset(preset) {
    const bytes = new TextEncoder().encode(JSON.stringify(preset));
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function applicationLink(preset) {
    if (!preset) return applicationUrl;
    return `${applicationUrl}?view=${encodeURIComponent(encodePreset(preset))}`;
  }

  function visualBlocks(item) {
    return (item.blocks || []).filter((block) => block.type === 'visualizer');
  }

  function accentColor(item) {
    const color = Number(item.accentColor);
    return Number.isFinite(color) ? `#${(color & 0xffffff).toString(16).padStart(6, '0')}` : '#28665d';
  }

  function removeDraftReplacements(items) {
    const draftPublishIds = new Set(
      items.filter((item) => item.status === 'draft').map((item) => item.publishId).filter(Boolean),
    );
    return items.filter((item) => item.status === 'draft' || !draftPublishIds.has(item.id));
  }

  function makeInfographicCard(item, index, total, href, isListing = false) {
    const isDraft = item.status === 'draft';
    const visual = visualBlocks(item)[0];
    const link = document.createElement('a');
    link.className = `infographic-card${isListing ? ' listing-card' : ''}`;
    link.href = href;
    link.setAttribute('aria-label', `Lire l’infographie : ${item.title}`);

    if (!isDraft) {
      const meta = document.createElement('div');
      meta.className = 'card-meta';
      meta.textContent = `${item.category || 'Infographie'}${item.createdAt ? ` · ${item.createdAt}` : ''}`;
      meta.style.color = accentColor(item);
      const count = document.createElement('span');
      count.textContent = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
      meta.append(count);
      link.append(meta);
    }

    const title = document.createElement('h3');
    title.textContent = item.title || 'Infographie PosiSocio';
    link.append(title);

    if (isDraft) {
      const message = document.createElement('div');
      message.className = 'card-draft';
      message.textContent = 'Infographie en cours de construction.';
      link.append(message);
    } else {
      const summary = document.createElement('p');
      summary.textContent = item.summary || '';
      const preview = document.createElement('div');
      preview.className = 'card-visual';
      const image = document.createElement('img');
      image.src = assetUrl(item.snapshotPath || visual?.snapshotPath || '');
      image.alt = `Aperçu de l’infographie « ${item.title} »`;
      image.loading = 'lazy';
      preview.append(image);
      link.append(summary, preview);

      const action = document.createElement('div');
      action.className = 'card-action';
      action.style.color = accentColor(item);
      action.innerHTML = '<span>Lire l’infographie</span><span aria-hidden="true">→</span>';
      link.append(action);
    }
    return link;
  }

  function addArticleBlock(container, item, block) {
    if (block.type === 'text' && typeof block.text === 'string') {
      const heading = block.format === 'subtitle';
      const element = document.createElement(heading ? 'h3' : 'p');
      if (heading) element.className = 'text-block-title';
      element.textContent = block.text;
      const textBlock = document.createElement('div');
      textBlock.className = `entry-text-block${block.spaceAround === true ? ' has-space-before' : ''}`;
      textBlock.append(element);
      container.append(textBlock);
      return;
    }

    if (block.type === 'visualizer') {
      const snapshot = block.snapshotPath || item.snapshotPath;
      if (!snapshot) return;
      const figure = document.createElement('figure');
      figure.className = 'entry-block';
      const preset = block.preset || item.preset;
      if (block.toolSnapshotPath) {
        const toolImage = document.createElement('img');
        toolImage.className = 'visual-tool';
        toolImage.src = assetUrl(block.toolSnapshotPath);
        toolImage.alt = `Réglages de la vue « ${item.title} »`;
        toolImage.loading = 'lazy';
        toolImage.style.height = preset?.toolViewer?.type === 'geography-circle' ? '260px' : '150px';
        figure.append(toolImage);
      }
      const link = document.createElement('a');
      link.className = 'visual-link';
      link.href = applicationLink(preset);
      if (preset) link.classList.add('has-preset');
      link.setAttribute('aria-label', preset ? `Ouvrir cette visualisation dans l’application : ${item.title}` : `Ouvrir l’infographie : ${item.title}`);
      const image = document.createElement('img');
      image.src = assetUrl(snapshot);
      image.alt = `Visualisation PosiSocio : ${item.title}`;
      image.loading = 'lazy';
      link.append(image);
      figure.append(link);
      container.append(figure);
      return;
    }

    if (block.type === 'image' && typeof block.imagePath === 'string') {
      const image = document.createElement('img');
      image.className = 'entry-image';
      image.src = assetUrl(block.imagePath);
      image.alt = item.title || 'Illustration de l’infographie';
      image.loading = 'lazy';
      container.append(image);
    }
  }

  function makeArticle(item) {
    const article = document.createElement('article');
    article.className = 'infographic-entry';
    const heading = document.createElement('header');
    heading.className = 'entry-heading';
    if (item.status !== 'draft') {
      const categoryRow = document.createElement('div');
      categoryRow.className = 'entry-category';
      categoryRow.style.color = accentColor(item);
      const icon = document.createElement('span');
      icon.className = 'entry-category-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = '◉';
      const category = document.createElement('span');
      category.textContent = item.category || 'Infographie';
      categoryRow.append(icon, category);
      heading.append(categoryRow);
    }
    const title = document.createElement('h2');
    title.textContent = item.title || 'Infographie PosiSocio';
    heading.append(title);
    if (item.status === 'draft') {
      const status = document.createElement('p');
      status.className = 'draft-message';
      status.textContent = 'Infographie en cours de construction.';
      article.append(heading, status);
      return article;
    }
    const summary = document.createElement('p');
    summary.className = 'entry-summary';
    summary.textContent = item.summary || '';
    heading.append(summary);
    if (item.createdAt) {
      const date = document.createElement('p');
      date.className = 'entry-date';
      date.textContent = `Créée le ${item.createdAt}`;
      heading.append(date);
    }
    article.append(heading);
    for (const block of item.blocks || []) addArticleBlock(article, item, block);
    if (item.source) {
      const source = document.createElement('p');
      source.className = 'entry-source';
      source.setAttribute('role', 'note');
      source.textContent = `Sources : ${item.source}`;
      const divider = document.createElement('hr');
      divider.className = 'entry-source-divider';
      article.append(divider);
      article.append(source);
    }
    return article;
  }

  function normalizeSearchText(value) {
    return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae');
  }

  function matchesSearch(item, query, category) {
    if (category && item.category !== category) return false;
    const searchableText = [
      item.category,
      item.title,
      item.summary,
      item.source,
      ...(item.blocks || []).filter((block) => block.type === 'text').map((block) => block.text),
    ].join(' ');
    const keywords = normalizeSearchText(query.trim()).split(/\s+/).filter(Boolean);
    const normalized = normalizeSearchText(searchableText);
    return keywords.every((word) => normalized.includes(word));
  }

  function renderListing(items, container, searchInput, categories, resultCount) {
    let activeCategory = null;
    const render = () => {
      const filtered = items.filter((item) => matchesSearch(item, searchInput.value, activeCategory));
      if (resultCount) resultCount.textContent = `${filtered.length} ${filtered.length === 1 ? 'infographie' : 'infographies'}`;
      container.replaceChildren();
      if (filtered.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'listing-empty';
        empty.textContent = 'Aucune infographie ne correspond.';
        container.append(empty);
        return;
      }
      filtered.forEach((item, index) => {
        container.append(makeInfographicCard(item, index, filtered.length, `?titre=${encodeURIComponent(titleSlug(item.title))}`, true));
      });
    };

    const categoryNames = [...new Set(items.map((item) => item.category).filter(Boolean))].sort();
    const addChip = (label, value) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'category-chip';
      chip.textContent = label;
      chip.setAttribute('aria-pressed', String(activeCategory === value));
      chip.addEventListener('click', () => {
        activeCategory = value;
        categories.querySelectorAll('.category-chip').forEach((item) => {
          item.setAttribute('aria-pressed', String(item.dataset.category === (value || '')));
        });
        render();
      });
      chip.dataset.category = value || '';
      categories.append(chip);
    };

    categories.replaceChildren();
    addChip('Toutes', null);
    categoryNames.forEach((category) => addChip(category, category));
    searchInput.addEventListener('input', render);
    render();
  }

  function renderPagination(items, carousel) {
    const dots = document.getElementById('carouselDots');
    const pagination = document.getElementById('carouselPagination');
    if (!dots || !pagination) return;
    dots.replaceChildren();
    let activeIndex = 0;
    const previous = pagination.querySelector('[data-carousel="previous"]');
    const next = pagination.querySelector('[data-carousel="next"]');
    const dotButtons = items.map((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', `Infographie ${index + 1} : ${item.title}`);
      button.setAttribute('aria-current', String(index === activeIndex));
      button.innerHTML = '<span aria-hidden="true"></span>';
      button.addEventListener('click', () => goTo(index));
      dots.append(button);
      return button;
    });
    const update = () => {
      previous.disabled = activeIndex <= 0;
      next.disabled = activeIndex >= items.length - 1;
      carousel.closest('.carousel-frame')?.classList.toggle('is-at-end', activeIndex >= items.length - 1);
      dotButtons.forEach((button, index) => button.setAttribute('aria-current', String(index === activeIndex)));
    };
    const goTo = (index) => {
      activeIndex = Math.max(0, Math.min(index, items.length - 1));
      const slides = [...carousel.children];
      carousel.scrollTo({
        left: slides[activeIndex].offsetLeft - slides[0].offsetLeft,
        behavior: 'instant',
      });
      update();
    };
    previous.addEventListener('click', () => goTo(activeIndex - 1));
    next.addEventListener('click', () => goTo(activeIndex + 1));
    let scrolling = false;
    carousel.addEventListener('scroll', () => {
      if (scrolling) return;
      scrolling = true;
      requestAnimationFrame(() => {
        const slides = [...carousel.children];
        const firstOffset = slides[0].offsetLeft;
        activeIndex = slides.reduce((closest, slide, index) => {
          const currentDistance = Math.abs(slide.offsetLeft - firstOffset - carousel.scrollLeft);
          const closestDistance = Math.abs(slides[closest].offsetLeft - firstOffset - carousel.scrollLeft);
          return currentDistance < closestDistance ? index : closest;
        }, 0);
        update();
        scrolling = false;
      });
    }, { passive: true });
    update();
  }

  function showError(container) {
    if (!container) return;
    container.replaceChildren();
    const message = document.createElement('p');
    message.className = 'status-message';
    message.textContent = 'Les infographies ne sont pas disponibles pour le moment.';
    container.append(message);
  }

  async function loadInfographics() {
    const home = document.getElementById('homeInfographics');
    const catalog = document.getElementById('infographicCatalog');
    if (!home && !catalog) return;
    try {
      const response = await fetch(assetUrl('assets/infographics/index.json'));
      if (!response.ok) throw new Error('Catalogue inaccessible');
      const items = removeDraftReplacements(await response.json());
      if (home) {
        home.replaceChildren(...items.map((item, index) => makeInfographicCard(item, index, items.length, `infographies/?titre=${encodeURIComponent(titleSlug(item.title))}`)));
        home.querySelectorAll('img').forEach((image) => image.addEventListener('error', () => image.remove(), { once: true }));
        renderPagination(items, home);
      }
      if (catalog) {
        const parameters = new URLSearchParams(location.search);
        const selectedTitle = parameters.get('titre');
        const selectedId = parameters.get('id');
        const browse = document.getElementById('infographicBrowse');
        const detail = document.getElementById('infographicDetail');
        if (selectedTitle || selectedId) {
          const selected = items.find((item) => selectedTitle
            ? titleSlug(item.title) === selectedTitle
            : item.id === selectedId);
          browse.hidden = true;
          detail.hidden = false;
          const back = document.createElement('a');
          back.className = 'button detail-back';
          back.href = './';
          back.textContent = 'Toutes les infographies';
          detail.append(back, makeArticle(selected || { title: 'Infographie introuvable', status: 'draft' }));
          detail.querySelectorAll('img').forEach((image) => image.addEventListener('error', () => image.closest('figure, .visual-tool')?.remove(), { once: true }));
        } else {
          const searchInput = document.getElementById('infographicSearch');
          const clearSearch = document.getElementById('clearSearch');
          const categories = document.getElementById('categoryFilters');
          const resultCount = document.getElementById('resultsCount');
          renderListing(items, catalog, searchInput, categories, resultCount);
          searchInput.addEventListener('input', () => clearSearch.classList.toggle('is-visible', searchInput.value.length > 0));
          clearSearch.addEventListener('click', () => {
            searchInput.value = '';
            clearSearch.classList.remove('is-visible');
            searchInput.dispatchEvent(new Event('input'));
            searchInput.focus();
          });
        }
      }
    } catch (error) {
      showError(home || catalog);
    }
  }

  loadInfographics();
})();