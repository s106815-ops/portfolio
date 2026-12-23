// ─── WSPOLNE ───
const korzen = document.documentElement;
// klase "ruch" dodaje skrypt w naglowku strony, chyba ze system prosi o ograniczony ruch
const RUCH = korzen.classList.contains('ruch');
const EN = korzen.lang === 'en';
const MYSZ = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const tnij = (v, od = 0, doo = 1) => Math.min(doo, Math.max(od, v));
const gladko = t => t * t * (3 - 2 * t);
const szerokie = () => window.innerWidth >= 900;

// Jedna petla rysowania dla calej strony. Funkcja zwraca true, dopoki ma co robic,
// wiec gdy nic sie nie rusza, strona nie zuzywa procesora.
const zadania = new Set();
let klatkaNr = 0, poprzednia = 0;
function obudz(f) {
  zadania.add(f);
  if (!klatkaNr) { poprzednia = 0; klatkaNr = requestAnimationFrame(klatka); }
}
function klatka(teraz) {
  const dt = poprzednia ? Math.min(.05, (teraz - poprzednia) / 1000) : 1 / 60;
  poprzednia = teraz;
  for (const f of [...zadania]) if (!f(dt)) zadania.delete(f);
  klatkaNr = zadania.size ? requestAnimationFrame(klatka) : 0;
}

// ─── RUCH ZWIAZANY Z PRZEWIJANIEM ───
// Strona przewija sie zwyczajnie, nic jej nie zatrzymuje. Scena dostaje liczbe 0-1:
// jak daleko element przeszedl przez ekran. Polozenia mierzymy raz, nie w kazdej klatce.
const sceny = [];
const ekran = { w: window.innerWidth, h: window.innerHeight };
let widok = window.scrollY;   // przewiniecie, lekko wygladzone
const odGory = el => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; };

// od i doo to pary [miejsce na elemencie, miejsce na ekranie], np. [0, .9]: gora elementu na 90% ekranu
function scena(el, od, doo, rysuj) {
  const s = { el, od, doo, rysuj, p: -1 };
  sceny.push(s);
  return s;
}

function zmierz() {
  ekran.w = window.innerWidth; ekran.h = window.innerHeight;
  const koniec = korzen.scrollHeight - ekran.h;
  for (const s of sceny) {
    const y = odGory(s.el), h = s.el.offsetHeight;
    s.b = Math.min(y + h * s.doo[0] - ekran.h * s.doo[1], koniec);
    s.a = Math.min(y + h * s.od[0] - ekran.h * s.od[1], s.b - 1);
    s.p = -1;
  }
  obudz(przewin);
}
function przewin(dt) {
  widok += (window.scrollY - widok) * (1 - Math.exp(-dt * 13));
  if (Math.abs(window.scrollY - widok) < .4) widok = window.scrollY;
  for (const s of sceny) {
    const p = tnij((widok - s.a) / (s.b - s.a));
    if (p !== s.p) { s.p = p; s.rysuj(p); }
  }
  return widok !== window.scrollY;
}
if (RUCH) {
  window.addEventListener('scroll', () => obudz(przewin), { passive: true });
  // zmiana okna, rozwiniete pytanie, doczytany kroj pisma: polozenia trzeba zmierzyc od nowa
  let plan = 0;
  new ResizeObserver(() => { cancelAnimationFrame(plan); plan = requestAnimationFrame(zmierz); }).observe(document.body);
  window.addEventListener('resize', () => { cancelAnimationFrame(plan); plan = requestAnimationFrame(zmierz); });
}

// ─── LITERY ───
const WYHAMUJ = 'cubic-bezier(.16, 1, .3, 1)';
const SPREZYNA = window.CSS?.supports('transition-timing-function', 'linear(0, 1)') ? getComputedStyle(korzen).getPropertyValue('--sprezyna').trim() : WYHAMUJ;

// Dzieli napis na litery. Czytnik ekranu ich nie widzi, dostaje caly napis osobno.
function litery(tekst) {
  const napis = document.createElement('span');
  napis.className = 'fala';
  napis.setAttribute('aria-hidden', 'true');
  let n = 0;
  for (const slowo of tekst.split(' ')) {
    if (n) napis.append(' ');
    const s = napis.appendChild(document.createElement('span'));
    for (const znak of slowo) {
      const l = s.appendChild(document.createElement('span'));
      l.textContent = l.dataset.l = znak;
      l.style.setProperty('--n', n++);
    }
  }
  return napis;
}
// Po najechaniu litery przetaczaja sie jedna po drugiej (style: .fala)
function fala(el, tekst = el.textContent.trim()) {
  if (!RUCH) { el.textContent = tekst; return; }
  el.replaceChildren(litery(tekst));
  if (!el.hasAttribute('aria-hidden')) el.closest('a, button')?.setAttribute('aria-label', tekst);
}
// Podmienia napis w ramce: stare litery odchodza do gory, nowe wchodza z dolu.
// Zwyczajnie przetaczaja sie jak licznik, a miekko: rozmywaja sie jak naglowki przy wejsciu.
function podmien(ramka, tekst, { krok = 12, czas = 460, miekko = false } = {}) {
  [...ramka.children].slice(0, -1).forEach(e => e.remove());
  const stare = ramka.lastElementChild, przed = ramka.offsetWidth;
  const nowe = tekst ? litery(tekst) : document.createElement('span');
  ramka.append(nowe);
  if (!stare) return;
  if (!RUCH) { stare.remove(); return; }
  const poza = kier => miekko ? { opacity: 0, transform: `translateY(${kier * .42}em)`, filter: 'blur(9px)' } : { transform: `translateY(${kier * 105}%)` };
  const naMiejscu = miekko ? { opacity: 1, transform: 'none', filter: 'blur(0)' } : { transform: 'none' };
  const ruchy = [];
  stare.querySelectorAll('[data-l]').forEach((l, i) => ruchy.push(l.animate([naMiejscu, poza(-1)], { duration: czas * (miekko ? .7 : 1), delay: i * krok * .7, easing: miekko ? 'ease-in' : 'cubic-bezier(.3, .8, .2, 1)', fill: 'both' })));
  nowe.querySelectorAll('[data-l]').forEach((l, i) => l.animate([poza(1), naMiejscu], { duration: czas * (miekko ? 1.5 : 1), delay: (miekko ? 260 : 0) + i * krok, easing: miekko ? WYHAMUJ : 'cubic-bezier(.3, .8, .2, 1)', fill: 'backwards' }));
  if (!miekko) ramka.animate([{ width: przed + 'px' }, { width: nowe.offsetWidth + (tekst ? parseFloat(getComputedStyle(nowe).marginRight) : 0) + 'px' }], { duration: 620, easing: SPREZYNA });
  Promise.all(ruchy.map(r => r.finished)).then(() => stare.remove(), () => { /* przyszla nastepna podmiana */ });
}
document.querySelectorAll('[data-fala]').forEach(el => fala(el));

// ─── MENU ───
(function () {
  const pasek = document.getElementById('navbar');
  const pigulka = pasek?.querySelector('.pill');
  const przycisk = document.getElementById('burgerBtn');
  const menu = document.getElementById('mobileMenu');
  const napis = document.getElementById('pillNow');
  if (!pigulka || !przycisk || !menu || !napis) return;
  const wnetrze = menu.querySelector('.pill__in');
  const linki = [...menu.querySelectorAll('.pill__nav a')];
  const wszystkie = [...menu.querySelectorAll('a')];
  wszystkie.forEach((a, i) => a.style.setProperty('--i', i));

  // ─ otwieranie: na telefonie pigulka rosnie w karte, na tablecie rozwija linki obok siebie
  const otwarte = () => pigulka.classList.contains('is-open');
  const zaslona = document.createElement('div');
  zaslona.className = 'zaslona';
  pasek.after(zaslona);
  // pasek z zegarem (Android i starsze iPhone'y) ma kolor tego, co jest pod menu
  const kolor = document.querySelector('meta[name="theme-color"]'), jasny = kolor?.content;
  const barwa = () => { if (kolor) kolor.content = pasek.classList.contains('is-ciemno') ? '#0c0c0d' : otwarte() && !szerokie() ? '#a9a9aa' : jasny; };
  let skad = 0, sprzatanie = 0;
  function ustaw(tak) {
    if (tak === otwarte()) return;
    clearTimeout(sprzatanie);
    if (!szerokie()) {
      // karta rosnie dokladnie z szerokosci pigulki i do niej wraca
      pigulka.style.transition = 'none';
      pigulka.style.removeProperty('--w0');
      pigulka.classList.remove('is-open');
      const w = pigulka.offsetWidth;
      if (!tak) pigulka.classList.add('is-open');
      pigulka.style.setProperty('--w0', w + 'px');
      pigulka.offsetWidth;
      pigulka.style.transition = '';
      if (!tak) sprzatanie = setTimeout(() => { pigulka.style.removeProperty('--w0'); zaslona.style.height = ''; }, 800);
    }
    skad = window.scrollY;
    if (tak && !szerokie()) {
      const gora = Math.max(0, skad - 400);
      zaslona.style.top = gora + 'px';
      zaslona.style.height = Math.min(window.innerHeight + 800, korzen.scrollHeight - gora) + 'px';
    }
    pigulka.classList.toggle('is-open', tak);
    pasek.classList.toggle('is-menu', tak);
    barwa();
    przycisk.setAttribute('aria-expanded', String(tak));
  }
  przycisk.addEventListener('click', e => {
    ustaw(!otwarte());
    // na szerokim ekranie kropki znikaja po otwarciu, wiec klawiatura przechodzi na pierwszy link
    if (e.detail === 0 && otwarte() && szerokie()) setTimeout(() => linki[0].focus({ preventScroll: true }), 60);
  });
  pigulka.addEventListener('click', e => { if (e.target.closest('a')) ustaw(false); });
  // Esc, dotkniecie strony obok i przewijanie tez zamykaja menu
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !otwarte()) return;
    ustaw(false);
    nad = false;
    zwin();
    setTimeout(() => przycisk.focus(), 60);
  });
  document.addEventListener('click', e => { if (otwarte() && !pigulka.contains(e.target)) ustaw(false); });

  // ─ jasna plamka plynie pod linkiem: pod kursorem albo pod biezaca sekcja
  const plamka = document.createElement('span');
  plamka.className = 'pill__plamka';
  wnetrze.prepend(plamka);
  let biezacy = null, widoczna = false;
  function podswietl(a) {
    if (a) {
      // pierwsza pojawia sie od razu na miejscu, bez przejazdu od brzegu
      if (!widoczna) plamka.style.transition = 'opacity .25s';
      plamka.style.transform = `translateX(${a.offsetLeft}px)`;
      plamka.style.width = a.offsetWidth + 'px';
      if (!widoczna) { plamka.offsetWidth; plamka.style.transition = ''; }
    }
    widoczna = !!a;
    plamka.style.opacity = a ? 1 : 0;
  }
  if (MYSZ) {
    wszystkie.forEach(a => a.addEventListener('pointerenter', () => podswietl(a)));
    wnetrze.addEventListener('pointerleave', () => podswietl(biezacy));
  }

  // ─ zwijanie przy przewijaniu; mysz albo klawiatura nad menu rozwija je z powrotem
  let nad = false, wyjscie = 0;
  const zwin = () => pigulka.classList.toggle('is-small', window.scrollY > 120 && !nad);
  const najedz = tak => { clearTimeout(wyjscie); if (tak) { nad = true; zwin(); } else wyjscie = setTimeout(() => { nad = false; zwin(); }, 260); };
  pigulka.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') najedz(true); });
  pigulka.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !pigulka.querySelector(':focus-visible')) najedz(false); });
  pigulka.addEventListener('focusin', e => { if (e.target !== przycisk && e.target.matches(':focus-visible')) najedz(true); });
  pigulka.addEventListener('focusout', e => {
    if (!e.relatedTarget || pigulka.contains(e.relatedTarget)) return;
    ustaw(false);
    najedz(false);
  });

  // ─ w zwinietym menu widac, w ktorej czesci strony jestes
  const nazwy = new Map(linki.map(a => [a.hash.slice(1), a]));
  nazwy.set('gawron', linki[0]);
  const sekcje = [...document.querySelectorAll('main section[id]')];
  let nazwa = '', kandydat = '';
  function gdzie() {
    zwin();
    if (otwarte() && Math.abs(window.scrollY - skad) > 50) ustaw(false);
    const teraz = sekcje.filter(s => s.getBoundingClientRect().top < window.innerHeight * .45).pop();
    const link = nazwy.get(teraz?.id) || null;
    if (link !== biezacy) {
      biezacy?.removeAttribute('aria-current');
      link?.setAttribute('aria-current', 'true');
      biezacy = link;
      if (!wnetrze.matches(':hover')) podswietl(biezacy);
    }
    // sekcje mijane w biegu nie migaja: nazwa zmienia sie, gdy utrzyma sie przez dwa pomiary
    const nowa = link ? link.textContent : teraz?.id === 'kontakt' ? (EN ? 'Contact' : 'Kontakt') : '';
    if (nowa === nazwa) { kandydat = nowa; return; }
    if (nowa !== kandydat) { kandydat = nowa; pozniej(); return; }
    nazwa = nowa;
    przycisk.setAttribute('aria-label', nowa ? 'Menu: ' + nowa : 'Menu');
    podmien(napis, nowa);
  }
  let czeka = false;
  function pozniej() { if (!czeka) { czeka = true; setTimeout(() => { czeka = false; gdzie(); }, 90); } }
  window.addEventListener('scroll', pozniej, { passive: true });
  window.addEventListener('resize', pozniej);
  podmien(napis, '');
  gdzie();

  // ─ nad ciemna czescia strony szklo ciemnieje: pilnuje tego waski pasek ekranu na wysokosci menu
  const ciemne = new Set();
  const przyMenu = new IntersectionObserver(wpisy => {
    wpisy.forEach(w => ciemne[w.isIntersecting ? 'add' : 'delete'](w.target));
    pasek.classList.toggle('is-ciemno', ciemne.size > 0);
    barwa();
  }, { rootMargin: '-4% 0px -95% 0px' });
  document.querySelectorAll('.case, .kontakt, .footer').forEach(s => przyMenu.observe(s));
  const stopka = document.querySelector('.footer');
  if (stopka) new IntersectionObserver(wpisy => document.body.classList.toggle('is-dol', wpisy.at(-1).isIntersecting)).observe(stopka);

  // ─ przycisk w menu jest cichy, dopoki na ekranie widac duzy przycisk albo formularz
  const duze = new Set();
  const obok = new IntersectionObserver(wpisy => {
    wpisy.forEach(w => duze[w.isIntersecting ? 'add' : 'delete'](w.target));
    pasek.classList.toggle('is-cicho', duze.size > 0);
  }, { rootMargin: '-64px 0px 0px 0px' });
  document.querySelectorAll('.hero__actions .btn, #kontaktForm').forEach(e => obok.observe(e));

  // na starcie widac samo nazwisko, po chwili pigulka sie rozwija
  setTimeout(() => pigulka.classList.add('is-jest'), 380);
})();

// ─── PODGLAD ROLKI: krotka petla bez dzwieku ───
// Gra tylko wtedy, gdy ja widac. Przy ograniczonym ruchu zostaje sam obrazek.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.querySelectorAll('.clip__loop').forEach(video => {
    const button = video.closest('.path__screen').querySelector('.clip__pause');
    let stoppedByUser = false, widac = false;

    const graj = () => {
      if (widac && !stoppedByUser && !korzen.classList.contains('spokoj')) video.play().catch(() => { /* przegladarka zabronila, zostaje obrazek */ });
      else video.pause();
    };
    const label = () => {
      button.classList.toggle('is-paused', stoppedByUser);
      button.setAttribute('aria-label', stoppedByUser ? button.dataset.graj : button.dataset.pauza);
    };

    button.addEventListener('click', () => { stoppedByUser = !stoppedByUser; graj(); label(); });
    document.addEventListener('spokoj', graj);
    button.hidden = false;
    label();

    new IntersectionObserver(([entry]) => { widac = entry.isIntersecting; graj(); }, { threshold: 0.25 }).observe(video);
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

    const napis = submit.querySelector('[data-fala]'), zwykly = napis.textContent;
    submit.disabled = true;
    fala(napis, msg('sending', 'Wysyłam...'));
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
      fala(napis, zwykly);
    }
  });
})();

// ─── WEJSCIA: naglowki slowo po slowie, listy jedno po drugim ───
// Dzieli tekst na slowa. Twarde spacje zostaja w srodku slowa, wiec "z formularzem" sie nie rozdzieli.
function potnij(el) {
  const slowa = [];
  (function idz(wezel) {
    for (const d of [...wezel.childNodes]) {
      if (d.nodeType === Node.ELEMENT_NODE) { idz(d); continue; }
      if (d.nodeType !== Node.TEXT_NODE) continue;
      const nowe = document.createDocumentFragment();
      for (const kawalek of d.textContent.split(/([ \n\t]+)/)) {
        if (!kawalek) continue;
        if (!kawalek.trim() && !kawalek.includes('\u00a0')) { nowe.append(' '); continue; }
        const s = document.createElement('span');
        s.className = 'w';
        s.textContent = kawalek;
        slowa.push(s);
        nowe.append(s);
      }
      d.replaceWith(nowe);
    }
  })(el);
  return slowa;
}

if (RUCH) {
  const obserwator = new IntersectionObserver(wpisy => {
    // te, ktore pojawily sie razem, wchodza jedno po drugim
    wpisy.filter(w => w.isIntersecting).forEach((w, i) => {
      if (w.target.parentElement.hasAttribute('data-kolejno')) w.target.style.setProperty('--i', i);
      w.target.classList.add('jest');
      obserwator.unobserve(w.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });

  document.querySelectorAll('[data-slowa]').forEach(h => {
    potnij(h).forEach((s, i, w) => s.style.setProperty('--i', w.length > 9 ? (i * 9 / w.length).toFixed(2) : i));
    h.classList.add('is-pociete');
    if (!h.closest('.hero')) obserwator.observe(h);
  });
  document.querySelectorAll('.napis').forEach(h => {
    h.querySelectorAll('.w').forEach((s, i) => s.style.setProperty('--i', i));
    obserwator.observe(h);
  });
  document.querySelectorAll('[data-wejscie], [data-kolejno] > *').forEach(el => obserwator.observe(el));
}

// ─── RESZTA PROJEKTU GAWRON LABS: zdjecia wczytuja sie, gdy ktos siega po przycisk ───
(function () {
  const reszta = document.querySelector('.reszta');
  if (!reszta) return;
  const wczytaj = () => reszta.querySelectorAll('img[loading]').forEach(i => { i.loading = 'eager'; });
  ['pointerenter', 'pointerdown', 'focusin'].forEach(z => reszta.firstElementChild.addEventListener(z, wczytaj, { once: true, passive: true }));
})();

// ─── TASMA FILMOW: zdjecia wczytuja sie, zanim ktos przesunie ja palcem ───
(function () {
  const tasma = document.getElementById('tasma');
  if (!tasma) return;
  new IntersectionObserver(([w], o) => {
    if (!w.isIntersecting) return;
    o.disconnect();
    tasma.querySelectorAll('img[loading]').forEach(i => { i.loading = 'eager'; });
  }, { rootMargin: '700px 0px' }).observe(tasma);
})();

// ─── KARTY Z GLEBIA ───
// Zwykla miniatura jest od razu. Gdy strona sie wczyta, klada sie na niej dwa kadry:
// tlo i wycieta postac. Przesuwane osobno daja wrazenie przestrzeni.
const glebie = new Map();
function przesun(thumb, x, y) {
  const g = glebie.get(thumb);
  if (!g) return;
  const w = g.w;
  g.przod.style.translate = `${(x * w * .014).toFixed(2)}px ${(y * w * .008).toFixed(2)}px`;
  g.tlo.style.translate = `${(-x * w * .026).toFixed(2)}px ${(-y * w * .014).toFixed(2)}px`;
}
if (RUCH && !navigator.connection?.saveData) {
  const zlecone = new Set();
  const naklada = async thumb => {
    if (zlecone.has(thumb)) return;
    zlecone.add(thumb);
    const wzor = thumb.querySelector('img');
    const adres = r => wzor.getAttribute('src').replace(/film-.*$/, `karta-${thumb.dataset.glebia}-${r}`);
    const warstwa = r => {
      const i = new Image();
      i.className = `glebia__${r}`;
      i.alt = '';
      i.sizes = wzor.sizes;
      // te same szerokosci, co zwykla miniatura; najwieksza bierze tylko telefon z bardzo gestym ekranem
      i.srcset = [480, 720, 1080].filter(s => wzor.srcset.includes(`${s}w`)).map(s => `${adres(r)}-${s}.webp ${s}w`).join(', ');
      i.src = `${adres(r)}-720.webp`;
      return i;
    };
    const tlo = warstwa('tlo'), przod = warstwa('przod');
    try { await Promise.all([tlo.decode(), przod.decode()]); } catch { return; /* zostaje zwykla miniatura */ }
    const g = document.createElement('span');
    g.className = 'glebia';
    g.setAttribute('aria-hidden', 'true');
    g.append(tlo, przod);
    wzor.after(g);
    glebie.set(thumb, { tlo, przod, w: thumb.offsetWidth });
    g.offsetWidth;   // zeby pojawily sie plynnie
    g.classList.add('is-gotowa');
    document.dispatchEvent(new Event('glebia'));
  };
  const blisko = new IntersectionObserver(wpisy => wpisy.forEach(w => {
    if (!w.isIntersecting) return;
    // filmy z tasmy ida razem, bo te z prawej sa jeszcze poza ekranem
    const tasma = w.target.closest('#tasma');
    (tasma ? tasma.querySelectorAll('[data-glebia]') : [w.target]).forEach(t => { blisko.unobserve(t); naklada(t); });
  }), { rootMargin: '500px' });
  const start = () => document.querySelectorAll('[data-glebia]').forEach(t => blisko.observe(t));
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
  window.addEventListener('resize', () => glebie.forEach((g, thumb) => { g.w = thumb.offsetWidth; }));
}

// ─── TALIA TRZECH FILMOW ───
// Karta z wierzchu co kilka sekund idzie na spod. Mozna ja tez odrzucic palcem albo mysza.
(function () {
  const talia = document.getElementById('talia');
  const hero = document.getElementById('hero');
  if (!RUCH || !talia) return;

  // miejsca: przod, prawo, lewo. Odleglosci w szerokosciach karty, obrot w stopniach
  const komputer = [{ x: 0, y: 0, r: -2, s: 1 }, { x: .56, y: .04, r: 8, s: .86 }, { x: -.56, y: .06, r: -9, s: .86 }];
  const telefon = [{ x: 0, y: 0, r: -2, s: 1 }, { x: .43, y: .04, r: 7, s: .82 }, { x: -.43, y: .06, r: -8, s: .82 }];
  const karty = [...talia.children].map((el, i) => ({
    el, link: el.querySelector('.clip'), thumb: el.querySelector('.clip__thumb'), widoki: el.querySelector('.clip__views'), slowo: el.querySelector('.clip__word'),
    x: 0, y: .55, r: [0, -16, 16][i], s: .78, lx: 0, vx: 0, vy: 0, vr: 0, vs: 0, wolna: false, wylot: null
  }));
  let kolej = [0, 2, 1];                 // ktora karta stoi na ktorym miejscu
  let W = 1, kx = 0, ky = 0, nx = 0, ny = 0, rozsun = 0;
  let chwyt = null, poRzucie = false, nad = false, widac = true, zegar = 0;

  const mierz = () => { W = karty[0].el.offsetWidth; obudz(rusz); };
  function warstwy() {
    kolej.forEach((nr, m) => {
      const k = karty[nr];
      k.el.style.zIndex = k.wylot ? 4 : [3, 2, 1][m];
      k.el.classList.toggle('is-front', m === 0);
    });
  }

  // kier -1: karta z wierzchu wylatuje w lewo, na wierzch wchodzi prawa. +1 odwrotnie
  function nastepna(kier) {
    const [przod, prawo, lewo] = kolej;
    karty[przod].wylot = { x: kier * 1.08, y: -.05, r: kier * 13, s: .93 };
    kolej = kier < 0 ? [prawo, lewo, przod] : [lewo, przod, prawo];
    warstwy();
    obudz(rusz);
    nastaw();
    document.dispatchEvent(new Event('talia'));
  }
  function nastaw() {
    clearTimeout(zegar);
    zegar = setTimeout(() => {
      const wolno = widac && !nad && !chwyt && !document.hidden && !korzen.classList.contains('spokoj') && !korzen.classList.contains('player-open');
      if (wolno) nastepna(-1); else nastaw();
    }, 5200);
  }

  function rusz(dt) {
    const mieksza = 1 - Math.exp(-dt * 7);
    nx += (kx - nx) * mieksza; ny += (ky - ny) * mieksza;
    let zyje = Math.abs(kx - nx) + Math.abs(ky - ny) > .003;
    const miejsca = szerokie() ? komputer : telefon;

    kolej.forEach((nr, m) => {
      const k = karty[nr];
      if (!k.wolna) return;
      const trzymana = chwyt?.ruszony && chwyt.k === k;
      const cel = k.wylot || miejsca[m];
      const tx = trzymana ? chwyt.dx / W : cel.x, ty = trzymana ? chwyt.dy / W * .3 : cel.y;
      const tr = trzymana ? cel.r + chwyt.dx / W * 13 : cel.r, ts = trzymana ? 1.02 : cel.s;
      const sila = trzymana ? 480 : 92, opor = trzymana ? 42 : 14.5;
      // sprezyna liczona malymi krokami, zeby nie rozjechala sie przy wolnych klatkach
      const n = Math.ceil(dt / .008), h = dt / n;
      for (let i = 0; i < n; i++) {
        k.vx += ((tx - k.x) * sila - k.vx * opor) * h; k.x += k.vx * h;
        k.vy += ((ty - k.y) * sila - k.vy * opor) * h; k.y += k.vy * h;
        k.vr += ((tr - k.r) * sila - k.vr * opor) * h; k.r += k.vr * h;
        k.vs += ((ts - k.s) * sila - k.vs * opor) * h; k.s += k.vs * h;
      }
      // dopiero gdy karta minie sasiednia, chowa sie pod spod
      if (k.wylot && Math.abs(k.x) > .82) { k.wylot = null; warstwy(); }
      zyje ||= !!k.wylot || trzymana || Math.abs(tx - k.x) + Math.abs(ty - k.y) + Math.abs(ts - k.s) > .0008 || Math.abs(k.vx) + Math.abs(k.vy) > .002 || Math.abs(tr - k.r) > .02;

      // etykieta prawej karty przechodzi na jej widoczna strone
      const lx = m === 1 && !k.wylot ? W - (k.widoki.offsetWidth - k.slowo.offsetWidth) - 24 : 0;
      k.lx += (lx - k.lx) * (1 - Math.exp(-dt * 9));
      if (Math.abs(lx - k.lx) > .3) zyje = true; else k.lx = lx;
      k.widoki.style.translate = `${k.lx.toFixed(1)}px`;

      const blizej = [1, .55, .4][m];
      const x = k.x * (1 + rozsun * (szerokie() ? .3 : .06)) * W + nx * blizej * 12;
      const y = k.y * W + ny * blizej * 8 - rozsun * W * [.1, .22, .16][m];
      k.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${(k.r * (1 + rozsun * .5)).toFixed(3)}deg) rotateX(${(-ny * 5 * blizej).toFixed(2)}deg) rotateY(${(nx * 7 * blizej).toFixed(2)}deg) scale(${k.s.toFixed(4)})`;
      przesun(k.thumb, nx * blizej - k.x * .9, ny * blizej - rozsun * .9);
    });
    return zyje;
  }

  // kursor nad poczatkiem strony lekko obraca talie
  if (MYSZ) {
    hero.addEventListener('pointermove', e => {
      const p = talia.getBoundingClientRect();
      kx = tnij((e.clientX - p.left - p.width / 2) / (ekran.w * .5), -1, 1);
      ky = tnij((e.clientY - p.top - p.height / 2) / (ekran.h * .5), -1, 1);
      obudz(rusz);
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { kx = ky = 0; obudz(rusz); });
    talia.addEventListener('pointerenter', () => { nad = true; });
    talia.addEventListener('pointerleave', () => { nad = false; nastaw(); });
  }

  // odrzucanie karty
  talia.addEventListener('pointerdown', e => {
    const k = karty[kolej[0]];
    if (e.button || !k.el.contains(e.target)) return;
    chwyt = { k, id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, v: 0, t: e.timeStamp, ruszony: false };
  });
  window.addEventListener('pointermove', e => {
    if (!chwyt || e.pointerId !== chwyt.id) return;
    const dx = e.clientX - chwyt.x;
    if (!chwyt.ruszony) {
      if (Math.abs(dx) < 8) return;
      chwyt.ruszony = true;
      talia.classList.add('is-chwyt');
      try { chwyt.k.link.setPointerCapture(e.pointerId); } catch { /* wskaznik juz puszczony */ }
    }
    const dt = Math.max(1, e.timeStamp - chwyt.t);
    chwyt.v = chwyt.v * .5 + (dx - chwyt.dx) / dt * .5;
    chwyt.t = e.timeStamp; chwyt.dx = dx; chwyt.dy = e.clientY - chwyt.y;
    obudz(rusz);
  });
  const pusc = e => {
    if (!chwyt || e.pointerId !== chwyt.id) return;
    const { ruszony, dx, v } = chwyt;
    chwyt = null;
    talia.classList.remove('is-chwyt');
    if (!ruszony) return;
    poRzucie = e.type === 'pointerup';
    setTimeout(() => { poRzucie = false; }, 60);
    if (Math.abs(dx) > W * .3 || Math.abs(v) > .55) nastepna(dx < 0 ? -1 : 1);
    obudz(rusz);
  };
  window.addEventListener('pointerup', pusc);
  window.addEventListener('pointercancel', pusc);
  talia.addEventListener('dragstart', e => e.preventDefault());
  // po odrzuceniu karty nie otwieramy filmu
  talia.addEventListener('click', e => { if (poRzucie) { e.preventDefault(); e.stopPropagation(); } }, true);
  // klawiatura: karta z zaznaczeniem wychodzi na wierzch
  talia.addEventListener('focusin', e => {
    if (!e.target.matches(':focus-visible')) return;
    const m = kolej.findIndex(nr => karty[nr].link === e.target);
    if (m > 0) nastepna(m === 1 ? -1 : 1);
  });

  scena(hero, [0, 0], [1, 0], p => { rozsun = p; obudz(rusz); });
  new IntersectionObserver(([w]) => { widac = w.isIntersecting; }).observe(talia);
  document.addEventListener('glebia', () => obudz(rusz));
  window.addEventListener('resize', mierz);

  // wejscie: karty wpadaja jedna po drugiej, gdy glowna miniatura jest gotowa
  let ruszylo = false;
  const wejdz = () => {
    if (ruszylo) return;
    ruszylo = true;
    talia.classList.add('is-zywa');
    warstwy();
    mierz();
    hero.classList.add('is-start');
    hero.querySelector('[data-slowa]')?.classList.add('jest');
    [2, 1, 0].forEach((nr, i) => setTimeout(() => { karty[nr].wolna = true; karty[nr].el.classList.add('jest'); obudz(rusz); }, 260 + i * 150));
    setTimeout(() => korzen.classList.add('is-klienci'), 950);
    nastaw();
  };
  karty[0].thumb.querySelector('img').decode().then(wejdz, wejdz);
  setTimeout(wejdz, 1200);
})();

// ─── NAGLOWEK: ostatnie slowa zmieniaja sie razem z karta w talii ───
(function () {
  const h = document.querySelector('[data-zmiany]');
  if (!RUCH || !h) return;
  const miejsce = [...h.querySelectorAll('.w')].pop(), staly = miejsce.textContent;
  const slowa = [staly, ...h.dataset.zmiany.split('|').map(s => s.replaceAll(' ', '\u00a0'))];
  // czytnik ekranu i wyszukiwarka maja caly czas pierwsza wersje
  const czytany = document.createElement('span'), ramka = document.createElement('span');
  czytany.className = 'sr-only'; czytany.textContent = staly;
  ramka.className = 'zmiana'; ramka.setAttribute('aria-hidden', 'true');
  podmien(ramka, staly);
  miejsce.replaceChildren(czytany, ramka);
  miejsce.classList.add('zmienne');
  let nr = 0;
  document.addEventListener('talia', () => {
    nr = (nr + 1) % slowa.length;
    podmien(ramka, slowa[nr], { krok: 24, czas: 520, miekko: true });
  });
})();

// ─── KLIENCI: pasek jedzie sam, przewijanie go popycha, a mozna go tez zlapac ───
(function () {
  const pas = document.querySelector('.pas');
  if (!RUCH || !pas) return;
  const lista = pas.firstElementChild, kopia = lista.cloneNode(true);
  kopia.setAttribute('aria-hidden', 'true');
  pas.append(kopia);
  let dl = 1, x = 0, v = 0, widac = false, nad = false, chwyt = null, byl = window.scrollY;
  const stoi = () => korzen.classList.contains('spokoj');
  const jedz = dt => {
    if (chwyt?.ruszony) {
      v = v * .7 + (chwyt.dx / dt) * .3;
      x += chwyt.dx; chwyt.dx = 0;
    } else {
      const cel = stoi() || nad ? 0 : -34;
      v += (cel - v) * (1 - Math.exp(-dt * 2.4));
      x += v * dt;
    }
    x = (x % dl - dl) % dl;
    lista.style.transform = kopia.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    return widac && (!!chwyt || !stoi() || Math.abs(v) > 1);
  };
  const mierz = () => { dl = lista.offsetWidth || 1; };
  mierz();
  document.fonts?.ready.then(mierz);
  window.addEventListener('resize', mierz);
  new IntersectionObserver(([w]) => { widac = w.isIntersecting; if (widac) obudz(jedz); }).observe(pas);
  document.addEventListener('spokoj', () => obudz(jedz));
  window.addEventListener('scroll', () => {
    const d = window.scrollY - byl;
    byl = window.scrollY;
    if (widac && !stoi()) { v = tnij(v - d * 4.5, -900, 900); obudz(jedz); }
  }, { passive: true });

  if (MYSZ) {
    pas.addEventListener('pointerenter', e => { nad = e.pointerType === 'mouse'; });
    pas.addEventListener('pointerleave', () => { nad = false; obudz(jedz); });
  }
  pas.addEventListener('pointerdown', e => { if (!e.button) chwyt = { id: e.pointerId, x: e.clientX, dx: 0, ruszony: false }; });
  window.addEventListener('pointermove', e => {
    if (!chwyt || e.pointerId !== chwyt.id) return;
    if (!chwyt.ruszony) {
      if (Math.abs(e.clientX - chwyt.x) < 6) return;
      chwyt.ruszony = true; chwyt.x = e.clientX;
      pas.classList.add('is-chwyt');
      try { pas.setPointerCapture(e.pointerId); } catch { /* wskaznik juz puszczony */ }
    }
    chwyt.dx += e.clientX - chwyt.x; chwyt.x = e.clientX;
    obudz(jedz);
  });
  const pusc = e => {
    if (!chwyt || e.pointerId !== chwyt.id) return;
    chwyt = null;
    v = tnij(v, -1400, 1400);
    pas.classList.remove('is-chwyt');
    obudz(jedz);
  };
  window.addEventListener('pointerup', pusc);
  window.addEventListener('pointercancel', pusc);
  pas.addEventListener('dragstart', e => e.preventDefault());
})();

// ─── PRZYCISK, KTORY ZATRZYMUJE CALY RUCH WLASNY ───
(function () {
  const przycisk = document.getElementById('ruchBtn');
  if (!RUCH || !przycisk) return;
  const ustaw = stoi => {
    korzen.classList.toggle('spokoj', stoi);
    przycisk.classList.toggle('is-paused', stoi);
    przycisk.setAttribute('aria-label', stoi ? przycisk.dataset.graj : przycisk.dataset.pauza);
    document.dispatchEvent(new Event('spokoj'));
  };
  przycisk.addEventListener('click', () => ustaw(!korzen.classList.contains('spokoj')));
  przycisk.hidden = false;
  ustaw(false);
})();

if (RUCH) {
  // ─── POCZATEK STRONY: tekst rozplywa sie, zanim wjedzie pod menu ───
  const wstep = document.querySelector('.hero__text');
  if (wstep) {
    // 56 px od gory ekranu nie ma juz nic, od 156 px w dol widac wszystko.
    // Na telefonie tekst zaczyna sie wyzej, wiec granica jest tam, gdzie stoi na starcie
    const s = scena(wstep, [0, .3], [1, 0], p => {
      const gora = s.a + ekran.h * .3, przewiniete = s.a + p * (s.b - s.a);
      const od = przewiniete + 56 - gora, doo = przewiniete + Math.min(156, gora) - gora;
      const maska = doo > .5 ? `linear-gradient(transparent ${od.toFixed(1)}px, #000 ${doo.toFixed(1)}px)` : '';
      wstep.style.webkitMaskImage = maska;
      wstep.style.maskImage = maska;
    });
  }

  // ─── CIEMNE CZESCI: z zaokraglonej karty na cala szerokosc ───
  document.querySelectorAll('.panel__tlo').forEach(tlo => {
    const sekcja = tlo.parentElement, ostatnia = sekcja.id === 'kontakt';
    let wejscie = 0, wyjscie = 0;
    const rysuj = () => {
      const k = Math.max(1 - gladko(wejscie), gladko(wyjscie));
      const bok = (k * Math.min(ekran.w * .045, 76)).toFixed(1), r = (k * 56).toFixed(1);
      tlo.style.clipPath = k < .003 ? 'none' : `inset(0 ${bok}px round ${r}px ${r}px ${ostatnia ? '0 0' : `${r}px ${r}px`})`;
    };
    scena(sekcja, [0, 1], [0, .2], p => { wejscie = p; rysuj(); });
    if (!ostatnia) scena(sekcja, [1, .8], [1, .1], p => { wyjscie = p; rysuj(); });
  });

  // ─── AKAPIT ZAPALA SIE SLOWO PO SLOWIE ───
  document.querySelectorAll('.swiatlo').forEach(akapit => {
    const slowa = potnij(akapit);
    scena(akapit, [0, .84], [1, .52], p => slowa.forEach((s, i) => s.classList.toggle('jest', p * (slowa.length + 2) > i + .5)));
  });

  // ─── DROGA UCZNIA: ekrany rozkladaja sie ze stosu, linia prowadzi od kroku do kroku ───
  const droga = document.querySelector('.path');
  if (droga) {
    const kroki = [...droga.children].map(li => ({ li, ekranik: li.querySelector('.path__screen'), tekst: li.querySelector('.path__text') }));
    const linia = (k, f) => {
      k.li.classList.toggle('jest', f > 0);
      k.tekst.style.setProperty('--krok', tnij(f).toFixed(3));
    };
    scena(droga, [0, .92], [0, .22], p => {
      if (!szerokie()) return;
      const e = gladko(tnij(p / .62)), krok = kroki[1].li.offsetLeft - kroki[0].li.offsetLeft;
      kroki.forEach((k, i) => {
        const od = i - 2, stos = 1 - e;
        k.ekranik.style.transform = e === 1 ? '' : `translate3d(${(-od * krok * stos * .97).toFixed(1)}px, ${(stos * (90 + Math.abs(od) * 14)).toFixed(1)}px, 0) rotate(${(od * 6 * stos).toFixed(2)}deg) scale(${(1 - stos * .14).toFixed(4)})`;
        k.li.style.zIndex = 3 - Math.abs(od);
        linia(k, (p - .5) / .5 * 5 - i + .01);
      });
    });
    // telefon: kazdy krok wchodzi osobno
    kroki.forEach((k, i) => scena(k.li, [0, .95], [.5, .5], p => {
      if (szerokie()) return;
      const e = gladko(tnij(p * 1.5));
      k.li.style.zIndex = '';
      k.ekranik.style.transform = e === 1 ? '' : `translate3d(${(-30 * (1 - e)).toFixed(1)}px, ${(50 * (1 - e)).toFixed(1)}px, 0) rotate(${(-8 * (1 - e)).toFixed(2)}deg) scale(${(.86 + .14 * e).toFixed(4)})`;
      linia(k, (p - .55) / .45);
    }));
  }

  // ─── ZRZUTY STRONY: karty podnosza sie z przechylenia ───
  document.querySelectorAll('.case figure').forEach(f => {
    scena(f, [0, 1.02], [0, .5], p => {
      const o = 1 - gladko(p), kat = szerokie() ? 24 : 14;
      f.style.transform = o ? `perspective(1300px) translate3d(0, ${(o * 110).toFixed(1)}px, 0) rotateX(${(o * kat).toFixed(2)}deg) scale(${(1 - o * .13).toFixed(4)})` : '';
    });
  });

  // strona Gawron Labs przewija sie w swojej ramce: gdy ramka jest na srodku, widac poczatek strony
  document.querySelectorAll('.okno').forEach(okno => {
    const obraz = okno.querySelector('img');
    scena(okno, [0, .26], [1, .26], p => { obraz.style.transform = `translate3d(0, ${(-gladko(p) * (obraz.offsetHeight - okno.clientHeight)).toFixed(1)}px, 0)`; });
  });

  // ─── TASMA FILMOW ───
  const tasma = document.getElementById('tasma');
  if (tasma) {
    const pozycje = [...tasma.children];
    pozycje.forEach((li, i) => li.style.setProperty('--i', i));
    new IntersectionObserver(([w], o) => { if (w.isIntersecting) { tasma.classList.add('jest'); o.disconnect(); } }, { rootMargin: '0px 0px -18% 0px' }).observe(tasma);

    const karty = pozycje.map(li => li.querySelector('.clip__thumb')).filter(Boolean).map(thumb => ({ thumb, x: 0, nx: 0, ny: 0, kx: 0, ky: 0 }));
    let px = 0;
    const rysuj = dt => {
      let zyje = false;
      karty.forEach(k => {
        const t = 1 - Math.exp(-(dt || .016) * 8);
        k.nx += (k.kx - k.nx) * t; k.ny += (k.ky - k.ny) * t;
        zyje ||= Math.abs(k.kx - k.nx) + Math.abs(k.ky - k.ny) > .004;
        // im dalej od srodka ekranu, tym bardziej postac odsuwa sie od tla
        const srodek = (k.x + k.thumb.offsetWidth / 2 - px) / ekran.w - .5;
        przesun(k.thumb, tnij(k.nx - srodek * 1.5, -1, 1), k.ny);
      });
      return zyje;
    };
    const mierz = () => karty.forEach(k => { k.x = k.thumb.closest('li').offsetLeft; });
    mierz();
    window.addEventListener('resize', mierz);
    document.addEventListener('glebia', () => obudz(rysuj));

    // rusza dopiero, gdy widac ja cala, wiec kazdy film (takze pierwszy i ostatni) da sie obejrzec.
    // po drodze osuwa sie w odstep pod soba: dluzej ja widac, wiec w bok jedzie spokojniej
    const OSUW = .15;   // jako czesc jej wysokosci
    const zapas = () => Math.max(0, tasma.offsetWidth - ekran.w);
    const przejazd = scena(tasma, [1, 1], [.2 + OSUW, .08], p => {
      if (!szerokie()) { tasma.style.transform = ''; return; }
      px = p * zapas();
      tasma.style.transform = `translate3d(${(-px).toFixed(1)}px, ${(p * OSUW * tasma.offsetHeight).toFixed(1)}px, 0)`;
      obudz(rysuj);
    });
    // klawiatura: film z zaznaczeniem przyjezdza na srodek ekranu
    tasma.addEventListener('focusin', e => {
      if (!szerokie() || !zapas() || !e.target.matches(':focus-visible')) return;
      const li = e.target.closest('li'), cel = tnij((li.offsetLeft + li.offsetWidth / 2 - ekran.w / 2) / zapas());
      window.scrollTo({ top: przejazd.a + cel * (przejazd.b - przejazd.a) });
    });
    tasma.addEventListener('scroll', () => { if (!szerokie()) { px = tasma.scrollLeft; obudz(rysuj); } }, { passive: true });

    // pod kursorem karta odchyla sie w jego strone
    if (MYSZ) karty.forEach(k => {
      const link = k.thumb.closest('.clip');
      link.addEventListener('pointermove', e => {
        const r = link.getBoundingClientRect();
        k.kx = tnij((e.clientX - r.left) / r.width * 2 - 1, -1, 1);
        k.ky = tnij((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
        k.thumb.style.transform = `perspective(900px) rotateX(${(-k.ky * 7).toFixed(2)}deg) rotateY(${(k.kx * 9).toFixed(2)}deg) scale(1.03)`;
        obudz(rysuj);
      }, { passive: true });
      link.addEventListener('pointerleave', () => { k.kx = k.ky = 0; k.thumb.style.transform = ''; obudz(rysuj); });
    });
  }

  // ─── OS CZASU: glowica jedzie razem z przewijaniem ───
  const os = document.getElementById('os');
  if (os) {
    scena(os, [0, .74], [.62, .4], p => { if (szerokie()) os.style.setProperty('--p', p.toFixed(4)); });
    os.querySelectorAll('.track__line').forEach(sciezka => scena(sciezka, [0, .8], [1, .62], p => {
      if (szerokie()) sciezka.style.removeProperty('--p'); else sciezka.style.setProperty('--p', p.toFixed(4));
    }));
  }

  // ─── ZDJECIE W SEKCJI O MNIE: postac lekko unosi sie w ramce ───
  const portret = document.querySelector('.omnie__foto');
  if (portret) scena(portret, [0, 1], [1, 0], p => portret.style.setProperty('--p', p.toFixed(4)));

  // ─── WIELKI PODPIS W STOPCE: glowica jedzie po literach do konca strony ───
  const podpis = document.getElementById('podpis');
  if (podpis) scena(podpis, [0, .96], [1, .98], p => {
    podpis.style.setProperty('--p', gladko(p).toFixed(4));
    podpis.style.setProperty('--g', (tnij(p * 12) * tnij((1 - p) * 12)).toFixed(3));
  });

  // ─── DUZE PRZYCISKI lekko ida za kursorem ───
  if (MYSZ) document.querySelectorAll('.btn--lg, .films__invite .btn').forEach(b => {
    let tx = 0, ty = 0, x = 0, y = 0, vx = 0, vy = 0;
    const idz = dt => {
      const n = Math.ceil(dt / .008), h = dt / n;
      for (let i = 0; i < n; i++) {
        vx += ((tx - x) * 170 - vx * 15) * h; x += vx * h;
        vy += ((ty - y) * 170 - vy * 15) * h; y += vy * h;
      }
      const zyje = Math.abs(tx - x) + Math.abs(ty - y) > .05 || Math.abs(vx) + Math.abs(vy) > .5;
      if (!zyje) { x = tx; y = ty; vx = vy = 0; }
      b.style.translate = x || y ? `${x.toFixed(2)}px ${y.toFixed(2)}px` : '';
      return zyje;
    };
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      tx = tnij((e.clientX - r.left - r.width / 2 + x) / r.width * 2, -1, 1) * 7;
      ty = tnij((e.clientY - r.top - r.height / 2 + y) / r.height * 2, -1, 1) * 5;
      obudz(idz);
    }, { passive: true });
    b.addEventListener('pointerleave', () => { tx = ty = 0; obudz(idz); });
  });

  // ─── KOLKO PRZY KURSORZE ───
  if (MYSZ) {
    const kolko = document.createElement('span');
    kolko.className = 'kursor';
    kolko.setAttribute('aria-hidden', 'true');
    document.body.append(kolko);
    let x = 0, y = 0, tx = 0, ty = 0, nad = null;
    const idz = dt => {
      const t = 1 - Math.exp(-dt * 20);
      x += (tx - x) * t; y += (ty - y) * t;
      kolko.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      return Math.abs(tx - x) + Math.abs(ty - y) > .2;
    };
    const pokaz = film => {
      if (film === nad) return;
      if (film && !nad) { x = tx; y = ty; }
      nad = film;
      if (film) kolko.textContent = film.dataset.embed ? (EN ? 'Play' : 'Odtwórz') : (EN ? 'Open TikTok' : 'Otwórz TikToka');
      kolko.classList.toggle('is-on', !!film);
      korzen.classList.toggle('ma-kursor', !!film);
    };
    document.addEventListener('pointermove', e => {
      tx = e.clientX; ty = e.clientY;
      // przy przeciaganiu karty kolko schodzi z drogi
      pokaz(e.pointerType !== 'mouse' || document.querySelector('.is-chwyt') ? null : e.target.closest?.('a.clip') || null);
      if (nad) obudz(idz);
    }, { passive: true });
    document.addEventListener('pointerdown', () => kolko.classList.add('is-klik'));
    window.addEventListener('pointerup', () => kolko.classList.remove('is-klik'));
    document.addEventListener('pointerleave', () => pokaz(null));
    window.addEventListener('scroll', () => pokaz(null), { passive: true });
  }

  zmierz();
  document.fonts?.ready.then(zmierz);
}

// Na samym koncu: gdyby cos wyzej sie wywrocilo, naglowek strony wylaczy ruch i pokaze cala tresc.
window.ruchGotowy = true;
