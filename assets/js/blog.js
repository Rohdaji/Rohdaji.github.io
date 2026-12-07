// 블로그 왼쪽 메뉴를 누르면 해당 카테고리 글만 보여줍니다.
// 주소는 /blog/?category=network&sub=opnsense&page=2 형식입니다.
// 글은 한 페이지에 PER_PAGE개씩 보여줍니다.
(() => {
  const root = document.querySelector('[data-blog]');
  if (!root) return;

  const nav = root.querySelector('.blog-nav');
  const links = [...root.querySelectorAll('[data-filter]')];
  const rows = [...root.querySelectorAll('[data-post]')];
  const title = root.querySelector('[data-current-title]');
  const description = root.querySelector('[data-current-description]');
  const selected = root.querySelector('[data-current-name]');
  const count = root.querySelector('[data-count]');
  const board = root.querySelector('[data-board]');
  const empty = root.querySelector('[data-empty]');
  const wide = window.matchMedia('(min-width: 48rem)');
  const pager = root.querySelector('[data-pager]');
  const main = root.querySelector('.blog-main');
  const pageTitle = document.title;
  const PER_PAGE = 5;

  function pageUrl(n) {
    const url = new URL(location.href);
    if (n > 1) url.searchParams.set('page', n);
    else url.searchParams.delete('page');
    return url.pathname + url.search;
  }

  function drawPager(page, pages) {
    pager.hidden = pages <= 1;
    pager.replaceChildren();
    if (pages <= 1) return;
    const add = (label, n, opts = {}) => {
      const el = document.createElement(opts.disabled ? 'span' : 'a');
      el.className = 'pager__item' + (opts.wide ? ' pager__item--step' : '');
      el.textContent = label;
      if (opts.ariaLabel) el.setAttribute('aria-label', opts.ariaLabel);
      if (opts.disabled) el.setAttribute('aria-disabled', 'true');
      else el.href = pageUrl(n);
      if (opts.current) el.setAttribute('aria-current', 'page');
      pager.append(el);
    };
    add('이전', page - 1, { wide: true, disabled: page === 1, ariaLabel: '이전 페이지' });
    for (let n = 1; n <= pages; n++) add(String(n), n, { current: n === page, ariaLabel: `${n}페이지` });
    add('다음', page + 1, { wide: true, disabled: page === pages, ariaLabel: '다음 페이지' });
  }

  function show() {
    const params = new URLSearchParams(location.search);
    const category = params.get('category') || '';
    const sub = params.get('sub') || '';
    const link = links.find(a => a.dataset.category === category && a.dataset.sub === sub) || links[0];

    const visible = rows.filter(row =>
      (!link.dataset.category || row.dataset.category === link.dataset.category) &&
      (!link.dataset.sub || row.dataset.sub === link.dataset.sub));

    const pages = Math.max(1, Math.ceil(visible.length / PER_PAGE));
    const page = Math.min(Math.max(parseInt(params.get('page'), 10) || 1, 1), pages);
    const shown = visible.slice((page - 1) * PER_PAGE, page * PER_PAGE);

    let number = visible.length - (page - 1) * PER_PAGE;
    for (const row of rows) {
      row.hidden = !shown.includes(row);
      if (!row.hidden) row.querySelector('[data-number]').textContent = number--;
    }
    drawPager(page, pages);

    for (const a of links) {
      if (a === link) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    const group = link.closest('.blog-nav__group');
    if (group) group.open = true;

    title.textContent = link.dataset.title;
    description.textContent = link.dataset.description;
    selected.textContent = link.dataset.title;
    if (count) count.textContent = `글 ${visible.length}개`;
    if (count) count.hidden = visible.length === 0;
    if (board) board.hidden = visible.length === 0;
    empty.hidden = visible.length > 0;
    document.title = link.dataset.category ? `${link.dataset.title} | ${pageTitle}` : pageTitle;
  }

  for (const a of links) {
    a.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.pushState(null, '', a.href);
      show();
      if (!wide.matches) nav.open = false;
    });
  }
  pager.addEventListener('click', event => {
    const a = event.target.closest('a');
    if (!a || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState(null, '', a.href);
    show();
    main.scrollIntoView({ block: 'start' });
  });
  window.addEventListener('popstate', show);

  // 넓은 화면에서는 메뉴를 항상 펼치고, 좁은 화면에서는 접어 둡니다.
  const fit = () => { nav.open = wide.matches; };
  wide.addEventListener('change', fit);
  fit();
  show();
})();
