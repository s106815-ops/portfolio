// ─── MENU NA TELEFONIE ───
(function () {
  const button = document.getElementById('burgerBtn');
  const menu = document.getElementById('mobileMenu');
  if (!button || !menu) return;

  const setMenu = open => {
    menu.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
  };
  const isOpen = () => menu.classList.contains('is-open');

  button.addEventListener('click', () => setMenu(!isOpen()));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

  // Esc i dotkniecie strony poza menu tez je zamykaja
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !isOpen()) return;
    setMenu(false);
    button.focus();
  });
  document.addEventListener('click', e => {
    if (isOpen() && !menu.contains(e.target) && !button.contains(e.target)) setMenu(false);
  });
})();

// ─── PODGLAD ROLKI: krotka petla bez dzwieku ───
// Gra tylko wtedy, gdy ja widac. Przy ograniczonym ruchu zostaje sam obrazek.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.querySelectorAll('.clip__loop').forEach(video => {
    const button = video.closest('.path__screen').querySelector('.clip__pause');
    let stoppedByUser = false;

    const play = () => video.play().catch(() => { /* przegladarka zabronila, zostaje obrazek */ });
    const label = () => {
      button.classList.toggle('is-paused', stoppedByUser);
      button.setAttribute('aria-label', stoppedByUser ? button.dataset.graj : button.dataset.pauza);
    };

    button.addEventListener('click', () => {
      stoppedByUser = !stoppedByUser;
      if (stoppedByUser) video.pause(); else play();
      label();
    });
    button.hidden = false;
    label();

    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !stoppedByUser) play(); else video.pause();
    }, { threshold: 0.25 }).observe(video);
  });
})();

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
      <a class="player__link link" target="_blank" rel="noopener noreferrer"></a>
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

// ─── KONTAKT: wysylka formularza ───
// Wiadomosc idzie w tle na adres z atrybutu action (Formspree), bez przeladowania strony.
(function () {
  const form = document.getElementById('kontaktForm');
  if (!form) return;
  const status = document.getElementById('formStatus');
  const submit = document.getElementById('kontaktSubmit');

  // Komunikaty mozna nadpisac atrybutami data-msg-* na formularzu
  // (wersja EN podaje swoje); bez nich leca polskie domyslne.
  function msg(key, domyslny) {
    return form.dataset['msg' + key.charAt(0).toUpperCase() + key.slice(1)] || domyslny;
  }

  function setStatus(text) {
    status.textContent = text;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();

    const originalLabel = submit.textContent;
    submit.disabled = true;
    submit.textContent = msg('sending', 'Wysyłam...');
    setStatus('');

    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: new FormData(form)
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      form.reset();
      setStatus(msg('ok', 'Dziękuję, wiadomość dotarła. Odezwę się najszybciej jak mogę.'));
    } catch (err) {
      setStatus(msg('err', 'Nie udało się wysłać. Spróbuj jeszcze raz albo napisz do mnie na Instagramie: @damiansadlo_.'));
    } finally {
      submit.disabled = false;
      submit.textContent = originalLabel;
    }
  });
})();
