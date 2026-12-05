/* Erdo UI 0.2 — ortak davranışlar. Kaynak: SportTrack® 4.6 + FoodTrack® 1.0.2 (KAYNAKLAR.md)
   Hepsi bir .erdo-app köküne bağlı çalışır; sayfada birden fazla uygulama olabilir.

   Erdo.app(root, {onShow})        sekmeler, kayan kapsül, parmağı takip eden sayfa geçişi,
                                    menüde zincirleme kaydırma, kaydırınca saklanan menü
   Erdo.seg(el, onChange)           kapsül seçici (Kronometre / Rota gibi)
   Erdo.cards(grid, {tap, hold})    dokun = eylem, basılı tut = ayrıntı (FoodTrack kartları)
   Erdo.fitNames(el)                kart adlarını en büyük boyda yaz, sığmazsa küçült
   Erdo.rank(items, log, opt)       saate ve alışkanlığa göre sıralama (FoodTrack 6 kart)
   Erdo.week(ol, dayFn)             pazartesiden başlayan hafta şeridi (SportTrack Özet)
   Erdo.listDelete(ul, onDelete)    iki adımda silme: × → Sil
   Erdo.sheet(root, el)             alttan açılan panel
   Erdo.toast(root, msg, {undo, action, label, ms})
   Erdo.rail(root)                  soldaki ilerleme çubuğu  (.set(0..1))
   Erdo.timePicker(el)              saat / dakika / saniye tekerleği
   Erdo.splash(root, ms)            açılış ekranı
   Erdo.pwa(root, {sw})             çevrimdışı çalışma + "Yeni sürüm hazır → Yenile"
   Erdo.store, Erdo.date, Erdo.esc  yardımcılar
   Adımlayıcı (.e-step) ve tik (.e-tick) kendiliğinden bağlanır. */
(() => {
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const smooth = p => p * p * (3 - 2 * p);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- kayan kapsül + içinde yazıların koyu kopyası ----------
  function buildLabels(ind) {
    const box = ind.parentElement, key = box.offsetWidth + "x" + box.offsetHeight + box.textContent;
    if (!box.offsetWidth || ind.dataset.built === key) return;
    ind.dataset.built = key;
    let labs = ind.querySelector(".labs"); if (!labs) { labs = document.createElement("span"); labs.className = "labs"; ind.appendChild(labs); }
    labs.innerHTML = "";
    box.querySelectorAll("button:not(.nub)").forEach(b => {
      const l = document.createElement("span"); l.className = "lab"; l.textContent = b.textContent;
      Object.assign(l.style, { left: b.offsetLeft + "px", top: (b.offsetTop - ind.offsetTop) + "px", width: b.offsetWidth + "px", height: b.offsetHeight + "px" });
      labs.appendChild(l);
    });
  }
  function placeInd(ind, a, b, p = 0, dragging) {
    if (!ind || !a) return; b = b || a;
    buildLabels(ind);
    ind.classList.toggle("drag", !!dragging);
    const left = a.offsetLeft + (b.offsetLeft - a.offsetLeft) * p;
    ind.style.setProperty("--l", left + "px"); ind.style.left = left + "px";
    ind.style.width = (a.offsetWidth + (b.offsetWidth - a.offsetWidth) * p) + "px";
  }

  // ---------- uygulama kabuğu ----------
  function app(root, o = {}) {
    const tabs = root.querySelector(".e-tabs"), ind = tabs.querySelector(".e-ind");
    const btns = [...tabs.querySelectorAll("button[data-tab]")], PAGES = btns.map(b => b.dataset.tab);
    const view = p => root.querySelector(`.e-view[data-page="${p}"]`), btn = p => tabs.querySelector(`button[data-tab="${p}"]`);
    const W = () => root.clientWidth, head = root.querySelector(".e-top");
    let cur = PAGES[0], g = null, swallow = 0;
    const syncHead = () => head && root.style.setProperty("--headH", head.offsetHeight + "px");
    const sync = () => { if (!(g && g.d)) { ind.dataset.built = ""; placeInd(ind, btn(cur)); } };

    function show(p) {
      cur = p;
      PAGES.forEach(x => { view(x).hidden = x !== p; });
      btns.forEach(b => b.dataset.tab === p ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
      view(p).scrollTop = 0; tabs.classList.remove("away"); placeInd(ind, btn(cur));
      o.onShow && o.onShow(p);
    }
    function go(p) { // dokunarak geçiş: çıkan bulanıklaşıp kayar, gelen netleşir
      if (p === cur) return;
      const dir = PAGES.indexOf(p) > PAGES.indexOf(cur) ? 1 : -1, old = view(cur);
      show(p); if (REDUCED) return;
      old.hidden = false; Object.assign(old.style, { zIndex: 4, pointerEvents: "none" });
      old.style.setProperty("--dx", -dir * W() + "px"); old.classList.add("e-out");
      setTimeout(() => { old.classList.remove("e-out"); old.style.zIndex = old.style.pointerEvents = ""; if (cur !== old.dataset.page) old.hidden = true; }, 420);
      const el = view(p); el.style.setProperty("--dx", dir * W() + "px");
      el.classList.remove("e-in"); void el.offsetWidth; el.classList.add("e-in"); setTimeout(() => el.classList.remove("e-in"), 450);
    }
    tabs.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.classList.contains("nub")) return tabs.classList.remove("away");
      go(b.dataset.tab);
    });

    // parmağı takip eden geçiş: sayfada ya da menüde yana kaydır
    const clear = el => el && ["transform", "filter", "opacity", "transition", "zIndex", "pointerEvents"].forEach(k => el.style[k] = "");
    function start(dx, zone) {
      const from = PAGES.indexOf(cur), to = from + (zone === "tabs" ? (dx > 0 ? 1 : -1) : (dx < 0 ? 1 : -1));
      const d = { zone, from, to, dir: to > from ? 1 : -1, cur: view(cur), tgt: null, W: W(), span: W() };
      if (to >= 0 && to < PAGES.length) {
        d.tgt = view(PAGES[to]); d.tgt.scrollTop = 0; d.tgt.hidden = false;
        Object.assign(d.tgt.style, { zIndex: 5, pointerEvents: "none" });
        o.onShow && o.onShow(PAGES[to], true);
        if (zone === "tabs") { const A = btn(PAGES[from]), B = btn(PAGES[to]); d.span = Math.max(40, Math.abs(B.offsetLeft + B.offsetWidth / 2 - A.offsetLeft - A.offsetWidth / 2)); }
      }
      [d.cur, d.tgt].forEach(el => el && (el.style.transition = "none"));
      return d;
    }
    const raw = (d, dx) => dx * (d.zone === "page" ? -d.dir : d.dir) / d.span;
    function paint(d, p, dragging = true) {
      placeInd(ind, btn(PAGES[d.from]), btn(PAGES[d.to]), p, dragging);
      const x = -d.dir * p * d.W, s = smooth(p);
      Object.assign(d.cur.style, { transform: `translateX(${x}px)`, filter: `blur(${12 * s}px)`, opacity: 1 - .4 * s });
      Object.assign(d.tgt.style, { transform: `translateX(${d.dir * d.W + x}px)`, filter: `blur(${12 * (1 - s)}px)`, opacity: .6 + .4 * s });
    }
    function end(d, prog, v) {
      const done = !!d.tgt && (prog > .4 || (v > .45 && prog > .05));
      [d.cur, d.tgt].forEach(el => el && (el.style.transition = "transform .28s cubic-bezier(.2,.8,.2,1), filter .28s, opacity .28s"));
      requestAnimationFrame(() => d.tgt ? paint(d, done ? 1 : 0, false) : (d.cur.style.transform = ""));
      setTimeout(() => { clear(d.cur); clear(d.tgt); if (done) show(PAGES[d.to]); else { if (d.tgt) d.tgt.hidden = true; sync(); } }, 290);
    }
    const NO = ".e-sheet, .e-seg, .e-list, .e-time, input, select, textarea, .no-swipe";
    root.addEventListener("pointerdown", e => {
      if (!e.isPrimary || (g && g.busy) || root.classList.contains("sheet-open") || e.target.closest(NO)) { g = null; return; }
      g = { zone: e.target.closest(".e-tabs") ? "tabs" : "page", x0: e.clientX, y0: e.clientY, lx: e.clientX, lt: performance.now(), vx: 0, d: null, dead: false, id: e.pointerId };
    });
    root.addEventListener("pointermove", e => {
      if (!g || g.dead || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
      if (!g.d) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { g.dead = true; return; }
        if (Math.abs(dx) < 10) return;
        root.dispatchEvent(new Event("e-cancelhold"));
        const d = start(dx, g.zone);
        if (!d.tgt) { clear(d.cur); if (g.zone !== "page") { g.dead = true; return; } }
        g.d = d;
      }
      const now = performance.now(); g.vx = (e.clientX - g.lx) / Math.max(1, now - g.lt); g.lx = e.clientX; g.lt = now;
      if (g.zone === "tabs") { // menüde zincirleme: hedefe ulaşınca anında geç ve devam et; geri çekince ters yöne dön
        const park = () => { g.d = { tgt: null, cur: view(cur), zone: "tabs", parked: true }; placeInd(ind, btn(cur), null, 0, true); };
        for (let i = 0; i < 4 && g.d.tgt; i++) {
          const d = g.d, r = raw(d, e.clientX - g.x0);
          if (r >= 1) { g.x0 += d.dir * d.span; clear(d.cur); clear(d.tgt); d.cur.hidden = true; show(PAGES[d.to]); }
          else if (r < 0) { clear(d.cur); clear(d.tgt); d.tgt.hidden = true; }
          else break;
          const ndx = e.clientX - g.x0;
          if (Math.abs(ndx) < 1) { park(); break; }
          const nd = start(ndx, "tabs"); if (!nd.tgt) { clear(nd.cur); park(); break; }
          g.d = nd;
        }
        if (g.d.parked && Math.abs(e.clientX - g.x0) >= 8) { const nd = start(e.clientX - g.x0, "tabs"); if (nd.tgt) g.d = nd; else clear(nd.cur); }
      }
      const ddx = e.clientX - g.x0;
      if (g.d.tgt) { g.prog = Math.max(0, Math.min(1, raw(g.d, ddx))); paint(g.d, g.prog); }
      else if (!g.d.parked) g.d.cur.style.transform = `translateX(${ddx * .25}px)`; // kenarda lastik etkisi
    });
    function finish(cancel) {
      if (!g || !g.d) { g = null; return; }
      swallow = Date.now();
      if (g.d.parked && !g.d.tgt) { g = null; sync(); return; }
      const k = g; k.busy = true;
      end(k.d, cancel ? 0 : (k.prog || 0), cancel ? 0 : k.vx * (k.d.zone === "page" ? -k.d.dir : k.d.dir));
      setTimeout(() => { if (g === k) g = null; }, 300);
    }
    root.addEventListener("pointerup", () => finish(false));
    root.addEventListener("pointercancel", () => finish(!(g && g.d)));
    root.addEventListener("click", e => { if (Date.now() - swallow < 400) { e.stopPropagation(); e.preventDefault(); } }, true); // sürüklemeden sonra yanlış tıklama olmasın

    // menü: aşağı kaydırınca sola çekilir; yukarı kaydırınca, en üstte ya da en altta geri gelir
    let lastY = 0;
    root.addEventListener("scroll", e => {
      const v = e.target; if (!v.classList || !v.classList.contains("e-view") || v.hidden) return;
      const y = v.scrollTop, dy = y - lastY, atEnd = v.clientHeight + y >= v.scrollHeight - 4;
      if (y < 40 || atEnd || dy < -6) tabs.classList.remove("away"); else if (dy > 6) tabs.classList.add("away");
      if (Math.abs(dy) > 6) lastY = y;
    }, { passive: true, capture: true });

    // iOS: iki parmakla / çift dokunmayla sayfa yakınlaşmasın (.zoom-ok hariç, harita gibi)
    ["gesturestart", "gesturechange"].forEach(t => root.addEventListener(t, e => { if (!e.target.closest(".zoom-ok")) e.preventDefault(); }, { passive: false }));

    new ResizeObserver(() => { syncHead(); sync(); }).observe(root);
    syncHead(); show(cur);
    return { go, show, sync, get page() { return cur; } };
  }

  function seg(el, onChange) {
    const ind = el.querySelector(".e-ind"), bs = [...el.querySelectorAll("button")];
    const set = (b, silent) => { if (!b) return; bs.forEach(x => x.setAttribute("aria-selected", x === b)); placeInd(ind, b); if (!silent && onChange) onChange(b.dataset.v); };
    el.addEventListener("click", e => set(e.target.closest("button")));
    new ResizeObserver(() => { ind.dataset.built = ""; placeInd(ind, bs.find(b => b.getAttribute("aria-selected") === "true") || bs[0]); }).observe(el);
    return { set: (v, silent) => set(bs.find(b => b.dataset.v === v), silent) };
  }

  // ---------- kartlar: dokun = eylem, basılı tut (450 ms) = ayrıntı ----------
  function cards(grid, { tap, hold } = {}) {
    let tm = null, fired = false, xy = null;
    const cancel = () => { clearTimeout(tm); tm = null; grid.querySelectorAll(".pressing").forEach(c => c.classList.remove("pressing")); };
    grid.addEventListener("pointerdown", e => {
      const c = e.target.closest(".e-card"); if (!c) return;
      fired = false; xy = [e.clientX, e.clientY]; c.classList.add("pressing");
      if (hold) tm = setTimeout(() => { fired = true; c.classList.remove("pressing"); navigator.vibrate && navigator.vibrate(18); hold(c); }, 450);
    });
    grid.addEventListener("pointermove", e => { if (xy && Math.hypot(e.clientX - xy[0], e.clientY - xy[1]) > 10) cancel(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(t => grid.addEventListener(t, cancel));
    grid.closest(".erdo-app")?.addEventListener("e-cancelhold", cancel);
    grid.addEventListener("contextmenu", e => e.preventDefault());
    grid.addEventListener("click", e => { const c = e.target.closest(".e-card"); if (!c) return; if (fired) { fired = false; return; } tap && tap(c); });
  }

  // İsimler büyük yazılır; sığmazsa küçülür (en fazla 3 satır, uzun kelime taşmaz)
  function fitNames(el, { min = 17, lines = 3 } = {}) {
    el.querySelectorAll(".e-card .n").forEach(n => {
      n.style.fontSize = ""; const max = parseFloat(getComputedStyle(n).fontSize);
      let s = max;
      while (s > min && (n.scrollWidth > n.clientWidth + 1 || n.getBoundingClientRect().height > s * 1.04 * lines + 2)) { s -= 1; n.style.fontSize = s + "px"; }
    });
  }

  // Saate ve alışkanlığa göre sıralama: son 60 gün, yakın günler ağır (21 gün yarı ömür),
  // aynı saat diliminde yapılanlar 3 kat. Sıra aynı dilimde sabit kalır, dokunurken kaymaz.
  const bucket = (h = new Date().getHours()) => h >= 5 && h < 11 ? "s" : h < 16 ? "o" : h < 21 ? "a" : "g";
  const rankCache = new Map();
  function rank(items, log, { n = 6, id = x => x.id, tags = x => x.t || "", day = "" } = {}) {
    const b = bucket(), key = day + b + items.map(id).join() + "|" + log.length, hit = rankCache.get(items);
    if (hit && hit.key === key) return hit.list;
    const now = Date.now(), score = {};
    items.forEach(x => { score[id(x)] = tags(x).includes(b) ? .8 : 0; });
    log.forEach(e => { if (score[e.id] == null) return; const age = (now - e.ts) / 864e5; if (age > 60) return;
      score[e.id] += Math.exp(-age / 21) * (bucket(new Date(e.ts).getHours()) === b ? 3 : 1); });
    const list = items.filter(x => score[id(x)] > 0).sort((a, c) => score[id(c)] - score[id(a)]).slice(0, n);
    rankCache.set(items, { key, list }); return list;
  }

  // ---------- tarih (İstanbul saati) ----------
  const date = {
    DAYN: ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"],
    AYLAR: ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"],
    today: (offset = 0, tz = "Europe/Istanbul") => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() - offset * 864e5)),
    add(iso, n) { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
    weekOf(iso = date.today()) { const dow = (new Date(iso + "T12:00:00Z").getUTCDay() + 6) % 7; return [0, 1, 2, 3, 4, 5, 6].map(i => date.add(iso, i - dow)); }
  };
  // dayFn(iso) → { mark: "Gym", done: true }
  function week(ol, dayFn) {
    const t = date.today();
    ol.innerHTML = date.weekOf(t).map((iso, i) => {
      const r = dayFn(iso) || {}, cls = [r.done && "done", iso > t && "future", iso === t && "today"].filter(Boolean).join(" ");
      return `<li class="${cls}" aria-label="${date.DAYN[i]}: ${esc(r.mark || "kayıt yok")}"><span class="dn">${date.DAYN[i]}</span><span class="dm">${esc(r.mark || (iso > t ? "" : "–"))}</span></li>`;
    }).join("");
  }

  // İki adımda silme: ilk dokunuşta × "Sil"e döner, ikincide onDelete(li)
  function listDelete(ul, onDelete) {
    ul.addEventListener("click", e => {
      const b = e.target.closest(".x"); if (!b) return; const li = b.closest("li");
      if (!li.classList.contains("armed")) {
        ul.querySelectorAll(".armed").forEach(x => { x.classList.remove("armed"); x.querySelector(".x").textContent = "×"; });
        li.classList.add("armed"); b.textContent = "Sil"; setTimeout(() => { if (li.isConnected && li.classList.contains("armed")) { li.classList.remove("armed"); b.textContent = "×"; } }, 3000); return;
      }
      onDelete(li);
    });
  }
  // Liste her zaman en az 4 yer kaplasın: kısalınca sayfa katlanmasın
  const slots = (n, min = 4) => Array.from({ length: Math.max(0, min - n) }, () => `<li class="slot" aria-hidden="true"></li>`).join("");

  function sheet(root, el) {
    let scrim = root.querySelector(".e-scrim");
    if (!scrim) { scrim = document.createElement("div"); scrim.className = "e-scrim"; root.appendChild(scrim); }
    const close = () => { el.classList.remove("open"); root.classList.remove("sheet-open"); el.setAttribute("aria-hidden", "true"); };
    scrim.addEventListener("click", close);
    el.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", close));
    return { open() { root.querySelectorAll(".e-sheet.open").forEach(s => s.classList.remove("open")); el.classList.add("open"); el.scrollTop = 0; el.setAttribute("aria-hidden", "false"); root.classList.add("sheet-open"); }, close };
  }

  function toast(root, msg, { undo, action, label, ms = 2800 } = {}) {
    root.querySelectorAll(".e-toast").forEach(t => t.remove());
    const t = document.createElement("div"); t.className = "e-toast"; t.setAttribute("role", "status");
    const s = document.createElement("span"); s.textContent = msg; t.appendChild(s);
    const fn = undo || action;
    if (fn) { const b = document.createElement("button"); b.textContent = label || (undo ? "Geri al" : "Tamam"); b.onclick = () => { fn(); t.remove(); }; t.appendChild(b); }
    root.appendChild(t); if (ms) setTimeout(() => t.remove(), ms);
    return t;
  }

  function rail(root) {
    let r = root.querySelector(".e-rail");
    if (!r) { r = document.createElement("div"); r.className = "e-rail"; r.innerHTML = "<span></span>"; root.appendChild(r); }
    let last = 0;
    return { el: r, set(p) { p = Math.max(0, Math.min(1, p)); r.firstChild.style.height = p * 100 + "%";
      if (p > last) { r.classList.add("pulse"); setTimeout(() => r.classList.remove("pulse"), 380); } last = p; }, hide(h) { r.hidden = h; } };
  }

  function timePicker(el, { maxH = 9 } = {}) {
    const fill = (s, max, u) => { s.innerHTML = Array.from({ length: max + 1 }, (_, i) => `<option value="${i}">${i} ${u}</option>`).join(""); };
    const [h, m, s] = el.querySelectorAll("select");
    fill(h, maxH, "sa"); fill(m, 59, "dk"); fill(s, 59, "sn");
    return { get: () => +h.value * 3600 + +m.value * 60 + +s.value,
      set(sec) { sec = Math.max(0, Math.round(sec)); h.value = Math.min(maxH, Math.floor(sec / 3600)); m.value = Math.floor(sec % 3600 / 60); s.value = sec % 60; } };
  }

  function splash(root, ms = 700) {
    const s = root.querySelector(".e-splash"); if (!s) return;
    const box = s.firstElementChild; s.classList.remove("hide");
    if (box) { box.style.animation = "none"; void box.offsetWidth; box.style.animation = ""; }
    setTimeout(() => s.classList.add("hide"), REDUCED ? 0 : ms);
  }

  // Çevrimdışı + güncelleme: sw.js'teki CACHE adı değişince "Yeni sürüm hazır → Yenile"
  function pwa(root, { sw = "sw.js" } = {}) {
    if (!("serviceWorker" in navigator) || location.protocol !== "https:") return;
    navigator.serviceWorker.register(sw).then(reg => {
      const notify = w => toast(root, "Yeni sürüm hazır", { action: () => w.postMessage("skip"), label: "Yenile", ms: 0 });
      if (reg.waiting && navigator.serviceWorker.controller) notify(reg.waiting);
      reg.addEventListener("updatefound", () => { const w = reg.installing;
        w && w.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) notify(w); }); });
      document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloaded) { reloaded = true; location.reload(); } });
  }

  // localStorage: hata vermez; kalıcı depolama da istenir (iOS'ta silinme riskini azaltır)
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}

  // adımlayıcı ve tik: kendiliğinden bağlanır, "e-change" olayı yayar
  document.addEventListener("click", e => {
    const b = e.target.closest(".e-step button");
    if (b) {
      const st = b.closest(".e-step"), v = st.querySelector(".sv b"), step = +st.dataset.step || 1;
      const n = Math.min(st.dataset.max ? +st.dataset.max : 1e9, Math.max(+st.dataset.min || 0, +v.textContent.replace(",", ".") + (b.dataset.d === "-" ? -step : step)));
      v.textContent = String(+n.toFixed(2)).replace(".", ","); v.classList.remove("bump"); void v.offsetWidth; v.classList.add("bump");
      st.dispatchEvent(new CustomEvent("e-change", { bubbles: true, detail: n }));
    }
    const t = e.target.closest(".e-tick");
    if (t) { t.classList.toggle("on"); const on = t.classList.contains("on"); t.setAttribute("aria-pressed", on); t.closest(".e-item")?.classList.toggle("on", on);
      t.dispatchEvent(new CustomEvent("e-change", { bubbles: true, detail: on })); }
  });

  window.Erdo = { version: "0.2", app, seg, cards, fitNames, rank, bucket, week, listDelete, slots, sheet, toast, rail, timePicker, splash, pwa, store, date, esc, placeInd };
})();
