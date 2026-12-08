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
})();
