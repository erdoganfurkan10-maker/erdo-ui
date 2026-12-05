// __AD__® — uygulama mantığı. Veriler localStorage'da (sadece bu cihazda).
// Kit: erdo/erdo-ui.js (Erdo UI). Kendi imza bileşenini burada yaz; ortak davranışları kitten al.
{
const VERSION = "0.1";
const $ = id => document.getElementById(id), root = $("app"), esc = Erdo.esc;
const KEY = "__slug___log_v1";
let log = Erdo.store.get(KEY, []);
const save = () => Erdo.store.set(KEY, log);

// Kartlar: her öğenin t alanı hangi saat dilimlerine uyduğunu söyler (s sabah, o öğle, a akşam, g gece)
const ITEMS = [
  { id: "a", n: "Birinci", u: "1 kez", t: "s" }, { id: "b", n: "İkinci", u: "1 kez", t: "o" },
  { id: "c", n: "Üçüncü", u: "1 kez", t: "a" }, { id: "d", n: "Dördüncü", u: "1 kez", t: "soag" },
  { id: "e", n: "Beşinci", u: "1 kez", t: "og" }, { id: "f", n: "Altıncı", u: "1 kez", t: "sa" }
];
const byId = id => ITEMS.find(x => x.id === id);

function render() {
  $("topSub").textContent = new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "short", weekday: "short" });
  const top = Erdo.rank(ITEMS, log, { day: Erdo.date.today() });
  const list = [...top, ...ITEMS.filter(x => !top.includes(x))].slice(0, 6); // az kayıt varken 6'ya tamamla
  $("cards").innerHTML = list.map(x => `<button class="e-card" data-id="${x.id}"><span class="n">${esc(x.n)}</span><span class="f"><span class="u">${esc(x.u)}</span></span></button>`).join("");
  Erdo.fitNames($("cards"));
  const recent = log.slice().sort((a, b) => b.ts - a.ts);
  $("list").innerHTML = recent.map(e => `<li data-ts="${e.ts}"><div><b>${esc(byId(e.id)?.n || e.id)}</b><small>${new Date(e.ts).toLocaleString("tr-TR", { weekday: "short", hour: "2-digit", minute: "2-digit" })}</small></div><button class="x" aria-label="Sil">×</button></li>`).join("") + Erdo.slots(recent.length);
}

const sheet = Erdo.sheet(root, $("sheet"));
Erdo.cards($("cards"), {
  tap: c => { const e = { id: c.dataset.id, ts: Date.now() }; log.push(e); save(); render();
    Erdo.toast(root, byId(e.id).n + " eklendi", { undo: () => { log = log.filter(x => x !== e); save(); render(); } }); },
  hold: c => { $("shName").textContent = byId(c.dataset.id).n; $("shSub").textContent = "Ayrıntı paneli"; sheet.open(); }
});
Erdo.listDelete($("list"), li => {
  const ts = +li.dataset.ts, gone = log.find(x => x.ts === ts); log = log.filter(x => x !== gone); save(); render();
  Erdo.toast(root, "Silindi", { undo: () => { log.push(gone); save(); render(); } });
});
$("bkCopy").onclick = async () => {
  try { await navigator.clipboard.writeText(JSON.stringify({ app: "__AD__", v: 1, log })); Erdo.toast(root, log.length + " kayıt panoya kopyalandı"); }
  catch (e) { Erdo.toast(root, "Kopyalanamadı"); }
};
$("version").textContent = "__AD__ sürüm " + VERSION + " · Erdo UI " + Erdo.version;

Erdo.app(root, { onShow: p => { if (p === "ana") render(); } });
render(); Erdo.splash(root, 700); Erdo.pwa(root);
}
