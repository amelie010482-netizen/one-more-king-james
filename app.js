/* ONE MORE KING JAMES — 互動邏輯。資料在 data.js */
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const M = window.META, G = window.GAMES, A = window.ARENAS, T = window.TEAMS, IT = window.ITINS;
  const WD = ["日", "一", "二", "三", "四", "五", "六"];
  const MEAL_USD = 45, LOCAL_USD = 20, SHARE = 2;
  let rate = M.rate;

  /* ---------- 工具 ---------- */
  const ntd = (usd) => Math.round((usd * rate) / 100) * 100;
  const ntd1 = (usd) => Math.round(usd * rate);
  const fmt = (n) => "NT$" + n.toLocaleString("en-US");
  const pd = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const md = (dt) => `${dt.getUTCMonth() + 1}/${dt.getUTCDate()}`;
  const mdw = (dt) => `${md(dt)}（${WD[dt.getUTCDay()]}）`;
  const hm = (dt) => `${String(dt.getUTCHours()).padStart(2, "0")}:${String(dt.getUTCMinutes()).padStart(2, "0")}`;
  const diffDays = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tixMin = (g) => Math.min(g.vivid, g.tp);

  /* 美東時間 → UTC → 球館當地 / 台灣。2027 美國夏令時間 3/14 開始 */
  const TZ_SHIFT = { ET: 0, CT: -1, MT: -2, PT: -3 };
  const TZ_NAME = { ET: "美東", CT: "美中", MT: "山區", PT: "美西" };
  function times(g) {
    const [h, m] = g.et.split(":").map(Number);
    const dst = g.date >= "2027-03-14";
    const etOff = dst ? -4 : -5;
    const base = pd(g.date);
    const utc = new Date(base.getTime() + ((h - etOff) * 60 + m) * 6e4);
    const tz = A[g.venue].tz;
    const local = new Date(utc.getTime() + (etOff + TZ_SHIFT[tz]) * 36e5);
    const tw = new Date(utc.getTime() + 8 * 36e5);
    return { local, tw, tz, dst };
  }
  const byDate = Object.fromEntries(G.map((g) => [g.date, g]));
  G.forEach((g, i) => {
    const prev = G[i - 1], next = G[i + 1];
    g.b2b = (prev && diffDays(prev.date, g.date) === 1) || (next && diffDays(g.date, next.date) === 1);
  });
  const oppName = (g) => T[g.opp][0];
  const matchup = (g) => (g.home ? `vs ${oppName(g)}` : `@ ${oppName(g)}`);
  const ticketUrl = (g) => `https://www.nba.com/${g.home ? "sixers" : T[g.opp][1]}/tickets`;

  /* ---------- 行程計算 ---------- */
  function cost(it) {
    const nights = it.hotels.reduce((s, [, n]) => s + n, 0);
    const daysUS = nights + 1;
    const hotelRoom = it.hotels.reduce((s, [c, n]) => s + n * window.HOTEL[c].usd, 0);
    const tickets = it.games.reduce((s, d) => s + tixMin(byDate[d]), 0);
    const transport = it.transport.reduce((s, t) => s + t[1], 0);
    const meals = MEAL_USD * daysUS, local = LOCAL_USD * daysUS;
    const totalUSD = it.flight.usd + hotelRoom / SHARE + tickets + transport + meals + local;
    return { nights, daysUS, hotelRoom, tickets, transport, meals, local, totalUSD };
  }
  IT.forEach((it) => {
    it.days = diffDays(it.dep, it.ret) + 2;
    it.c = cost(it);
    it.est = it.hotels.some(([c]) => window.HOTEL[c].src === "est") || it.transport.some((t) => t[2] === "est");
  });

  /* ---------- 總覽 ---------- */
  function renderKPIs() {
    const minF = IT.reduce((a, b) => (a.flight.usd <= b.flight.usd ? a : b));
    const minT = IT.reduce((a, b) => (a.c.totalUSD <= b.c.totalUSD ? a : b));
    const minTix = G.reduce((a, b) => (tixMin(a) <= tixMin(b) ? a : b));
    const k = [
      ["最低來回機票", fmt(ntd(minF.flight.usd)), `${minF.gw}・${minF.flight.basis === "exact" ? "日期吻合" : "參考價"}`],
      ["每人最低總旅費", fmt(ntd(minT.c.totalUSD)), `「${minT.name}」含機票住宿球票`],
      ["1–4 月可看場次", "48 場", "主場 24・客場 24"],
      ["最便宜球票", fmt(ntd(tixMin(minTix))), `${mdw(pd(minTix.date))} ${matchup(minTix)}`],
    ];
    $("#kpis").innerHTML = k.map(([l, v, s]) => `<div class="kpi"><p class="lab">${l}</p><p class="val">${v}</p><p class="sub">${esc(s)}</p></div>`).join("");
    $("#updated").textContent = `資料更新：${M.updatedTW}｜匯率 1 USD = ${rate} TWD｜LeBron 現役球隊：${M.team}`;
    $("#updated2").textContent = `最後更新：${M.updatedTW}。${M.teamNote}`;
  }

  /* ---------- 排行榜 ---------- */
  const state = { stop: "all", days: 21, budget: 40000, sort: "flight" };
  const ICON = {
    plane: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5Z"/></svg>',
    cal: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2H7Zm12 8v10H5V10h14Z"/></svg>',
    seat: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 5h2v5.4l3.6 2.1-1 1.7L11 13.6V7Z"/></svg>',
  };
  const stopsText = (s) => (s === 0 ? "直飛" : s === 1 ? "轉機一次" : "轉機兩次以上");
  const skyCode = (c) => ({ JFK: "nyca", EWR: "ewr" }[c] || c.toLowerCase());
  const gfCode = (c) => (c === "JFK" ? "NYC" : c);
  function flightLinks(it) {
    const d1 = it.dep, d2 = it.ret, s1 = d1.slice(2).replace(/-/g, ""), s2 = d2.slice(2).replace(/-/g, "");
    const q = encodeURIComponent(`Flights from TPE to ${gfCode(it.in)} on ${d1} through ${d2}`);
    return [
      ["Google Flights", `https://www.google.com/travel/flights?hl=zh-TW&curr=TWD&q=${q}`],
      ["KAYAK", `https://www.kayak.com/flights/TPE-${gfCode(it.in)}/${d1}/${d2}?sort=price_a`],
      ["Skyscanner", `https://www.skyscanner.com.tw/transport/flights/tpe/${skyCode(it.in)}/${s1}/${s2}/`],
    ];
  }
  function gameChip(d) {
    const g = byDate[d], t = times(g);
    return `<span class="gchip ${g.home ? "home" : ""}"><b>${mdw(t.local)} ${matchup(g)}</b><small>${A[g.venue].city} ${hm(t.local)}（${TZ_NAME[t.tz]}）・台灣 ${mdw(t.tw)} ${hm(t.tw)}</small></span>`;
  }
  function card(it, i) {
    const c = it.c, perGame = c.totalUSD / it.games.length;
    const basis = it.flight.basis === "exact" ? '<span class="pill exact">日期吻合</span>' : '<span class="pill typ">參考價</span>';
    const b2b = it.games.filter((d, k) => k > 0 && diffDays(it.games[k - 1], d) === 1);
    const hotelLines = it.hotels.map(([cKey, n]) => {
      const h = window.HOTEL[cKey];
      return `<li>${n} 晚 × ${fmt(ntd(h.usd))}／間 ${h.src === "est" ? '<span class="pill est">暫估</span>' : ""}<br><span class="muted">${esc(h.note)}</span></li>`;
    }).join("");
    const trLines = it.transport.map(([d, u, s]) => `<li>${esc(d)}：${fmt(ntd(u))} ${s === "est" ? '<span class="pill est">暫估</span>' : ""}</li>`).join("");
    const tix = it.games.map((d) => { const g = byDate[d]; return `<a href="${ticketUrl(g)}" target="_blank" rel="noopener">${md(pd(d))} ${matchup(g)} 官方票</a>`; }).join("");
    return `<li class="card ${i === 0 ? "r1" : ""}" id="it-${it.id}">
      <div class="card-top"><div class="rank" aria-label="第 ${i + 1} 名">${i + 1}</div>
        <div><h3>${esc(it.name)}</h3><p class="sub">${esc(it.sub)}</p></div></div>
      <div class="tags">${basis}${it.flight.stops === 0 ? '<span class="pill gold">直飛</span>' : '<span class="pill pur">' + stopsText(it.flight.stops) + "</span>"}${it.tags.map((t) => `<span class="pill pur">${esc(t)}</span>`).join("")}${it.est ? '<span class="pill est">含暫估</span>' : ""}</div>
      <div class="stats">
        <div class="stat"><p class="k">來回機票</p><p class="v gold">${fmt(ntd(it.flight.usd))}</p></div>
        <div class="stat"><p class="k">LeBron 場數</p><p class="v">${it.games.length} 場</p></div>
        <div class="stat"><p class="k">每人總旅費</p><p class="v">${fmt(ntd(c.totalUSD))}</p></div>
      </div>
      <div class="meta">
        <div class="row">${ICON.plane}<span>${esc(it.gw)}・${esc(it.flight.airline)}・${stopsText(it.flight.stops)}</span></div>
        <div class="row">${ICON.cal}<span>${mdw(pd(it.dep))} 出發 → ${mdw(pd(it.ret))} 回程・共 ${it.days} 天（含飛行）</span></div>
        <div class="row">${ICON.seat}<span>每場平均成本 ${fmt(ntd(perGame))}・球票起價合計 ${fmt(ntd(c.tickets))}</span></div>
      </div>
      <div class="game-chips">${it.games.map(gameChip).join("")}</div>
      <details><summary>每日安排・費用明細・購買連結</summary><div class="dbody">
        <h4>行程安排</h4><ol>${it.plan.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>
        ${b2b.length ? `<div class="warnline">背靠背提醒：${b2b.map((d) => md(pd(d))).join("、")} 與前一天連續出賽，42 歲的 LeBron 可能輪休其中一場。</div>` : ""}
        <h4>機票</h4><p>${esc(it.flight.note)}：US$${it.flight.usd.toLocaleString()} ≈ ${fmt(ntd(it.flight.usd))}</p>
        <h4>住宿（每人 ${SHARE} 人一間分攤）</h4><ul>${hotelLines}</ul>
        ${trLines ? `<h4>跨城交通</h4><ul>${trLines}</ul>` : ""}
        <h4>每人費用小計</h4><ul>
          <li>機票 ${fmt(ntd(it.flight.usd))}</li><li>住宿 ${fmt(ntd(c.hotelRoom / SHARE))}（${c.nights} 晚）</li>
          <li>球票起價 ${fmt(ntd(c.tickets))}</li><li>跨城交通 ${fmt(ntd(c.transport))}</li>
          <li>餐費＋市區交通 ${fmt(ntd(c.meals + c.local))}（${c.daysUS} 天，預設估值）</li></ul>
        <h4>查機票</h4><div class="links">${flightLinks(it).map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n} ↗</a>`).join("")}</div>
        <h4>買球票</h4><div class="links">${tix}</div>
        <div class="links"><a href="#map" data-map="${it.id}">在地圖上看路線</a><a href="#calc" data-calc="${it.id}">帶入旅費試算</a></div>
      </div></details>
    </li>`;
  }
  function renderCards() {
    const list = IT.filter((it) =>
      (state.stop === "all" || (state.stop === "direct" ? it.flight.stops === 0 : it.flight.stops > 0)) &&
      it.days <= state.days && ntd(it.flight.usd) <= state.budget);
    const key = { flight: (x) => x.flight.usd, total: (x) => x.c.totalUSD, pergame: (x) => x.c.totalUSD / x.games.length, games: (x) => -x.games.length }[state.sort];
    list.sort((a, b) => key(a) - key(b) || a.flight.usd - b.flight.usd);
    $("#cards").innerHTML = list.length ? list.map(card).join("") : '<li class="empty">沒有符合條件的行程，放寬天數或預算試試。</li>';
    $("#count").textContent = `共 ${list.length} / ${IT.length} 組行程符合條件`;
    $("#daysOut").textContent = `≤ ${state.days} 天`;
    $("#budgetOut").textContent = state.budget >= 40000 ? "不限" : `≤ ${fmt(state.budget)}`;
  }
  function bindFilters() {
    $$(".seg-btn").forEach((b) => b.addEventListener("click", () => {
      $$(".seg-btn").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); });
      state.stop = b.dataset.stop; renderCards();
    }));
    $("#days").addEventListener("input", (e) => { state.days = +e.target.value; renderCards(); });
    $("#budget").addEventListener("input", (e) => { state.budget = +e.target.value; renderCards(); });
    $("#sort").addEventListener("change", (e) => { state.sort = e.target.value; renderCards(); });
    document.addEventListener("click", (e) => {
      const m = e.target.closest("[data-map]"), c = e.target.closest("[data-calc]");
      if (m) showRoute(m.dataset.map);
      if (c) { $("#cItin").value = c.dataset.calc; fillCalc(); }
    });
  }

  /* ---------- 機票表 ---------- */
  function renderFares() {
    const rows = window.FARES.map((f) => `<tr>
      <td data-l="城市">${esc(f.city)} <span class="muted">${f.code}</span></td>
      <td data-l="最低來回" class="num"><span class="big">${fmt(ntd(f.low))}</span></td>
      <td data-l="說明">${esc(f.lowNote)}</td>
      <td data-l="典型價" class="num">${f.typ.split("–").map((x) => fmt(ntd(+x.replace(/,/g, "")))).join("–")}</td>
      <td data-l="直飛">${f.nonstop ? `有・最低 ${fmt(ntd(f.nonstopLow))}<br><span class="muted">${f.dur}</span>` : "無直飛"}</td>
      <td data-l="便宜轉機">${esc(f.via)}</td>
      <td data-l="來源"><a href="${f.url}" target="_blank" rel="noopener">KAYAK ↗</a></td></tr>`).join("");
    $("#fareTable").innerHTML = `<thead><tr><th>城市</th><th>最低來回</th><th>說明</th><th>典型價區間</th><th>直飛</th><th>便宜轉機點</th><th>來源</th></tr></thead><tbody>${rows}</tbody>`;
  }

  /* ---------- 日曆 ---------- */
  function renderCalendar() {
    const months = [[2027, 1], [2027, 2], [2027, 3], [2027, 4]];
    $("#months").innerHTML = months.map(([y, m]) => {
      const first = new Date(Date.UTC(y, m - 1, 1)), n = new Date(Date.UTC(y, m, 0)).getUTCDate();
      let cells = "";
      for (let i = 0; i < first.getUTCDay(); i++) cells += "<span></span>";
      for (let d = 1; d <= n; d++) {
        const key = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`, g = byDate[key];
        cells += g
          ? `<button class="day g ${g.home ? "home" : "away"} ${g.b2b ? "b2b" : ""}" data-date="${key}" aria-label="${m}月${d}日 ${matchup(g)}">${d}<span class="ab">${g.home ? "vs" : "@"}${g.opp}</span></button>`
          : `<span class="day">${d}</span>`;
      }
      return `<div class="month"><h3>${m} 月 <span class="muted" style="font-size:16px">${y}</span></h3><div class="dow">${WD.map((w) => `<span>${w}</span>`).join("")}</div><div class="days">${cells}</div></div>`;
    }).join("");
    $("#months").addEventListener("click", (e) => { const b = e.target.closest(".day.g"); if (b) showGame(b.dataset.date); });
    $("#gamesTable").innerHTML = `<thead><tr><th>美國當地</th><th>台灣時間</th><th>對戰</th><th>城市・球館</th><th>起價</th></tr></thead><tbody>${G.map((g) => {
      const t = times(g);
      return `<tr><td class="num">${mdw(t.local)} ${hm(t.local)} <span class="muted">${TZ_NAME[t.tz]}</span>${g.b2b ? ' <span class="pill typ">背靠背</span>' : ""}</td><td class="num">${mdw(t.tw)} ${hm(t.tw)}</td><td>${matchup(g)} ${g.home ? '<span class="pill gold">主場</span>' : ""}</td><td>${A[g.venue].city}・${A[g.venue].arena}</td><td class="num">${fmt(ntd(tixMin(g)))}</td></tr>`;
    }).join("")}</tbody>`;
  }
  function showGame(date) {
    const g = byDate[date], t = times(g), a = A[g.venue];
    $$(".day.g").forEach((b) => b.classList.toggle("sel", b.dataset.date === date));
    const inIt = IT.filter((it) => it.games.includes(date));
    $("#gameDetail").innerHTML = `<div class="gd">
      <p class="eyebrow">${g.home ? "HOME GAME" : "AWAY GAME"}</p>
      <h3>${matchup(g)} ${g.home ? '<span class="pill gold">76 人主場</span>' : '<span class="pill pur">客場</span>'} ${g.b2b ? '<span class="pill typ">背靠背・輪休風險</span>' : ""}</h3>
      <p class="muted" style="margin:0">${a.city}・${a.arena}</p>
      <div class="times">
        <div class="t"><p class="k">美國當地時間（${TZ_NAME[t.tz]}${t.dst ? "・夏令" : ""}）</p><p class="v">${mdw(t.local)} ${hm(t.local)}</p></div>
        <div class="t"><p class="k">台灣時間</p><p class="v">${mdw(t.tw)} ${hm(t.tw)}</p></div>
      </div>
      <p style="margin:0 0 6px">球票起價：Vivid Seats ${fmt(ntd(g.vivid))}・TickPick ${fmt(ntd(g.tp))}</p>
      <p class="small muted" style="margin:0 0 8px">${inIt.length ? "包含這場的行程：" + inIt.map((x) => `<a href="#it-${x.id}">${esc(x.name)}</a>`).join("、") : "目前推薦行程沒有包含這場，可以自己排。"}</p>
      <div class="links"><a href="${ticketUrl(g)}" target="_blank" rel="noopener">官方購票 ↗</a><a href="https://www.vividseats.com/philadelphia-76ers-tickets--sports-nba-basketball/performer/668" target="_blank" rel="noopener">Vivid Seats ↗</a></div>
    </div>`;
  }

  /* ---------- 地圖 ---------- */
  let map, layer;
  function pt(code, idx) {
    if (code === "PHI" || (A[code] && !window.AIRPORTS[code])) { const a = A[code]; return { lat: a.lat, lng: a.lng, label: `${a.city}・${a.arena}`, kind: code === "PHI" ? "home" : "away" }; }
    const p = window.AIRPORTS[code]; return { lat: p.lat, lng: p.lng, label: `${p.name} 機場`, kind: "air" };
  }
  function initMap() {
    if (!window.L) { $("#leaflet").innerHTML = '<p class="empty">地圖載入失敗，請重新整理。</p>'; return; }
    map = L.map("leaflet", { scrollWheelZoom: false, tap: true, zoomSnap: 0.25 }).setView([39, -97], 3.5);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 12,
    }).addTo(map);
    Object.entries(A).forEach(([k, a]) => {
      if (k === "TOR") return;
      L.circleMarker([a.lat, a.lng], { radius: 4, color: k === "PHI" ? "#FDB927" : "#6B3FA0", weight: 1, fillOpacity: .5 }).addTo(map).bindPopup(`${a.city}<br>${a.arena}`);
    });
    $("#mapChips").innerHTML = IT.map((it) => `<button class="chip" role="tab" data-route="${it.id}">${esc(it.name)}</button>`).join("");
    $("#mapChips").addEventListener("click", (e) => { const b = e.target.closest(".chip"); if (b) showRoute(b.dataset.route, false); });
    showRoute(IT[0].id, false);
  }
  function showRoute(id, scroll = true) {
    if (!map) return;
    const it = IT.find((x) => x.id === id);
    $$("#mapChips .chip").forEach((b) => { const on = b.dataset.route === id; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    if (layer) layer.remove();
    layer = L.layerGroup().addTo(map);
    const pts = it.route.slice(1).map(pt);
    L.polyline(pts.map((p) => [p.lat, p.lng]), { color: "#FDB927", weight: 3, dashArray: "8 8", opacity: .95 }).addTo(layer);
    const seen = new Set();
    pts.forEach((p, i) => {
      const key = p.lat + "," + p.lng; if (seen.has(key)) return; seen.add(key);
      const html = p.kind === "air" ? '<div class="mk air"></div>' : `<div class="mk-num ${p.kind}">${i}</div>`;
      L.marker([p.lat, p.lng], { icon: L.divIcon({ html, className: "", iconSize: [26, 26], iconAnchor: [13, 13] }) }).addTo(layer).bindPopup(esc(p.label));
    });
    map.fitBounds(L.latLngBounds(pts.map((p) => [p.lat, p.lng])).pad(0.35), { maxZoom: 7 });
    $("#mapCaption").textContent = `${it.name}：台北桃園 ✈ ${it.route.slice(1).map((c) => (A[c] && c !== "PHI" && !window.AIRPORTS[c] ? A[c].city : c === "PHI" ? "費城" : window.AIRPORTS[c].name)).join(" → ")}`;
    if (scroll) setTimeout(() => map.invalidateSize(), 400);
  }

  /* ---------- 試算器 ---------- */
  const F = (id) => $("#" + id);
  function fillCalc() {
    const it = IT.find((x) => x.id === F("cItin").value), c = it.c;
    F("cFlight").value = ntd1(it.flight.usd);
    F("cNights").value = c.nights;
    F("cRoom").value = ntd1(c.hotelRoom / Math.max(1, c.nights));
    F("cGames").value = it.games.length;
    F("cTickets").value = ntd1(c.tickets);
    F("cTransport").value = ntd1(c.transport);
    F("cMeal").value = ntd1(MEAL_USD);
    F("cLocal").value = ntd1(LOCAL_USD);
    F("cDays").value = c.daysUS;
    calc();
  }
  function calc() {
    const v = (id) => Math.max(0, parseFloat(F(id).value) || 0);
    const games0 = IT.find((x) => x.id === F("cItin").value).games.length;
    const seat = v("cSeat") || 1, share = v("cShare") || 1;
    const tickets = v("cTickets") * seat * (games0 ? v("cGames") / games0 : 1);
    const parts = [
      ["機票", v("cFlight")], ["住宿", (v("cNights") * v("cRoom")) / share], ["球票", tickets],
      ["跨城交通", v("cTransport")], ["餐費", v("cMeal") * v("cDays")], ["市區交通", v("cLocal") * v("cDays")],
    ];
    const total = parts.reduce((s, p) => s + p[1], 0);
    F("cTotal").textContent = fmt(Math.round(total / 100) * 100);
    F("cBreak").innerHTML = parts.map(([k, n]) => `<li><span>${k}</span><b>${fmt(Math.round(n / 100) * 100)}</b></li><li style="border:0;padding:0;margin-top:-6px"><div class="bar" style="width:100%"><i style="width:${total ? (n / total) * 100 : 0}%"></i></div></li>`).join("");
  }
  function initCalc() {
    F("cItin").innerHTML = IT.map((it) => `<option value="${it.id}">${esc(it.name)}（${it.games.length} 場・${it.days} 天）</option>`).join("");
    F("cRate").value = rate;
    F("cItin").addEventListener("change", fillCalc);
    $("#calcForm").addEventListener("input", (e) => {
      if (e.target.id === "cRate") {
        const r = parseFloat(e.target.value); if (r >= 20 && r <= 45) { rate = r; renderKPIs(); renderCards(); renderFares(); fillCalc(); }
        return;
      }
      if (e.target.id !== "cItin") calc();
    });
    fillCalc();
  }

  /* ---------- 來源 & 動態 ---------- */
  function renderSources() {
    $("#sourceList").innerHTML = window.SOURCES.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join("") + `<li>地圖：© OpenStreetMap contributors（ODbL）</li>`;
  }
  function reveal() {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.08 });
    $$(".sec").forEach((s) => { s.classList.add("reveal"); io.observe(s); });
  }

  const only = new URLSearchParams(location.search).get("only");
  if (only) document.querySelectorAll(".hero,.sec").forEach((el) => { if (el.id !== only) el.style.display = "none"; });
  renderKPIs(); renderCards(); bindFilters(); renderFares(); renderCalendar(); renderSources(); initCalc(); reveal();
  showGame("2027-03-04");
  initMap();
})();
