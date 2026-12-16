// 모든 페이지 공통: 다크 모드 스위치와 코드 블록 복사 버튼.
(() => {
  const root = document.documentElement;

  // 다크 모드: 누를 때마다 바꾸고 localStorage에 기억합니다.
  const toggle = document.querySelector('[data-theme-toggle]');
  const meta = document.querySelector('meta[name="theme-color"]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer;

  function apply(theme) {
    root.dataset.theme = theme;
    if (meta) meta.content = theme === 'dark' ? '#0b0b0c' : '#ffffff';
    if (toggle) {
      toggle.setAttribute('aria-checked', String(theme === 'dark'));
      toggle.title = theme === 'dark' ? '라이트 모드로 바꾸기' : '다크 모드로 바꾸기';
    }
  }

  apply(root.dataset.theme === 'dark' ? 'dark' : 'light');

  if (toggle) {
    toggle.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      if (!reduce.matches) {
        root.classList.add('theme-anim');
        clearTimeout(timer);
        timer = setTimeout(() => root.classList.remove('theme-anim'), 500);
      }
      apply(next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  // 직접 고른 적이 없으면 기기 설정이 바뀔 때 따라갑니다.
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => {
    let saved = null;
    try { saved = localStorage.getItem('theme'); } catch (e) {}
    if (!saved) apply(event.matches ? 'dark' : 'light');
  });

  // 코드 블록 복사 버튼: 글 안의 모든 코드 블록 오른쪽 위에 붙입니다.
  const copyIcon = '<svg class="icon-copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M16 8V5.5A2.5 2.5 0 0 0 13.5 3h-8A2.5 2.5 0 0 0 3 5.5v8A2.5 2.5 0 0 0 5.5 16H8"/></svg>';
  const checkIcon = '<svg class="icon-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  }

  for (const pre of document.querySelectorAll('.prose pre')) {
    const block = document.createElement('div');
    block.className = 'code-block';
    pre.before(block);
    block.append(pre);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-button';
    button.setAttribute('aria-label', '코드 복사');
    button.title = '복사';
    button.innerHTML = copyIcon + checkIcon;
    const bar = document.createElement('div');
    bar.className = 'code-block__bar';
    bar.append(button);
    block.prepend(bar);

    let reset;
    button.addEventListener('click', async () => {
      const code = pre.querySelector('code') || pre;
      try {
        await copyText(code.innerText.replace(/\n$/, ''));
      } catch (e) {
        button.title = '복사하지 못했습니다';
        return;
      }
      button.classList.add('is-copied');
      button.setAttribute('aria-label', '복사됨');
      button.title = '복사됨';
      clearTimeout(reset);
      reset = setTimeout(() => {
        button.classList.remove('is-copied');
        button.setAttribute('aria-label', '코드 복사');
        button.title = '복사';
      }, 2000);
    });
  }

  // 썸네일: 비율이 썸네일(16:10)과 많이 다른 사진은 확대하지 않고 통째로 보여줍니다.
  function fitThumb(img) {
    const ratio = img.naturalWidth / img.naturalHeight;
    if (ratio > 2.4 || ratio < 1) img.classList.add('is-fit');
  }
  for (const img of document.querySelectorAll('.thumb img')) {
    if (img.complete && img.naturalWidth) fitThumb(img);
    else img.addEventListener('load', () => fitThumb(img), { once: true });
  }

  // 목차: "0. ", "1. "처럼 번호로 시작하는 h2, h3만 모아 오른쪽 목차를 만듭니다.
  // 지금 읽는 제목은 진한 글씨로 표시합니다.
  const toc = document.querySelector('[data-toc]');
  const headings = [...document.querySelectorAll('.prose > h2, .prose > h3')]
    .filter(heading => /^\d+(\.\d+)*\./.test(heading.textContent.trim()));
  if (toc && headings.length >= 2) {
    const list = toc.querySelector('.toc__list');
    const links = headings.map((heading, i) => {
      if (!heading.id) heading.id = 'section-' + (i + 1);
      const item = document.createElement('li');
      item.className = 'toc__item toc__item--' + heading.tagName.toLowerCase();
      const link = document.createElement('a');
      link.href = '#' + heading.id;
      link.textContent = heading.textContent.trim();
      item.append(link);
      list.append(item);
      return link;
    });
    toc.hidden = false;
    // 목차가 길어 잘리면 목차 칸만 따로 스크롤됩니다.
    const side = toc.closest('[data-side]') || toc;

    let current = -1;
    let ticking = false;

    function update() {
      ticking = false;
      const line = parseFloat(getComputedStyle(root).fontSize) * 6;
      let index = -1;
      for (let i = 0; i < headings.length; i++) {
        if (headings[i].getBoundingClientRect().top <= line) index = i;
        else break;
      }
      // 맨 아래까지 내렸으면 마지막 제목을 강조합니다.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) index = headings.length - 1;
      if (index === current) return;
      if (current >= 0) {
        links[current].classList.remove('is-active');
        links[current].removeAttribute('aria-current');
      }
      current = index;
      if (current < 0) return;
      const active = links[current];
      active.classList.add('is-active');
      active.setAttribute('aria-current', 'location');
      const top = active.getBoundingClientRect().top - side.getBoundingClientRect().top + side.scrollTop;
      if (top < side.scrollTop || top + active.offsetHeight > side.scrollTop + side.clientHeight) {
        side.scrollTop = top - side.clientHeight / 3;
      }
    }
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }
})();
