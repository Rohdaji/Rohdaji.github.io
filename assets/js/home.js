// 블로그 홈: 카테고리·태그로 전체 글 거르기, 페이지 나누기, 태그 목록.
// 주소에 ?category=web&tag=jwt&page=2 처럼 남아서 새로고침이나 뒤로 가기에도 그대로 보입니다.
(() => {
  const home = document.querySelector('[data-home]');
  if (!home) return;

  const PAGE = 6;
  const items = [...home.querySelectorAll('[data-post]')];
  const title = home.querySelector('[data-posts-title]');
  const count = home.querySelector('[data-posts-count]');
  const showAll = home.querySelector('[data-show-all]');
  const empty = home.querySelector('[data-empty]');
  const pager = home.querySelector('[data-pager]');
  const catLinks = [...home.querySelectorAll('.home__side [data-filter]')];
  const tagBox = home.querySelector('[data-tag-box]');
  const tagTitle = home.querySelector('[data-tags-title]');
  const tagList = home.querySelector('[data-tag-list]');
  const section = home.querySelector('#posts');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 태그는 글 제목 맨 앞의 [대괄호] 안 글자입니다. 예: "[WEB] JWT 토큰" → WEB. [OPNsense][VLAN]처럼 여러 개를 붙여도 됩니다.
  // 대소문자는 가리지 않고 묶고, 화면에는 가장 많이 쓴 표기를 보여줍니다.
  function titleTags(title) {
    const tags = [];
    let rest = title.trim();
    let m;
    while ((m = rest.match(/^\[([^\]]+)\]\s*/))) {
      tags.push(m[1]);
      rest = rest.slice(m[0].length);
    }
    return tags;
  }
  const tagKey = tag => tag.trim().toLowerCase();
  const spellings = new Map();
  for (const item of items) {
    item.tagKeys = titleTags(item.querySelector('.card__title').textContent).map(t => t.trim()).filter(Boolean).map(tag => {
      const key = tagKey(tag);
      const forms = spellings.get(key) || new Map();
      forms.set(tag, (forms.get(tag) || 0) + 1);
      spellings.set(key, forms);
      return key;
    });
  }
  const label = key => [...spellings.get(key).entries()].sort((a, b) => b[1] - a[1])[0][0];

  const state = { category: '', tag: '', page: 1 };

  function readUrl() {
    const params = new URLSearchParams(location.search);
    const category = params.get('category') || '';
    state.category = catLinks.some(link => link.dataset.filter === category) ? category : '';
    const tag = tagKey(params.get('tag') || '');
    state.tag = spellings.has(tag) ? tag : '';
    state.page = Math.max(1, parseInt(params.get('page'), 10) || 1);
  }

  function writeUrl() {
    const params = new URLSearchParams();
    if (state.category) params.set('category', state.category);
    if (state.tag) params.set('tag', state.tag);
    if (state.page > 1) params.set('page', state.page);
    const query = params.toString();
    history.pushState(null, '', (query ? '?' + query : location.pathname) + '#posts');
  }

  function pop(list) {
    if (reduce) return;
    list.forEach((el, i) => {
      el.classList.remove('is-entering');
      el.style.setProperty('--i', i);
      void el.offsetWidth;
      el.classList.add('is-entering');
    });
  }

  // 카테고리를 고르면 그 카테고리 글에 붙은 태그만, 아니면 전체 태그를 많이 쓴 순서로 보여줍니다.
  function renderTags(inCategory) {
    const counts = new Map();
    for (const item of inCategory) for (const key of new Set(item.tagKeys)) counts.set(key, (counts.get(key) || 0) + 1);
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || label(a[0]).localeCompare(label(b[0])));
    const active = catLinks.find(link => link.dataset.filter === state.category);
    tagTitle.textContent = state.category && active ? `${active.dataset.name} 태그` : '전체 태그';
    tagList.replaceChildren(...sorted.map(([key, n]) => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tag';
      button.dataset.tag = key;
      button.setAttribute('aria-pressed', String(key === state.tag));
      button.innerHTML = `#${escapeHtml(label(key))} <span>${n}</span>`;
      li.append(button);
      return li;
    }));
    tagBox.hidden = sorted.length === 0;
    pop([...tagList.children]);
  }

  function escapeHtml(text) {
    return text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function renderPager(pages) {
    pager.hidden = pages <= 1;
    if (pages <= 1) { pager.replaceChildren(); return; }
    const parts = [];
    const add = (text, page, extra = '') => {
      const disabled = page < 1 || page > pages;
      const current = page === state.page && !extra;
      const el = document.createElement(disabled || current ? 'span' : 'button');
      el.className = 'pager__item' + (extra ? ' pager__item--step' : '');
      el.textContent = text;
      if (!disabled && !current) { el.type = 'button'; el.dataset.page = page; }
      if (current) el.setAttribute('aria-current', 'page');
      if (disabled) el.setAttribute('aria-disabled', 'true');
      parts.push(el);
    };
    add('이전', state.page - 1, 'step');
    for (let p = 1; p <= pages; p++) add(String(p), p);
    add('다음', state.page + 1, 'step');
    pager.replaceChildren(...parts);
  }

  function render(animate = true) {
    const inCategory = items.filter(item => !state.category || item.dataset.category === state.category);
    if (state.tag && !inCategory.some(item => item.tagKeys.includes(state.tag))) state.tag = '';
    const matched = inCategory.filter(item => !state.tag || item.tagKeys.includes(state.tag));
    const pages = Math.max(1, Math.ceil(matched.length / PAGE));
    state.page = Math.min(state.page, pages);

    items.forEach(item => { item.hidden = true; });
    const visible = matched.slice((state.page - 1) * PAGE, state.page * PAGE);
    visible.forEach(item => { item.hidden = false; });
    if (animate) pop(visible);

    const active = catLinks.find(link => link.dataset.filter === state.category);
    const name = state.category && active ? active.dataset.name : '전체 글';
    title.textContent = state.tag ? `${name} · #${label(state.tag)}` : name;
    count.textContent = `글 ${matched.length}개`;
    empty.hidden = matched.length > 0;
    catLinks.forEach(link => {
      if (link === active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    renderTags(inCategory);
    renderPager(pages);
  }

  function go(change) {
    Object.assign(state, change);
    writeUrl();
    render();
    section.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  catLinks.forEach(link => {
    link.addEventListener('click', event => {
      event.preventDefault();
      go({ category: link.dataset.filter, tag: '', page: 1 });
    });
  });

  tagList.addEventListener('click', event => {
    const button = event.target.closest('[data-tag]');
    if (!button) return;
    go({ tag: button.dataset.tag === state.tag ? '' : button.dataset.tag, page: 1 });
  });

  pager.addEventListener('click', event => {
    const button = event.target.closest('[data-page]');
    if (button) go({ page: Number(button.dataset.page) });
  });

  showAll.addEventListener('click', event => {
    event.preventDefault();
    go({ category: '', tag: '', page: 1 });
  });

  window.addEventListener('popstate', () => { readUrl(); render(); });

  readUrl();
  render(false);
})();
