document.documentElement.classList.add('js');

// ─── CUSTOM CURSOR ───
(function () {
  const ring = document.getElementById('cursor-ring');
  const dot  = document.getElementById('cursor-dot');
  if (!ring || !dot) return;
  if (window.matchMedia('(pointer: coarse)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let mouseX = 0, mouseY = 0, ringX = 0, ringY = 0;
  let visible = false;

  document.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.transform = `translate(${mouseX}px, ${mouseY}px)`;
    if (!visible) {
      visible = true;
      ring.style.opacity = '1';
      dot.style.opacity  = '1';
    }
  });

  document.addEventListener('mouseleave', () => {
    ring.style.opacity = '0';
    dot.style.opacity  = '0';
    visible = false;
  });

  function tick() {
    ringX += (mouseX - ringX) * 0.12;
    ringY += (mouseY - ringY) * 0.12;
    ring.style.transform = `translate(${ringX}px, ${ringY}px)`;
    requestAnimationFrame(tick);
  }
  tick();

  document.addEventListener('mouseover', e => {
    if (e.target.closest('a, button, summary')) ring.classList.add('cursor-ring--hover');
  });
  document.addEventListener('mouseout', e => {
    if (e.target.closest('a, button, summary')) ring.classList.remove('cursor-ring--hover');
  });
})();

// ─── NAVBAR: scroll effect + mobile menu ───
const navbar = document.getElementById('navbar');
const burgerBtn = document.getElementById('burgerBtn');
const mobileMenu = document.getElementById('mobileMenu');

if (navbar) {
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        navbar.classList.toggle('scrolled', window.scrollY > 40);
        ticking = false;
      });
      ticking = true;
    }
  });
}

if (burgerBtn && mobileMenu) {
  burgerBtn.addEventListener('click', () => {
    mobileMenu.classList.toggle('open');
  });

  mobileMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => mobileMenu.classList.remove('open'));
  });
}

// ─── STATS: animowane liczniki ───
// Wartosci docelowe siedza w HTML jako tresc (dzialaja bez JS, w podgladach
// linkow i dla botow). Animacja to tylko efekt wizualny: zeruje licznik
// dopiero w momencie wejscia sekcji w viewport.

// Polska odmiana rzeczownika przy liczbie: 1 -> rok, 2-4 -> lata, reszta -> lat
function plForm(n, one, few, many) {
  if (n === 1) return one;
  const last = n % 10, lastTwo = n % 100;
  if (last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) return few;
  return many;
}

function labelFor(labelEl, n) {
  if (!labelEl || !labelEl.dataset.pluralOne) return;
  labelEl.textContent = plForm(
    n,
    labelEl.dataset.pluralOne,
    labelEl.dataset.pluralFew,
    labelEl.dataset.pluralMany
  );
}

function animateCounter(el) {
  const target = parseInt(el.dataset.target, 10);
  if (!Number.isFinite(target)) return;
  const suffix = el.dataset.suffix || '';
  const labelEl = el.parentElement
    ? el.parentElement.querySelector('.stats__label[data-plural-one]')
    : null;

  // Reduced motion: zostawiamy gotowa wartosc z HTML, bez liczenia
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.classList.add('stats__number--glowing');
    return;
  }

  // Przy malej wartosci docelowej wyhamowanie dobija do konca w polowie czasu
  // i licznik stoi. Skracamy czas, zeby "4+" nie czekalo w miejscu.
  const duration = target <= 10 ? 900 : 1600;

  // requestAnimationFrame zamiast setInterval: liczenie trzyma sie klatek
  // (setInterval dryfuje i jest dlawiony w tle), a wykladnicze wyhamowanie
  // sprawia, ze licznik startuje energicznie i miekko dochodzi do wartosci.
  //
  // UWAGA: rAF nie tyka w ukrytej karcie. Dlatego zerujemy licznik dopiero
  // w pierwszej realnej klatce - gdyby animacja nigdy nie ruszyla, na ekranie
  // zostaje gotowa wartosc z HTML zamiast "0".
  let start = null;
  function krok(czas) {
    if (start === null) {
      start = czas;
      labelFor(labelEl, 0);
    }
    const t = Math.min((czas - start) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);        // ease-out cubic
    const shown = Math.round(target * eased);
    el.textContent = shown + suffix;
    labelFor(labelEl, shown);
    if (t < 1) {
      requestAnimationFrame(krok);
    } else {
      el.textContent = target + suffix;
      labelFor(labelEl, target);
      el.classList.add('stats__number--glowing');
    }
  }
  requestAnimationFrame(krok);
}

const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateCounter(entry.target);
      counterObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll('.stats__number').forEach(el => counterObserver.observe(el));

// ─── FILMY: odtwarzanie na stronie ───
// Link z data-embed otwiera film w okienku, zeby widz nie wychodzil ze strony.
// Bez JavaScriptu i z Ctrl/Cmd zostaje zwyklym linkiem do YouTube albo Instagrama.
(function () {
  const links = document.querySelectorAll('a[data-embed]');
  if (!links.length || typeof HTMLDialogElement !== 'function') return;

  const teksty = document.documentElement.lang === 'en'
    ? { zamknij: 'Close video', czekaj: 'Loading video…', youtube: 'Open on YouTube', instagram: 'Open on Instagram' }
    : { zamknij: 'Zamknij film', czekaj: 'Wczytuję film…', youtube: 'Otwórz na YouTube', instagram: 'Otwórz na Instagramie' };

  const player = document.createElement('dialog');
  player.className = 'player';
  player.setAttribute('aria-labelledby', 'playerTitle');
  player.innerHTML = `
    <div>
      <div class="player__bar">
        <p class="player__title" id="playerTitle"></p>
        <button type="button" class="player__close" aria-label="${teksty.zamknij}">&times;</button>
      </div>
      <div class="player__frame"></div>
      <a class="player__link" target="_blank" rel="noopener noreferrer"></a>
    </div>`;
  document.body.append(player);

  const title = player.querySelector('.player__title');
  const frame = player.querySelector('.player__frame');
  const link  = player.querySelector('.player__link');

  function openPlayer(source) {
    const instagram = source.hostname.endsWith('instagram.com');

    const iframe = document.createElement('iframe');
    iframe.title = source.dataset.title;
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    // Instagram wczytuje sie kilka sekund, do tego czasu widac napis zamiast pustki
    iframe.addEventListener('load', () => frame.classList.add('is-loaded'));
    // YouTube odmawia odtwarzania, gdy nie wie, na jakiej stronie jest film
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.src = source.dataset.embed;
    frame.classList.remove('is-loaded');
    frame.dataset.czekaj = teksty.czekaj;
    frame.replaceChildren(iframe);

    title.textContent = source.dataset.title;
    link.href = source.href;
    link.textContent = instagram ? teksty.instagram : teksty.youtube;
    player.classList.toggle('player--instagram', instagram);
    document.documentElement.classList.add('player-open');
    player.showModal();
  }

  links.forEach(source => {
    source.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      openPlayer(source);
    });
  });

  player.querySelector('.player__close').addEventListener('click', () => player.close());

  // klikniecie w ciemne tlo obok filmu
  player.addEventListener('click', e => {
    if (e.target === player) player.close();
  });

  // przyciskiem, tlem albo Esc: usuniecie ramki zatrzymuje film
  player.addEventListener('close', () => {
    if (player.open) return;   // zdazyl sie juz otworzyc nastepny film
    frame.replaceChildren();
    document.documentElement.classList.remove('player-open');
  });
})();

// ─── PROCES: sticky scroll ───
const procesScrollWrap = document.getElementById('procesScrollWrap');
const procesNodes = Array.from(document.querySelectorAll('.tl-node'));
const procesLines = Array.from(document.querySelectorAll('.node-line'));
const procesBlocks = Array.from(document.querySelectorAll('.step-block'));

if (procesScrollWrap) {
  let currentStepIdx = 0;
  const prevBtn = document.getElementById('processPrev');
  const nextBtn = document.getElementById('processNext');

  function updateNavButtons() {
    if (prevBtn) prevBtn.disabled = currentStepIdx === 0;
    if (nextBtn) nextBtn.disabled = currentStepIdx === procesBlocks.length - 1;
  }

  procesNodes.forEach((node, i) => {
    node.addEventListener('click', () => goToStep(i));
    // wezly to role="button", wiec musza reagowac na Enter i spacje
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        goToStep(i);
      }
    });
  });

  if (prevBtn) prevBtn.addEventListener('click', () => goToStep(currentStepIdx - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => goToStep(currentStepIdx + 1));

  function goToStep(idx) {
    if (idx === currentStepIdx) return;

    const oldBlock = procesBlocks[currentStepIdx];
    oldBlock.querySelectorAll(':scope > .proces__step-num, :scope > h3, :scope > p').forEach(el => {
      el.style.transition = 'none';
    });
    oldBlock.classList.remove('active');

    procesNodes.forEach((node, i) => {
      node.classList.remove('active', 'done');
      if (i < idx) node.classList.add('done');
      if (i === idx) node.classList.add('active');
      if (i === idx) node.setAttribute('aria-current', 'step');
      else node.removeAttribute('aria-current');
    });

    procesLines.forEach((line, i) => {
      line.classList.toggle('filled', i < idx);
    });

    currentStepIdx = idx;

    const newBlock = procesBlocks[idx];
    newBlock.querySelectorAll(':scope > .proces__step-num, :scope > h3, :scope > p').forEach(el => {
      el.style.transition = '';
    });
    void newBlock.offsetHeight;
    newBlock.classList.add('active');

    updateNavButtons();
  }

  updateNavButtons();
}

// ─── SCROLL REVEAL ───
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      // Staggered delay dla elementów w tej samej sekcji
      const siblings = entry.target.parentElement.querySelectorAll('.reveal');
      let delay = 0;
      siblings.forEach((el, idx) => {
        if (el === entry.target) delay = idx * 80;
      });
      setTimeout(() => {
        entry.target.classList.add('visible');
      }, delay);
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// ─── PORÓWNANIE: staggered list ───
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const grid = document.querySelector('.porownanie__grid');
  if (!grid) return;

  const badLis  = Array.from(grid.querySelectorAll('.porownanie__col--bad li'));
  const goodLis = Array.from(grid.querySelectorAll('.porownanie__col--good li'));

  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      badLis.forEach((li, i) => {
        setTimeout(() => li.classList.add('por-visible'), i * 100);
      });
      goodLis.forEach((li, i) => {
        setTimeout(() => li.classList.add('por-visible'), i * 100 + 60);
      });
      obs.unobserve(entry.target);
    });
  }, { threshold: 0.2 });

  obs.observe(grid);
})();

// ─── HERO REVEAL ───
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // wiersze naglowka, opis i przyciski pojawiaja sie po kolei
  document.querySelectorAll('.hero__line, .hero__sub, .hero__actions').forEach((el, i) => {
    setTimeout(() => el.classList.add('hero--visible'), i * 120);
  });
})();

// ─── FAQ: smooth toggle ───
document.querySelectorAll('.faq__item').forEach(item => {
  const btn  = item.querySelector('.faq__summary');
  const body = item.querySelector('.faq__body');
  if (!btn || !body) return;

  btn.addEventListener('click', () => {
    const isOpen = item.classList.contains('open');
    item.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(!isOpen));
    body.style.maxHeight = isOpen ? '0' : body.scrollHeight + 'px';
  });
});

// ─── KONTAKT: wysylka formularza ───
// Dwie sciezki:
//  1) data-endpoint ustawiony (Formspree) -> wysylka w tle, bez przeladowania
//  2) brak endpointu -> fallback mailto: otwiera klienta poczty z gotowa trescia,
//     dzieki czemu formularz dziala od pierwszego dnia, zanim endpoint powstanie
(function () {
  const form   = document.getElementById('kontaktForm');
  if (!form) return;
  const status = document.getElementById('formStatus');
  const submit = document.getElementById('kontaktSubmit');

  // Komunikaty mozna nadpisac atrybutami data-msg-* na formularzu
  // (wersja EN podaje swoje); bez nich lecą polskie domyslne.
  function msg(key, domyslny) {
    return form.dataset['msg' + key.charAt(0).toUpperCase() + key.slice(1)] || domyslny;
  }

  function setStatus(text, kind) {
    if (!status) return;
    status.textContent = text;
    status.className = 'form-status' + (kind ? ' form-status--' + kind : '');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const name = (data.get('name') || '').toString().trim();
    const mail = (data.get('email') || '').toString().trim();
    // nie nazywac tej stalej "msg" - zaslonilaby funkcje msg() i formularz przestaje wysylac
    const tresc = (data.get('message') || '').toString().trim();
    const endpoint = (form.dataset.endpoint || '').trim();

    // Fallback: brak skonfigurowanego endpointu
    if (!endpoint) {
      const subject = 'Zapytanie ze strony damians.me od ' + (name || 'nowego klienta');
      const body = 'Imie: ' + name + '\nEmail: ' + mail + '\n\n' + tresc;
      window.location.href = 'mailto:' + form.dataset.mailto
        + '?subject=' + encodeURIComponent(subject)
        + '&body=' + encodeURIComponent(body);
      setStatus(msg('mailto', 'Otwieram Twój program pocztowy z gotową wiadomością.'), 'ok');
      return;
    }

    submit.disabled = true;
    const originalLabel = submit.textContent;
    submit.textContent = msg('sending', 'Wysyłam...');
    setStatus('');

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: data
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      form.reset();
      setStatus(msg('ok', 'Dziękuję, wiadomość dotarła. Odezwę się najszybciej jak mogę.'), 'ok');
    } catch (err) {
      setStatus(msg('err', 'Nie udało się wysłać. Napisz proszę bezpośrednio na {mail}.')
        .replace('{mail}', form.dataset.mailto), 'err');
    } finally {
      submit.disabled = false;
      submit.textContent = originalLabel;
    }
  });
})();
