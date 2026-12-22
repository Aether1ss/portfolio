{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const press = (list, b) => list.forEach(x => x.setAttribute("aria-pressed", x === b));

/* ---------- запис: стан ---------- */
const st = { mode: "service", picks: new Set(), course: null, set: 0, day: null, time: null };
const realCourses = [
  ...NAIL_COURSES.map(c => ({ id: c.id, name: `Манікюр і педикюр: ${c.name}`, price: c.price })),
  ...LAMI_COURSES.map(c => ({ id: c.id, name: c.name, price: c.price })), ...OTHER_COURSES];

/* ---------- послуги ---------- */
const list = $("#servList"), comb = $("#comb");
const rows = SERVICES.map((s, i) => {
  const li = el("li", "row"), b = el("button"), fold = el("div", "fold"), box = el("div"), inn = el("div", "in");
  b.type = "button"; b.append(el("span", "", s.name), el("span", "pr", s.price || ""));
  fold.id = "s-" + s.id; b.setAttribute("aria-controls", fold.id);
  const im = el("img"); im.src = `img/${s.id}.webp`; im.alt = ""; im.loading = "lazy"; im.width = 900; im.height = 1000;
  const go = el("a", "btn small", s.price ? "Записатися" : "Дізнатися ціну"); go.href = "#book";
  go.setAttribute("aria-label", `${go.textContent}: ${s.name}`);
  go.onclick = () => { setMode("service"); st.set = 0; st.picks = new Set([s.id]); drawPicks(); };
  inn.append(im, el("p", "", s.text), go); box.append(inn); fold.append(box); li.append(b, fold); list.append(li);
  const big = im.cloneNode(); big.loading = i ? "lazy" : "eager"; comb.append(big);
  b.onclick = () => show(i, li.classList.contains("on") && matchMedia("(max-width:760px)").matches);
  return { li, b, big };
});
function show(i, close) {
  rows.forEach((r, k) => { const on = k === i && !close; r.li.classList.toggle("on", on); r.b.setAttribute("aria-expanded", on); if (!close) r.big.classList.toggle("on", k === i); });
}
show(0);

/* ---------- сети ---------- */
const lanes = $("#lanes"), setBtns = $$("[data-set]");
const setText = { 1: "Одна послуга за одною: три окремі візити або довгий день у салоні.", 2: "Чотири руки: манікюр і педикюр одночасно. Брови можна зробити після.", 3: "Шість рук: манікюр, педикюр і брови за один раз." };
function chooseSet(n) { lanes.dataset.n = n; press(setBtns, setBtns[n - 1]); $("#lanesText").textContent = setText[n]; $("#setBook").textContent = n > 1 ? `Записатися на сет ${n} в 1` : "Записатися"; }
setBtns.forEach(b => b.onclick = () => chooseSet(+b.dataset.set));
chooseSet(2);
$("#setBook").onclick = () => { const n = +lanes.dataset.n; setMode("service"); st.set = n > 1 ? n : 0; st.picks = new Set(["manicure", "pedicure", "brows"].slice(0, n)); drawPicks(); };

/* ---------- курси ---------- */
const plural = n => n === 1 ? "день" : n < 5 ? "дні" : "днів";
const toCourse = id => { const go = el("a", "btn", "Записатися на курс"); go.href = "#book"; go.onclick = () => { st.course = id; setMode("course"); }; return go; };
NAIL_COURSES.forEach(c => {
  const a = el("article", "plan"), dl = el("dl"), hex = el("div", "hexes"), go = toCourse(c.id);
  for (let i = 1; i <= 5; i++) hex.append(el("i", i <= c.days ? "f" : ""));
  hex.append(el("span", "", `${c.days} ${plural(c.days)}`));
  c.rows.forEach(([k, v]) => { const r = el("div"); r.append(el("dt", "", k), el("dd", "", v)); dl.append(r); });
  go.setAttribute("aria-label", `Записатися на курс «${c.name}»`);
  a.append(el("h4", "", c.name), el("p", "note", c.note), hex, el("p", "price", c.price), dl, go); $("#nailCourses").append(a);
});
COURSE_GIVES.forEach(t => $("#gives").append(el("li", "", t)));
LAMI_COURSES.forEach(c => {
  const a = el("article", "lami"), head = el("div", "lh"), ul = el("ul"), go = toCourse(c.id);
  head.append(el("h4", "", c.name), el("p", "price", c.price)); c.topics.forEach(t => ul.append(el("li", "", t)));
  go.setAttribute("aria-label", `Записатися на курс «${c.name}»`);
  a.append(el("p", "note", c.day), head, el("p", "", c.text), ul); if (c.extra) a.append(el("p", "note", c.extra)); a.append(go); $("#lamiCourses").append(a);
});
OTHER_COURSES.forEach(c => { const p = el("div", "other"); const go = toCourse(c.id); go.className = "link"; go.textContent = "Запитати програму й ціну"; p.append(el("h3", "", c.name), go); $("#otherCourses").append(p); });

/* ---------- запис ---------- */
const modeBtns = $$("[data-mode]"), picks = $("#picks"), days = $("#days"), times = $("#times"), who = $("#who");
function setMode(m) { st.mode = m; press(modeBtns, modeBtns.find(b => b.dataset.mode === m)); if (m === "course" && !st.course) st.course = realCourses[0]?.id; drawPicks(); }
modeBtns.forEach(b => b.onclick = () => setMode(b.dataset.mode));
function chip(text, on, fn) { const b = el("button", "", text); b.type = "button"; b.setAttribute("aria-pressed", on); b.onclick = fn; return b; }
function drawPicks() {
  const course = st.mode === "course";
  $("#pickLegend").textContent = course ? "Який курс" : "Що робимо";
  picks.replaceChildren(...(course
    ? realCourses.map(c => chip(c.name, st.course === c.id, e => { st.course = c.id; press([...picks.children], e.currentTarget); write(); }))
    : SERVICES.map(s => chip(s.name, st.picks.has(s.id), e => { const on = !st.picks.has(s.id); on ? st.picks.add(s.id) : st.picks.delete(s.id); st.set = 0; e.currentTarget.setAttribute("aria-pressed", on); write(); }))));
  $("#dayField").hidden = course; write();
}
const wd = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"], mon = ["січня", "лютого", "березня", "квітня", "травня", "червня", "липня", "серпня", "вересня", "жовтня", "листопада", "грудня"];
for (let i = 0; i < 14; i++) {
  const d = new Date(); d.setDate(d.getDate() + i);
  const text = `${wd[d.getDay()]}, ${d.getDate()} ${mon[d.getMonth()]}`, b = el("button"); b.type = "button";
  b.append(el("b", "", d.getDate()), i ? wd[d.getDay()] : "сьогодні"); if (!i) b.style.width = "84px";
  b.setAttribute("aria-label", text); b.setAttribute("aria-pressed", false);
  b.onclick = () => { st.day = st.day === text ? null : text; press([...days.children], st.day ? b : null); write(); };
  days.append(b);
}
["Зранку", "Вдень", "Увечері"].forEach(t => times.append(chip(t, false, e => { st.time = st.time === t ? null : t; press([...times.children], st.time ? e.currentTarget : null); write(); })));
const low = s => s === "Видалення тату" ? "видалення тату" : s.toLowerCase();
function text() {
  const n = who.value.trim(), hi = "Добрий день!" + (n ? ` Мене звати ${n}.` : "");
  if (st.mode === "course") { const c = realCourses.find(c => c.id === st.course); return `${hi}\nЦікавить курс «${c?.name}». ${c?.price ? 'Підкажіть, будь ласка, найближчі дати.' : 'Підкажіть, будь ласка, програму, найближчі дати й вартість.'}`; }
  const p = SERVICES.filter(s => st.picks.has(s.id)).map(s => low(s.name));
  const what = p.length ? (st.set ? `Хочу сет ${st.set} в 1: ${p.join(", ")}.` : `Хочу записатися: ${p.join(", ")}.`) : "Хочу записатися.";
  const when = [st.day, st.time && low(st.time)].filter(Boolean).join(", ");
  const noPrice = SERVICES.some(s => st.picks.has(s.id) && !s.price);
  return `${hi}\n${what}${when ? `\nЗручно: ${when}.` : ""}\nЧи є вільний час${noPrice ? " і скільки це коштує" : ""}?`;
}
function write() { $("#bubble").textContent = text(); }
who.oninput = write; $("#form").onsubmit = e => e.preventDefault();
$("#send").onclick = () => {
  const say = t => $("#hint").textContent = t, fail = () => say("Не вдалося скопіювати. Виділіть текст повідомлення й скопіюйте його вручну.");
  try { navigator.clipboard.writeText(text()).then(() => say("Скопійовано. Вставте текст у чат салону, адміністратор підтвердить час."), fail); } catch { fail(); }
};
setMode("service");

/* ---------- шапка, меню, нижня панель ---------- */
const top_ = $(".top"), burger = $(".burger"), root = document.documentElement;
const menu = o => { root.classList.toggle("open", o); burger.setAttribute("aria-expanded", o); burger.textContent = o ? "Закрити" : "Меню"; document.body.style.overflow = o ? "hidden" : ""; };
burger.onclick = () => menu(!root.classList.contains("open"));
$$("#nav a").forEach(a => a.addEventListener("click", () => menu(false)));
addEventListener("keydown", e => { if (e.key === "Escape" && root.classList.contains("open")) { menu(false); burger.focus(); } });
matchMedia("(min-width:1001px)").addEventListener("change", () => menu(false));
new IntersectionObserver(([e]) => top_.classList.toggle("solid", !e.isIntersecting), { rootMargin: "-90px 0px 0px 0px" }).observe($(".hero"));
new IntersectionObserver(([e]) => $(".dock").classList.toggle("hide", e.isIntersecting), { rootMargin: "0px 0px -30% 0px" }).observe($("#book"));
}
