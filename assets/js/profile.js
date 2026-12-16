// 프로필 페이지 움직임.
// - 섹션이 화면에 들어오면 아래에서 튕기듯 올라옵니다.
// - 위 섹션 메뉴의 검정 알약이 지금 보는 섹션으로 튕기며 옮겨 갑니다.
// - 왼쪽 진행선이 스크롤한 만큼 그려집니다.
// - 연혁 섹션이 보이면 연혁 선이 위에서부터 저절로 그려지고 항목이 차례로 켜집니다.
// 움직임 줄이기 설정이면 튕김과 그리기 효과 없이 바로 보여줍니다.
(() => {
  const profile = document.querySelector('[data-profile]');
  if (!profile) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sections = [...profile.querySelectorAll('[data-pf-section]')];
  const navLinks = [...profile.querySelectorAll('.profile-nav__list a')];
  const pill = profile.querySelector('.profile-nav__pill');
  const rail = profile.querySelector('.profile-rail');
  const dots = [...profile.querySelectorAll('[data-rail-dot]')];
  const lists = [...profile.querySelectorAll('.history__list')];

  if (!reduce) {
    profile.classList.add('motion');
    const seen = new IntersectionObserver(found => {
      for (const entry of found) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          if (entry.target.id === 'history') drawHistory();
          seen.unobserve(entry.target);
        }
      }
    }, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });
    sections.forEach(section => seen.observe(section));
  }

  // 연혁 자동 그리기: 연도별 선을 차례로 그리면서, 선이 닿는 순간 그 항목을 켭니다.
  function drawHistory() {
    const STEP = 280;      // 항목 하나에 걸리는 시간(ms)
    let at = 450;          // 섹션이 튕겨 올라온 뒤 시작
    for (const list of lists) {
      const own = [...list.querySelectorAll('.history__entry')];
      const duration = Math.max(1, own.length) * STEP;
      list.style.setProperty('--delay', at + 'ms');
      list.style.setProperty('--dur', duration + 'ms');
      list.classList.add('is-drawn');
      own.forEach((entry, i) => setTimeout(() => entry.classList.add('is-lit'), at + i * STEP + 60));
      at += duration;
    }
  }

  let current = null;

  function movePill(link) {
    if (!link) { pill.style.opacity = '0'; return; }
    pill.style.transform = `translateX(${link.offsetLeft}px)`;
    pill.style.width = link.offsetWidth + 'px';
    pill.style.opacity = '1';
  }

  function maxScroll() {
    return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }

  function placeDots() {
    const max = maxScroll();
    dots.forEach(dot => {
      const section = document.getElementById(dot.dataset.railDot);
      const at = Math.min(1, Math.max(0, (section.offsetTop - 120) / max));
      dot.dataset.at = at;
      dot.style.setProperty('--at', at * 100 + '%');
    });
  }

  let ticking = false;
  function update() {
    ticking = false;
    const view = window.innerHeight;

    // 지금 보는 섹션: 화면 위쪽 40% 선을 지난 마지막 섹션
    let active = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= view * 0.4) active = section;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) active = sections[sections.length - 1];
    if (active !== current) {
      current = active;
      navLinks.forEach(link => {
        if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
      movePill(navLinks.find(link => link.hash === '#' + active.id));
    }

    // 왼쪽 진행선
    const progress = Math.min(1, window.scrollY / maxScroll());
    if (rail) {
      rail.style.setProperty('--progress', progress);
      dots.forEach(dot => dot.classList.toggle('is-passed', progress + 0.02 >= Number(dot.dataset.at)));
    }

  }

  function schedule() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', () => { placeDots(); movePill(navLinks.find(link => current && link.hash === '#' + current.id)); schedule(); });
  window.addEventListener('load', () => { placeDots(); schedule(); });
  placeDots();
  update();
})();
