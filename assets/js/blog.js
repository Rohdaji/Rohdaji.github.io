// 블로그 왼쪽 메뉴를 누르면 해당 카테고리 글만 보여줍니다.
// 주소는 /blog/?category=network&sub=opnsense 형식입니다.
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
  const wide = window.matchMedia('(min-width: 56rem)');
  const pageTitle = document.title;

  function show() {
    const params = new URLSearchParams(location.search);
    const category = params.get('category') || '';
    const sub = params.get('sub') || '';
    const link = links.find(a => a.dataset.category === category && a.dataset.sub === sub) || links[0];

    const visible = rows.filter(row =>
      (!link.dataset.category || row.dataset.category === link.dataset.category) &&
      (!link.dataset.sub || row.dataset.sub === link.dataset.sub));

    let number = visible.length;
    for (const row of rows) {
      row.hidden = !visible.includes(row);
      if (!row.hidden) row.querySelector('[data-number]').textContent = number--;
    }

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
  window.addEventListener('popstate', show);

  // 넓은 화면에서는 메뉴를 항상 펼치고, 좁은 화면에서는 접어 둡니다.
  const fit = () => { nav.open = wide.matches; };
  wide.addEventListener('change', fit);
  fit();
  show();
})();
