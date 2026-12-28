// Text: English lives in index.html, Korean here.
const KO = {
  lab:"미래 모빌리티 인터랙션 랩", n1:"설문 내용", n2:"연구 과정", n3:"결과", n4:"팀",
  h1:"전동킥보드 이용자는 자율주행차를 어떻게 느낄까요?", sub:"부산 경성대학교 연구 프로젝트",
  sup:"부산형 앵커(구 RISE) 지원", by:"지원", anchor:"부산형 앵커", by1:"부산형 앵커(구 RISE)는 부산시가 지역 대학과 함께 인재를 키우는 사업입니다. 이 프로젝트는 경성대학교 2026 외국인 유학생 Maker LAB 동아리 활동의 하나입니다.",
  go:"스크롤하면 출발합니다", you:"나", sdc:"자율주행차", per:"사람", bic:"자전거",
  eye:"사람이 운전하면 서로 눈을 마주칩니다", eye1:"한 번의 눈맞춤으로 누가 먼저 갈지 알 수 있을 때가 많습니다.",
  why:"이제 눈을 마주칠 운전자가 없습니다", why1:"완전자율주행차 안에는 아무도 없습니다. 그때 이용자는 무엇을 느낄까요? 저희는 여섯 가지를 묻습니다.",
  x_safe:"차가 가까이 있을 때 얼마나 편안하게 느끼는지 묻습니다.", x_detect:"차가 자신을 알아차렸다고 믿는지 묻습니다. 이 화면은 실제 센서 자료가 아닌 설명용 그림입니다.",
  x_predict:"차가 다음에 어떻게 움직일지 알 수 있는지 묻습니다.", x_signal:"눈맞춤을 대신할 빛이나 표시를 원하는지 묻습니다.",
  x_yield:"차가 자신을 먼저 보내 줄 것이라고 믿는지 묻습니다.", x_share:"이런 차가 다니는 길에서 계속 탈 것인지 묻습니다.",
  gap:"대부분의 연구는 보행자와 자전거 이용자에게 묻습니다", gap1:"저희가 검토한 논문 중 전동킥보드 이용자에게 물은 연구는 적습니다. 하지만 전동킥보드 이용자는 다릅니다.",
  d1:"걷는 것보다 빠릅니다", d2:"차도와 보도를 오갑니다", d3:"감지하기 더 어렵습니다",
  goal:"전동킥보드 이용자가 완전자율주행차를 어떻게 느끼는지 측정하는 설문을 만들고 있습니다",
  goal1:"연구자, 차량 개발자, 도시 계획가를 위한 설문입니다.",
  sit:"열두 가지 교통 상황도 판단합니다",
  sit1:"각 상황은 위에서 내려다본 간단한 그림입니다. 이용자는 차량이 자신을 알아차렸는지, 다음에 어떻게 할지를 얼마나 확신하는지 답합니다.",
  s0:"예: 당신은 직진하고, 자율주행차(AV)는 우회전하려고 합니다.", q1:"당신을 알아차렸을까요?", q2:"당신에게 양보할까요?", bus:"열두 가지 중 두 가지는 부산의 상황입니다",
  s1:"가파르고 좁은 산복도로", s2:"정류장에 들어오는 자율주행 버스",
  src:"부산 오시리아 노선에서는 2026년 3월부터 자율주행 버스가 유료로 운행되고 있습니다.", srcl:"출처: 부산광역시",
  st:"논문에서 설문까지", k1:"검토한 논문", k2:"요인 (8개 중 선정)", k3:"문항 (42개 중 선정)", k4:"교통 상황 (26개 중 선정)",
  p1:"완료", p1d:"한국어와 영어로 된 설문지와 온라인 설문", p2:"진행 중", p2d:"최근 3개월 안에 전동킥보드를 탄 참여자 모집", p3:"다음", p3d:"응답 수집과 설문지 검증",
  res:"결과", w:"응답을 모으고 있습니다", w1:"충분한 응답이 모이면 평균 점수가 여기에 표시됩니다. 집단 평균만 보여 드리며, 개인의 응답은 공개하지 않습니다.",
  team:"팀", lead:"프로젝트 리더", adv:"지도교수", foot:"경성대학교 Maker LAB 미래 모빌리티 인터랙션 랩, 부산"
};
const FACTORS = {
  safety:["Perceived safety","Do I feel safe?","지각된 안전","안전하다고 느끼는가?"],
  detect:["Detectability","Does it see me?","감지 가능성","나를 알아보는가?"],
  predict:["Predictability","Can I tell what it will do?","예측 가능성","다음 행동을 알 수 있는가?"],
  yield:["Yielding trust","Will it give way?","양보에 대한 신뢰","나에게 양보할 것인가?"],
  signal:["Need for signals","Do I need a signal from it?","신호의 필요성","신호가 필요한가?"],
  share:["Willingness to share the road","Would I share the road with it?","도로 공유 의향","같은 도로를 이용할 것인가?"]
};
const SITUATIONS = {
  "003":["Car from the left at an intersection","교차로 왼쪽에서 오는 차"],
  "204":["Bicycle crossing before a right turn","우회전 직전의 자전거 횡단도"],
  "201":["Right turn across the bike lane","자전거도로를 가로지르는 우회전"],
  "004":["Car coming out of an alley","골목에서 나오는 차"],
  "203":["Left turn across your path","맞은편에서 좌회전하는 차"],
  "303":["Overtaking from behind","뒤에서 앞지르는 차"],
  "405":["Parked car blocks its lane","주차된 차를 피해 오는 차"],
  "601":["Hidden crossing behind parked cars","주차된 차에 가려진 횡단도"],
  "503":["Bike lane ends","끝나는 자전거도로"],
  "406":["Narrow hillside road","좁은 산복도로"],
  "304":["Bus moving into its stop","정류장으로 들어가는 버스"],
  "003N":["Intersection at night","밤의 교차로"]
};
for (const [k, f] of [["safe","safety"],["detect","detect"],["predict","predict"],["signal","signal"],["yield","yield"],["share","share"]]) { KO["f_" + k] = FACTORS[f][3]; KO["n_" + k] = FACTORS[f][2]; }
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches; if (!calm) document.documentElement.classList.add("anim");
const $ = s => document.querySelector(s), texts = [...document.querySelectorAll("[data-t]")];
const EN = Object.fromEntries(texts.map(e => [e.dataset.t, e.textContent]));
let ko = false, data = null;
try { ko = localStorage.getItem("lang") === "ko"; } catch {}

function render() {
  document.documentElement.lang = ko ? "ko" : "en";
  for (const e of texts) e.textContent = (ko ? KO : EN)[e.dataset.t];
  if (!calm) for (const h of document.querySelectorAll("h1,h2")) { // each word rises out of its own line
    const box = h.querySelector("a") || h; box.innerHTML = box.textContent.trim().split(/\s+/).map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(" ");
  }
  $("#lang").textContent = ko ? "English" : "한국어"; $("#lang").lang = ko ? "en" : "ko";
  if (data) results();
}
$("#lang").onclick = () => { ko = !ko; try { localStorage.setItem("lang", ko ? "ko" : "en"); } catch {} render(); };

// Drawings. With reduced motion each one stops on its clearest moment.
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
for (const box of document.querySelectorAll("[data-art]"))
  fetch(`art/${box.dataset.art}.svg`).then(r => r.text()).then(t => {
    box.innerHTML = t; const s = box.firstElementChild; s.removeAttribute("width"); s.removeAttribute("height");
    if (box.dataset.art === "night") s.setAttribute("preserveAspectRatio", "xMaxYMid slice");
    if (box.dataset.art === "turn") s.setAttribute("viewBox", "900 0 1020 1080");
    if (still) { s.pauseAnimations(); s.setCurrentTime(+s.dataset.hold); }
    else new IntersectionObserver(([e]) => e.isIntersecting ? s.unpauseAnimations() : s.pauseAnimations()).observe(s);
  }).catch(() => {});

// First appearance: words rise, drawings unroll like a road, lists arrive one after another. Each plays once.
const arrive = new IntersectionObserver(l => {
  let k = 0; for (const e of l) if (e.isIntersecting) { e.target.style.setProperty("--d", Math.min(k++, 9) * 85 + "ms"); e.target.classList.add("in-view"); arrive.unobserve(e.target); }
}, { rootMargin: "0px 0px -12% 0px", threshold: .12 });
if (!calm) for (const e of document.querySelectorAll("main h1,main h2,main h3,main p,main section [data-art],.steps dt,.steps dd,.team li,#wait b,#out")) { if (e.closest(".stage")) continue; e.classList.add("rv"); arrive.observe(e); }

// The study in numbers: the marks are counted in, then the ones that were not chosen drop out and the number follows.
const count = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { count.unobserve(e.target); play(e.target); } }, { threshold: .5 });
for (const d of document.querySelectorAll("[data-of]")) {
  const of = +d.dataset.of, keep = +d.dataset.keep, drop = new Set(); for (let i = 0; drop.size < of - keep; i++) drop.add((i * 5 + 3) % of);
  d.querySelector(".marks").innerHTML = Array.from({ length: of }, (_, i) => `<u${drop.has(i) ? ' class="out"' : ""}></u>`).join("");
  if (!calm) { d.querySelector("b").textContent = 0; count.observe(d); }
}
function play(d) {
  const of = +d.dataset.of, lost = of - d.dataset.keep, b = d.querySelector("b"), all = [...d.querySelectorAll("u")], out = all.filter(u => u.className === "out"), t0 = performance.now(), up = 700 + of * 9;
  (function step(t) {
    const n = Math.min(of, Math.ceil((t - t0) / up * of)), g = Math.max(0, Math.min(lost, Math.floor((t - t0 - up - 450) / 75)));
    all.forEach((u, i) => { if (i < n) u.classList.add("on"); }); out.slice(0, g).forEach(u => u.classList.add("gone")); b.textContent = Math.max(0, n - g);
    if (n < of || g < lost) requestAnimationFrame(step);
  })(t0);
}

// Results. Every number comes from the Summary tab; nothing is typed in here.
function read(csv) {
  const rows = csv.trim().split(/\r?\n/).slice(1).map(l => l.split(",").map(c => c.trim().replace(/^"|"$/g, "")));
  const d = { n: 0, factor: {}, notice: {}, act: {} };
  for (const [type, key, mean, , n] of rows) {
    if (type === "responses") d.n = +n || 0;
    else if (d[type] && mean !== "" && +mean >= 1 && +mean <= 7) d[type][key] = +mean;
  }
  return d;
}
const width = m => ((m - 1) / 6 * 100).toFixed(1) + "%", f2 = m => m.toFixed(2);
function results() {
  const L = ko ? 2 : 0, S = ko ? 1 : 0, d = data;
  const fs = Object.keys(FACTORS).filter(k => k in d.factor), rank = [...fs].sort((a, b) => d.factor[b] - d.factor[a]);
  const ss = Object.keys(SITUATIONS).filter(k => k in d.notice && k in d.act), low = [...ss].sort((a, b) => d.notice[a] - d.notice[b])[0];
  const say = [], name = k => FACTORS[k][L];
  const [hi, lo] = [rank[0], rank[rank.length - 1]];
  if (hi !== lo) say.push(ko ? `가장 높은 점수는 ${name(hi)}입니다 (평균 ${f2(d.factor[hi])}/7).` : `The highest score is for ${name(hi).toLowerCase()} (average ${f2(d.factor[hi])} out of 7).`,
    ko ? `가장 낮은 점수는 ${name(lo)}입니다 (평균 ${f2(d.factor[lo])}/7).` : `The lowest score is for ${name(lo).toLowerCase()} (average ${f2(d.factor[lo])} out of 7).`);
  if (low) say.push(ko ? `차량이 자신을 알아차렸다는 확신이 가장 낮은 상황: ${SITUATIONS[low][S]} (평균 ${f2(d.notice[low])}/7).` : `Riders are least sure of being noticed here: ${SITUATIONS[low][S].toLowerCase()} (average ${f2(d.notice[low])} out of 7).`);
  $("#out").innerHTML = `<ul id="found">${say.map(x => `<li>${x}</li>`).join("")}</ul>
  <p class="small" style="margin-top:18px">${ko ? `응답자 ${d.n}명 기준. 응답이 늘면 자동으로 바뀌는 중간 결과입니다.` : `Based on ${d.n} riders. These are interim averages and change as answers come in.`}</p>
  <div class="chart"><h3>${ko ? "여섯 요인의 평균" : "Average for each factor"}</h3><p class="small">${ko ? "1 = 전혀 그렇지 않다, 7 = 매우 그렇다" : "1 = strongly disagree, 7 = strongly agree"}</p>
  ${fs.map(k => `<div class="row"><span>${name(k)}</span><div class="track"><i style="width:${width(d.factor[k])}"></i></div><output>${f2(d.factor[k])}</output></div>`).join("")}</div>
  ${ss.length ? `<div class="chart two"><h3>${ko ? "상황별 확신 정도" : "How sure riders are in each situation"}</h3><p class="small key"><span><i></i>${ko ? "나를 알아차렸다" : "It has noticed me"}</span><span><i></i>${ko ? "양보하거나 간격을 둘 것이다" : "It will give way or leave space"}</span><span>${ko ? "1 = 전혀, 7 = 완전히 확신" : "1 = not at all sure, 7 = completely sure"}</span></p>
  ${ss.map(k => `<div class="row"><span>${SITUATIONS[k][S]}</span><div><div class="track"><i style="width:${width(d.notice[k])}"></i></div><div class="track"><i style="width:${width(d.act[k])}"></i></div></div><output>${f2(d.notice[k])}<br>${f2(d.act[k])}</output></div>`).join("")}</div>` : ""}`;
  $("#wait").hidden = true; $("#wait").style.display = "none"; $("#out").hidden = false;
}
render();
if (CONFIG.SUMMARY_CSV) fetch(CONFIG.SUMMARY_CSV, { cache: "no-store" }).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => {
  const d = read(t);
  if (d.n >= CONFIG.MIN_RESPONSES && Object.keys(d.factor).length === 6) { data = d; results(); }
}).catch(() => {});
