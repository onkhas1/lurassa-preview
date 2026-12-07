// Общее для всех страниц: навигация и статус по барнаульскому времени.
(function () {
  "use strict";

  // ---------- full-screen menu ----------
  var btn = document.querySelector(".menubtn"), ov = document.getElementById("ov");
  if (btn && ov) {
    var pic = ov.querySelector(".ov__pic img");
    var set = function (open) {
      if (open) { ov.hidden = false; requestAnimationFrame(function () { ov.classList.add("is-in"); }); }
      else { ov.classList.remove("is-in"); ov.hidden = true; }
      btn.setAttribute("aria-expanded", String(open));
      btn.querySelector(".menubtn__t").textContent = open ? "Закрыть" : "Меню";
      document.body.classList.toggle("ov-open", open);
      if (open) { var a = ov.querySelector("a"); if (a) a.focus({ preventScroll: true }); }
    };
    btn.addEventListener("click", function () { set(ov.hidden); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !ov.hidden) { set(false); btn.focus(); } });
    ov.querySelectorAll(".ov__list a").forEach(function (a) {
      a.addEventListener("mouseenter", function () {
        if (!pic) return;
        var src = a.getAttribute("data-img");
        if (pic.getAttribute("src") === src) return;
        pic.style.opacity = 0;
        setTimeout(function () { pic.src = src; pic.style.opacity = 1; }, 180);
      });
      a.addEventListener("click", function () { set(false); });
    });
  }

  // ---------- Barnaul clock ----------
  const events = JSON.parse(document.getElementById("upcoming-events")?.textContent || "[]");
  function barnaulNow() {
    var parts = {};
    try {
      new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Barnaul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
        .formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    } catch (e) {
      var d = new Date(Date.now() + 7 * 3600 * 1000);
      parts = { year: d.getUTCFullYear(), month: ("0" + (d.getUTCMonth() + 1)).slice(-2), day: ("0" + d.getUTCDate()).slice(-2), hour: ("0" + d.getUTCHours()).slice(-2), minute: ("0" + d.getUTCMinutes()).slice(-2) };
    }
    return { date: parts.year + "-" + parts.month + "-" + parts.day, h: +parts.hour, m: +parts.minute, hm: parts.hour + ":" + parts.minute };
  }
  function tomorrow(date) { var d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); }
  function status() {
    var n = barnaulNow(), open, txt;
    if (n.h >= 11) { open = true; txt = "Ресторан открыт до 24:00"; }
    else if (n.h >= 8) { open = true; txt = "Кондитерская открыта, ресторан с 11:00"; }
    else { open = false; txt = "Сейчас закрыто, кондитерская откроется в 08:00"; }
    const today = events.find(event => event.date === n.date);
    const event = today || events.find(event => event.date === tomorrow(n.date));
    let eventText = "";
    if (event) {
      const when = today ? "Сегодня" : "Завтра";
      const time = event.arrival ? "сбор гостей в " + event.time : "в " + event.time;
      const title = event.arrival && event.description ? event.title + " " + event.description : event.title;
      eventText = " · " + when + " " + time + ": " + title;
    }
    return { open, text: "В Барнауле " + n.hm + " · " + txt + eventText };
  }
  function paintLive() {
    const live = status();
    document.querySelectorAll("[data-live]").forEach(el => {
      const dot = document.createElement("span");
      dot.className = live.open ? "dot" : "dot is-off";
      el.replaceChildren(dot, live.text);
    });
  }
  if (document.querySelector("[data-live]")) { paintLive(); setInterval(paintLive, 30000); }

  const hero = document.querySelector(".h3[data-mood]");
  if (!hero) return;
  const bookingLink = hero.querySelector("[data-mood-cta] [data-booking]").getAttribute("href");

  const moods = {
    morning: {
      title: "Завтрак в ресторане",
      description: "Блины, каши и омлеты — выбирайте завтрак в меню ресторана.",
      links: [["menu.html#zavtraki", "Меню завтраков"], [bookingLink, "Забронировать стол"]]
    },
    day: {
      title: "Обед из русской печи",
      description: "Борщ из томлёного гуся, пельмени из оленины и пироги из печи. Ресторан открывается в 11:00.",
      links: [[bookingLink, "Забронировать стол"], ["menu.html", "Меню"]]
    },
    evening: {
      title: "Ужин у камина",
      description: "Стейки из алтайской говядины, блюда из русской печи и музыка по афише. Двери открыты до полуночи.",
      links: [[bookingLink, "Забронировать стол"], ["afisha.html", "Афиша вечера"]]
    }
  };
  const buttons = hero.querySelectorAll(".moods button");
  const sets = hero.querySelectorAll(".h3__set");
  const links = hero.querySelectorAll("[data-mood-cta] a");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let timer;

  function applyMood(name) {
    const mood = moods[name];
    clearInterval(timer);
    hero.dataset.mood = name;
    hero.querySelector("[data-mood-text]").textContent = mood.title;
    hero.querySelector("[data-mood-sub]").textContent = mood.description;
    links.forEach((link, index) => {
      const [url, text] = mood.links[index];
      link.href = url;
      link.toggleAttribute("data-booking", url === bookingLink);
      link.textContent = text;
    });
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.m === name)));
    sets.forEach(set => set.classList.toggle("is-active", set.dataset.for === name));

    const photos = hero.querySelector(".h3__set.is-active").querySelectorAll("img");
    photos.forEach((photo, index) => photo.classList.toggle("is-on", index === 0));
    if (motion.matches) return;
    let index = 0;
    timer = setInterval(() => {
      if (document.hidden || motion.matches) return;
      const previous = photos[index];
      index = (index + 1) % photos.length;
      photos[index].classList.add("is-on");
      previous.classList.remove("is-on");
    }, 6500);
  }

  buttons.forEach(button => button.addEventListener("click", () => applyMood(button.dataset.m)));
  const hour = barnaulNow().h;
  applyMood(hour >= 6 && hour < 11 ? "morning" : hour >= 11 && hour < 17 ? "day" : "evening");
})();

// Кнопки брони открывают встроенную форму. Ссылка работает и без JavaScript.
(() => {
  const dialog = document.querySelector(".booking-dialog");
  if (!dialog?.showModal) return;

  const frame = dialog.querySelector("iframe");
  const url = new URL(dialog.querySelector(".booking-dialog__fallback").href);
  if (location.hostname) url.searchParams.set("source", location.hostname);

  document.addEventListener("click", event => {
    const link = event.target.closest("a[data-booking]");
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    frame.src = url.href;
    dialog.showModal();
  });

  dialog.addEventListener("close", () => frame.removeAttribute("src"));
  window.addEventListener("message", event => {
    if (dialog.open && event.origin === url.origin &&
        event.source === frame.contentWindow && event.data === "closemodal") {
      dialog.close();
    }
  });
})();

// Галереи залов: фото открываются на весь экран, у коллажа есть параллакс.
(function () {
  "use strict";
  var col = document.querySelector(".collage, .halls");
  if (!col) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cols = [].slice.call(col.querySelectorAll(".collage__col"));
  if (cols.length && !reduce && window.matchMedia("(min-width: 900px)").matches) {
    var tick = false;
    var paint = function () {
      tick = false;
      var r = col.getBoundingClientRect(), vh = window.innerHeight;
      var p = (vh - r.top) / (vh + r.height) - .5;
      cols.forEach(function (c) { c.style.transform = "translateY(" + (p * (+c.getAttribute("data-speed")) * r.height * .5) + "px)"; });
    };
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(paint); } }, { passive: true });
    paint();
  }
  var items = [].slice.call(col.querySelectorAll(".collage__item")).sort(function (a, b) { return a.getAttribute("data-i") - b.getAttribute("data-i"); });
  var lb = document.querySelector(".lb");
  if (!lb) return;
  var img = lb.querySelector(".lb__img"), cnt = lb.querySelector(".lb__count"), at = 0, opener = null;
  var show = function (i) { at = (i + items.length) % items.length; var im = items[at].querySelector("img"); img.src = im.src; img.alt = im.alt; cnt.textContent = (at + 1) + " / " + items.length; };
  var allItems = items;
  var close = function () { lb.hidden = true; document.body.style.overflow = ""; if (opener) opener.focus(); };
  allItems.forEach(function (it) { it.addEventListener("click", function () { var group = it.closest(".hall-photos"); items = group ? Array.from(group.querySelectorAll("button")) : allItems; opener = it; show(items.indexOf(it)); lb.hidden = false; document.body.style.overflow = "hidden"; lb.querySelector(".lb__x").focus(); }); });
  lb.querySelector(".lb__x").addEventListener("click", close);
  lb.querySelector(".lb__prev").addEventListener("click", function () { show(at - 1); });
  lb.querySelector(".lb__next").addEventListener("click", function () { show(at + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
  document.addEventListener("keydown", function (e) { if (lb.hidden) return; if (e.key === "Escape") close(); if (e.key === "ArrowRight") show(at + 1); if (e.key === "ArrowLeft") show(at - 1); });
  var tx = 0;
  lb.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) { var d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 40) show(at + (d < 0 ? 1 : -1)); });
})();

// Находки: золотая линия растёт, а находки загораются по мере чтения.
(function () {
  "use strict";
  var tl = document.querySelector(".tl");
  if (!tl) return;
  const collection = tl.closest("details");
  function openLinkedCollection() {
    if (location.hash === "#nahodki") collection.open = true;
  }
  openLinkedCollection();
  window.addEventListener("hashchange", openLinkedCollection);
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fill = tl.querySelector(".tl__fill"), items = [].slice.call(tl.querySelectorAll(".tl__i"));
  if (reduce) { items.forEach(function (i) { i.classList.add("on"); }); fill.style.height = "100%"; return; }
  var t = false;
  var paint = function () {
    t = false;
    var r = tl.getBoundingClientRect(), mark = window.innerHeight * 0.62;
    var h = Math.max(0, Math.min(r.height, mark - r.top));
    fill.style.height = h + "px";
    items.forEach(function (i) { i.classList.toggle("on", i.getBoundingClientRect().top + 14 < mark); });
  };
  window.addEventListener("scroll", function () { if (!t) { t = true; requestAnimationFrame(paint); } }, { passive: true });
  collection.addEventListener("toggle", paint);
  window.addEventListener("resize", paint);
  paint();
})();

(function () {
  const album = document.querySelector(".archive-album");
  if (!album) return;
  const controls = album.querySelector(".album-controls");
  const buttons = controls.querySelectorAll("button");
  function show(selected) {
    for (const button of buttons) {
      const active = button === selected;
      document.getElementById(button.getAttribute("aria-controls")).hidden = !active;
      button.setAttribute("aria-pressed", String(active));
    }
  }
  for (const button of buttons) button.addEventListener("click", () => show(button));
  show(buttons[0]);
  controls.hidden = false;
})();

(function () {
  document.querySelectorAll('.checkout input[name="personal_consent"]').forEach(function (field) {
    function validate() {
      field.setCustomValidity(field.checked ? '' : 'Чтобы отправить заявку, отметьте согласие на обработку персональных данных.');
    }
    field.addEventListener('invalid', validate);
    field.addEventListener('change', validate);
  });

  var key = 'lurassa.cookie-notice.v1';
  try {
    if (localStorage.getItem(key) === 'accepted') return;
  } catch (error) { /* Storage can be unavailable in private browsing. */ }

  var notice = document.createElement('aside');
  notice.className = 'cookie-notice';
  notice.setAttribute('aria-label', 'Использование cookies');
  notice.innerHTML = '<p>Мы используем cookies, чтобы сделать пользование сайтом удобнее. <a href="privacy.html">Подробнее</a>.</p><button class="btn btn--sm" type="button">Принять</button>';
  document.body.appendChild(notice);
  notice.querySelector('button').addEventListener('click', function () {
    try { localStorage.setItem(key, 'accepted'); } catch (error) { /* Dismiss for this visit. */ }
    notice.remove();
    document.dispatchEvent(new Event('lurassa:cookies-accepted'));
  });
})();

(function () {
  const view = document.querySelector('[data-widget-url]');
  if (!view) return;
  let url;
  try { url = new URL(view.dataset.widgetUrl); } catch { return; }
  if (url.origin !== 'https://platform.2gis.ru' || url.pathname !== '/api/map-constructor/widget') return;

  let accepted = false;
  try { accepted = localStorage.getItem('lurassa.cookie-notice.v1') === 'accepted'; } catch { /* Use the in-page choice. */ }
  document.addEventListener('lurassa:cookies-accepted', () => {
    accepted = true;
    loadWhenReady();
  }, { once: true });
  loadWhenReady();

  function loadWhenReady() {
    if (!accepted || view.querySelector('iframe')) return;
    const frame = document.createElement('iframe');
    const toggle = view.querySelector('button');
    frame.title = 'Ресторан ЛЮРАССА на карте 2ГИС';
    frame.tabIndex = -1;
    frame.src = url.href;
    frame.addEventListener('load', () => {
      view.classList.add('is-loaded');
      toggle.hidden = false;
    }, { once: true });
    toggle.addEventListener('click', () => {
      const active = view.classList.toggle('is-interactive');
      frame.tabIndex = active ? 0 : -1;
      toggle.setAttribute('aria-pressed', String(active));
      toggle.textContent = active ? 'Вернуть прокрутку страницы' : 'Нажмите, чтобы взаимодействовать с картой';
      if (active) frame.focus();
    });
    view.appendChild(frame);
  }
})();

(function () {
  const book = document.querySelector('.guest-book');
  if (!book) return;
  const panels = [...book.querySelectorAll('[data-guest-panel]')];
  const controls = book.querySelector('.guest-book__controls');
  if (!panels.length || !controls) return;
  let current = 0;
  function choose(index) {
    current = (index + panels.length) % panels.length;
    panels.forEach((panel, i) => { panel.hidden = i !== current; });
    book.querySelector('[data-guest-count]').textContent = `${current + 1} / ${panels.length}`;
  }
  book.querySelector('[data-guest-prev]').addEventListener('click', () => choose(current - 1));
  book.querySelector('[data-guest-next]').addEventListener('click', () => choose(current + 1));
  panels.forEach(panel => {
    const toggle = panel.querySelector('.guest-book__expand');
    const text = panel.querySelector('.guest-book__text');
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      const expanded = panel.classList.toggle('is-expanded');
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.innerHTML = expanded ? 'Свернуть <span aria-hidden="true">−</span>' : 'Читать полностью <span aria-hidden="true">+</span>';
      if (expanded) {
        text.tabIndex = 0;
        text.setAttribute('role', 'region');
        text.setAttribute('aria-labelledby', panel.getAttribute('aria-labelledby'));
      } else {
        text.scrollTop = 0;
        text.removeAttribute('tabindex');
        text.removeAttribute('role');
        text.removeAttribute('aria-labelledby');
      }
    });
  });
  choose(0);
  book.classList.add('is-ready');
  controls.hidden = false;
})();
