// 연혁이 화면에 들어오거나 메뉴에서 연혁을 누르면 위에서부터 한 글자씩 써지듯 보여줍니다.
// 타이핑 중에 연혁을 누르면 바로 끝까지 보여줍니다. 움직임 줄이기 설정이면 효과 없이 보여줍니다.
(() => {
  const root = document.querySelector('.history');
  if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const CHAR_MS = 11;   // 한 글자
  const ENTRY_MS = 100; // 항목 사이 쉬는 시간

  // 띄어쓰기만 있는 조각은 빼고, 글자가 있는 조각을 화면 순서대로 모읍니다.
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: node => (node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  const pieces = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    pieces.push({ node, text: node.nodeValue, block: node.parentElement.closest('.history__entry, .history__year-title') });
  }

  let run = 0;
  let running = false;

  function showAll() {
    run++;
    running = false;
    for (const p of pieces) p.node.nodeValue = p.text;
    root.querySelectorAll('.is-hidden').forEach(el => el.classList.remove('is-hidden'));
    root.removeAttribute('aria-busy');
  }

  async function play() {
    const id = ++run;
    running = true;
    root.setAttribute('aria-busy', 'true');
    for (const p of pieces) {
      p.node.nodeValue = '';
      p.block?.classList.add('is-hidden');
    }
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    let block = null;
    for (const p of pieces) {
      if (p.block !== block) {
        if (block) await wait(ENTRY_MS);
        if (id !== run) return;
        block = p.block;
        block?.classList.remove('is-hidden');
      }
      const chars = Array.from(p.text);
      for (let i = 1; i <= chars.length; i++) {
        if (id !== run) return;
        p.node.nodeValue = chars.slice(0, i).join('');
        await wait(CHAR_MS);
      }
    }
    if (id === run) showAll();
  }

  // 처음 화면에 들어올 때 한 번 재생합니다.
  const observer = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) {
      observer.disconnect();
      play();
    }
  }, { threshold: 0.15 });
  observer.observe(root);

  // 연혁 링크를 누르면 다시 재생하고, 재생 중이면 바로 끝까지 보여줍니다.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href$="#history"]');
    if (!link) return;
    observer.disconnect();
    if (running) showAll();
    else play();
  });
})();
