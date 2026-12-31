'use strict';
/* ===== 原著玩法：掌天瓶催熟、噬金蟲群 =====
   名詞取自《凡人修仙傳》（忘語）；數值與規則為本作設計。 */
const FR = (() => {
  const DROP_T = 8 * 3600e3, DROP_MAX = 3;            // 掌天瓶：每 8 小時凝一滴綠液，最多存 3 滴
  const ORE_FOOD = { o1: 2, o2: 8, o3: 30, o4: 100, o5: 360 }; // 噬金蟲：每塊礦可繁衍的蟲數
  const BUG_ST = 13;                                   // 築基後得蟲卵
  const ensure = () => {
    if (!S.fr) S.fr = { drops: 1, bt: G.now(), bug: null };
    const f = S.fr, now = G.now();
    if (f.drops >= DROP_MAX) f.bt = now;
    else while (now - f.bt >= DROP_T && f.drops < DROP_MAX) { f.bt += DROP_T; f.drops++; if (!G.sim) UI.toast('掌天瓶凝出一滴綠液'); }
    if (f.drops >= DROP_MAX) f.bt = now;
    if (!f.bug && S.st >= BUG_ST) { f.bug = { n: 12, lv: 1 }; if (!G.sim) { log('你在洞府角落發現一窩金色蟲卵，破殼而出的竟是噬金蟲——專噬金鐵，繁衍極快。', 'up'); UI.toast('獲得噬金蟲'); } }
    return f;
  };
  const cap = b => 100 * b.lv;
  const bugDps = () => { const f = S.fr, b = f && f.bug; if (!b || b.n <= 0) return 0; return F.stats().atk * .005 * b.n ** .6 * (1 + .25 * (b.lv - 1)); };
  const evoCost = lv => ({ items: { ['c' + Math.min(9, lv + 1)]: 3, blood: 2 }, ls: Math.round(200 * 2.6 ** lv) });
  const api = {
    ensure, bugDps, cap, evoCost, ORE_FOOD,
    nextDrop() { const f = ensure(); return f.drops >= DROP_MAX ? 0 : (DROP_T - (G.now() - f.bt)) / 1000; },
    ripen(i) {
      const f = ensure(), p = S.plots[i]; if (!p || !p.sd) return;
      if ((G.now() - p.t0) / 1000 >= p.dur) return toast('已經成熟了');
      if (f.drops < 1) return toast('瓶中沒有綠液');
      f.drops--; p.t0 = G.now() - p.dur * 1000 - 1; log('滴下一滴綠液，' + D.IT['h' + D.IT[p.sd].g].n + '頃刻成熟。', 'up');
    },
    age(g) {
      const f = ensure(); g = +g; if (g < 1 || g > 8) return;
      if (f.drops < 1) return toast('瓶中沒有綠液');
      if (!Inv.take({ ['h' + g]: 3 })) return toast('需要 3 株' + D.IT['h' + g].n);
      f.drops--; Inv.add('h' + (g + 1), 1, '掌天瓶'); log('以綠液催生年份：3 株' + D.IT['h' + g].n + '化為 1 株' + D.IT['h' + (g + 1)].n + '。', 'up');
    },
    feed(id, all) {
      const b = ensure().bug; if (!b || !ORE_FOOD[id]) return;
      let fed = 0;
      while (Inv.n(id) > 0 && b.n < cap(b) && (all || fed < 1)) { Inv.take({ [id]: 1 }); b.n = Math.min(cap(b), b.n + ORE_FOOD[id]); fed++; }
      if (!fed) return toast(b.n >= cap(b) ? '蟲群已滿，需先蛻變' : '沒有' + D.IT[id].n);
      if (!G.sim) log('噬金蟲啃食' + D.IT[id].n + ' ×' + fed + '，蟲群增至 ' + b.n + ' 隻。');
    },
    evolve() {
      const b = ensure().bug; if (!b || b.lv >= 9) return; const c = evoCost(b.lv);
      if (b.n < cap(b)) return toast('蟲群需滿 ' + cap(b) + ' 隻');
      if (S.ls < c.ls || !Inv.has(c.items)) return toast('材料不足');
      spendLs(c.ls, '噬金蟲蛻變'); Inv.take(c.items); b.lv++; log('噬金蟲群蛻變為' + D.PIN[b.lv - 1] + '，甲殼泛起金芒。', 'up');
    },
    caveCard() {
      const f = ensure(), nd = api.nextDrop();
      const growing = S.plots.map((p, i) => p.sd && (G.now() - p.t0) / 1000 < p.dur ? `<button class="sm" data-a="ztRipen" data-x="${i}" ${f.drops ? '' : 'disabled'}>催熟藥田 ${i + 1}</button>` : '').join('');
      const ages = [1, 2, 3, 4, 5, 6, 7, 8].filter(g => Inv.n('h' + g) >= 3).map(g => `<button class="sm" data-a="ztAge" data-x="${g}" ${f.drops ? '' : 'disabled'}>3 ${D.IT['h' + g].n} → 1 ${D.IT['h' + (g + 1)].n}</button>`).join('');
      return `<h2>掌天瓶 ${UI.q('zt')}</h2><div class="card"><div class="hd"><b>${UI.img('zt')}綠液 ${'●'.repeat(f.drops)}${'○'.repeat(DROP_MAX - f.drops)}</b><span class="mute">${nd ? U.t(nd) + ' 後凝出下一滴' : '瓶已滿'}</span></div>
        <span class="mute">一滴綠液可讓一塊藥田立刻成熟，或把三株靈草催生成一株高一品的老藥。</span>
        <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${growing || ''}${ages || ''}${growing || ages ? '' : '<span class="mute">目前沒有生長中的藥田，也沒有成組的靈草。</span>'}</div></div>`;
    },
    petCard() {
      const b = ensure().bug;
      if (!b) return `<h2>噬金蟲 ${UI.q('bug')}</h2><div class="card" style="opacity:.6"><b>？？？</b><span class="mute">築基之後，或許會有奇遇。</span></div>`;
      const c = evoCost(b.lv), full = b.n >= cap(b);
      const ores = Object.keys(ORE_FOOD).filter(id => Inv.n(id) > 0).map(id => `<button class="sm" data-a="bugFeed" data-x="${id}" ${full ? 'disabled' : ''}>餵${D.IT[id].n}（${Inv.n(id)}）+${ORE_FOOD[id]}</button>`).join('');
      return `<h2>噬金蟲 ${UI.q('bug')}</h2><div class="card"><div class="hd"><b>${UI.img('bug')}${D.PIN[b.lv - 1]}噬金蟲群</b><span class="chip">${b.n} / ${cap(b)} 隻</span></div>
        <div class="prog" style="width:100%"><i style="width:${b.n / cap(b) * 100}%;background:linear-gradient(90deg,#b8862a,#f4cd6e)"></i></div>
        <span class="mute">戰鬥中自動撲咬妖獸，每秒約 ${U.f(bugDps())} 傷害。以礦石餵養繁衍；蟲群滿額後可蛻變升品。</span>
        <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${ores || '<span class="mute">行囊裡沒有礦石。</span>'}</div>
        ${b.lv < 9 ? `<div class="row" style="margin-top:6px">${UI.need(c.items)} <span class="it ${S.ls >= c.ls ? '' : 'bad'}">靈石 ${U.f(c.ls)}</span>${UI.btn('bugEvo', '', '蛻變', 'gold sm', !full)}</div>` : '<span class="mute">已至九品，蟲群無可再進。</span>'}</div>`;
    },
  };
  return api;
})();

/* ---------- 接入 ---------- */
D.HELP.zt = '掌天瓶每 8 小時（離線亦計）凝出一滴綠液，最多存 3 滴。一滴可讓生長中的藥田立刻成熟，或把 3 株靈草催生為 1 株高一品的靈草。高品靈草是破境丹的主料，善用綠液可大幅縮短卡關。';
D.HELP.bug = '築基後獲得噬金蟲。蟲群在即時戰鬥中每 0.7 秒撲咬最近的妖獸，回合戰中每回合撲咬一次。傷害隨隻數與品階成長。以礦石餵養：精鐵 +2、玄鐵 +8、庚精 +30、金雷竹 +100、元磁神石 +360 隻。蟲數上限為品階 × 100，滿額後以妖丹、精血與靈石蛻變升品（最高九品）。';
D.ACH.push(['掌天', '使用掌天瓶綠液', () => S.stat.zt >= 1], ['蟲群', '噬金蟲群達到五品', () => S.fr && S.fr.bug && S.fr.bug.lv >= 5]);
{
  const pc = UI.P.cave; UI.P.cave = () => FR.caveCard() + pc();
  const pp = UI.P.pet; UI.P.pet = () => FR.petCard() + pp();
  const act = UI.act;
  UI.act = function (a, x, el) {
    if (a === 'ztRipen' || a === 'ztAge') { const d = FR.ensure().drops; a === 'ztRipen' ? FR.ripen(+x) : FR.age(x); if (FR.ensure().drops < d) S.stat.zt = (S.stat.zt || 0) + 1; UI.render(); return; }
    if (a === 'bugFeed') { FR.feed(x, true); UI.render(); return; }
    if (a === 'bugEvo') { FR.evolve(); UI.render(); return; }
    return act.call(UI, a, x, el);
  };
  const tick = G.tick; G.tick = function (dt) { tick(dt); FR.ensure(); };
  /* 即時戰鬥：蟲群撲咬 */
  const upd = Bat.updRT; Bat.updRT = function (dt) {
    upd.call(Bat, dt); const B = this.B; if (!B || B.kind !== 'rt' || B.over) return;
    const d = FR.bugDps(); if (!d) return;
    B.bugT = (B.bugT || 0) + dt; if (B.bugT < .7) return; B.bugT = 0;
    const f = this.nearest(B, B.h.x, B.h.y, 420); if (!f) return;
    B.bugTgt = f.id; this.hitFoe(B, f, d * .7);
  };
  const dtp = Bat.drawTP; Bat.drawTP = function (g, W, H) {
    dtp.call(Bat, g, W, H); const B = this.B, b = S.fr && S.fr.bug; if (!B || B.kind !== 'rt' || !b) return;
    const f = B.foes.find(x => x.id === B.bugTgt && !x.dead), [hx, hy] = this.w2s(B.h.x, B.h.y), t = this.T || 0, z = this.cam.z;
    const [tx, ty] = f ? this.w2s(f.x, f.y) : [hx, hy - 30 * z], n = Math.min(26, 6 + Math.round(b.n ** .5));
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const k = f ? (t * .8 + i / n) % 1 : 0, a = t * 6 + i * 2.4, r = (f ? 10 : 26) * z * (.5 + (i % 3) * .3);
      const x = hx + (tx - hx) * k + Math.cos(a) * r, y = hy - 34 * z + (ty - 20 * z - (hy - 34 * z)) * k + Math.sin(a * 1.3) * r * .6;
      g.fillStyle = `rgba(244,205,110,${.55 + .4 * Math.sin(a)})`; g.beginPath(); g.arc(x, y, (2.4 + b.lv * .2) * z, 0, 7); g.fill(); g.fillStyle = "rgba(255,240,190,.35)"; g.beginPath(); g.arc(x, y, (5 + b.lv * .3) * z, 0, 7); g.fill();
    }
    g.restore();
  };
  const dfp = Bat.drawFP; Bat.drawFP = function (g, W, H) { // 第一人稱：蟲群自身側湧向前方
    dfp.call(Bat, g, W, H); const B = this.B, b = S.fr && S.fr.bug; if (!B || B.kind !== 'rt' || !b) return;
    const t = performance.now() / 1000, n = Math.min(30, 8 + Math.round(b.n ** .5)), hit = B.foes.some(x => x.id === B.bugTgt && !x.dead);
    const ox = W * .22, oy = H * .9, tx = W * .5, ty = H * .55;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const k = hit ? (t * .7 + i / n) % 1 : 0, a = t * 5 + i * 2.4, r = Math.min(W, H) * (hit ? .02 : .05) * (.5 + (i % 3) * .3), sz = Math.min(W, H) * .006 * (1.6 - k * .8) * (1 + b.lv * .08);
      const x = ox + (tx - ox) * k + Math.cos(a) * r, y = oy + (ty - oy) * k + Math.sin(a * 1.3) * r * .6;
      g.fillStyle = `rgba(244,205,110,${.55 + .4 * Math.sin(a)})`; g.beginPath(); g.arc(x, y, sz, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,190,.3)'; g.beginPath(); g.arc(x, y, sz * 2.2, 0, 7); g.fill();
    }
    g.restore();
  };
  /* 回合戰：每回合撲咬一次 */
  const foe = Bat.tbFoe; Bat.tbFoe = function () {
    const B = this.B; if (B && B.kind === 'tb' && !B.over && B.f.hp > 0) {
      const d = FR.bugDps() * 1.2;
      if (d > 0) { B.f.hp -= d; B.lines.unshift('噬金蟲撲咬：' + U.f(d)); if (B.f.hp <= 0) { B.f.hp = 0; return this.tbEnd(true); } }
    }
    return foe.call(this);
  };
  /* 平衡模擬：同樣計入蟲群與綠液 */
  const sd = Sim.dps; Sim.dps = function (st) { return sd.call(Sim, st) + FR.bugDps(); };
  const sm = Sim.manage; Sim.manage = function () {
    sm.call(Sim); const f = FR.ensure();
    S.plots.forEach((p, i) => { if (f.drops > 1 && p.sd && (G.now() - p.t0) / 1000 < p.dur) FR.ripen(i); });
    for (let g = 8; g >= 1 && f.drops > 0; g--) if (Inv.n('h' + g) >= 9) FR.age(g);
    if (f.bug) { for (const id of ['o5', 'o4', 'o3', 'o2', 'o1']) { const keep = 12; while (Inv.n(id) > keep && f.bug.n < FR.cap(f.bug)) { Inv.take({ [id]: 1 }); f.bug.n = Math.min(FR.cap(f.bug), f.bug.n + FR.ORE_FOOD[id]); } } const c = FR.evoCost(f.bug.lv); if (f.bug.lv < 9 && f.bug.n >= FR.cap(f.bug) && S.ls > c.ls * 2 && Inv.has(c.items)) FR.evolve(); }
  };
}

/* ===== 虛天殿爬塔、亂星海獵妖榜、新手引導 ===== */
const XT = (() => {
  const TOWER_ST = 17, HUNT_ST = 13;
  const T = () => { if (!S.fr.tower) S.fr.tower = { best: 0 }; return S.fr.tower; };
  const foeOf = fl => {
    const eff = 15 + fl * .7, boss = fl % 10 === 0;
    const kinds = [['古修傀儡', 'golem'], ['魔化修士', 'demon'], ['墨蛟', 'snake'], ['血玉蜘蛛', 'spider']], [n, kind] = boss ? ['守殿傀儡', 'golem'] : kinds[fl % 4];
    return { name: '虛天殿第 ' + fl + ' 層・' + n, kind, boss, hp: 50 * 1.27 ** eff * (boss ? 6.5 : 4.5), atk: 4.5 * 1.27 ** eff * (boss ? 2.2 : 1.9) };
  };
  const reward = fl => {
    const g = Math.min(9, 2 + Math.floor(fl / 6)), it = { ['c' + g]: 1 + (fl % 5 === 0 ? 2 : 0) };
    if (fl % 10 === 0) { const m = Math.min(8, F.mi() + 1); it[D.MAJ[m].pill] = 1; }
    return { ls: Math.round(60 * 1.22 ** fl), it };
  };
  const huntGen = () => {
    const d = U.day(G.now()), h = S.fr.hunt; if (h && h.day === d) return h;
    const r = Sys.huntReg(), list = D.REG[r].beasts.slice().sort(() => U.r() - .5).map((kind, i) => ({ r, kind, need: 25 + i * 10 + U.ri(0, 10), got: 0, done: 0 }));
    return (S.fr.hunt = { day: d, list });
  };
  const huntRw = q => ({ ls: Math.round(45 * 1.35 ** q.r * q.need / 10), it: { ['c' + Math.min(9, q.r + 2)]: 2, p_detox: 1 }, con: 20 + q.r * 5 });
  const api = {
    foeOf, reward,
    climb() {
      if (S.st < TOWER_ST) return toast('結丹之後方可進入虛天殿');
      if (Bat.fighting()) return toast('戰鬥中');
      const t = T(), start = t.best; let fl = t.best + 1; const got = { ls: 0, it: {} };
      const next = () => {
        const o = foeOf(fl);
        Bat.startTB({ name: o.name, kind: o.kind, hp: o.hp, atk: o.atk, scale: o.boss ? 2.2 : 1.6, boss: o.boss ? 1 : 0, onEnd: win => {
          if (win) {
            const rw = reward(fl); t.best = fl; gainLs(rw.ls, '虛天殿'); got.ls += rw.ls;
            for (const [k, n] of Object.entries(rw.it)) { Inv.add(k, n, '虛天殿'); got.it[k] = (got.it[k] || 0) + n; }
            log('攻破虛天殿第 ' + fl + ' 層。', 'up'); fl++; UI.toast('攻破第 ' + (fl - 1) + ' 層，繼續向上'); setTimeout(next, 900); return;
          }
          log('止步虛天殿第 ' + fl + ' 層。' + (t.best > start ? '本次攻破 ' + (t.best - start) + ' 層。' : ''), t.best > start ? 'up' : 'bad');
          UI.summary({ title: '虛天殿', rows: [['本次', t.best > start ? '第 ' + (start + 1) + '～' + t.best + ' 層' : '未能攻破新層'], ['最高', '第 ' + t.best + ' 層'], ['靈石', U.f(got.ls)]], items: Object.entries(got.it) });
        } });
      };
      next();
    },
    hunt: huntGen,
    onKill(r, kind) { // 同秘境看品種；更高階秘境的任何妖獸都算數
      if (!S.fr || S.st < HUNT_ST) return; const h = huntGen();
      for (const q of h.list) if (!q.done && q.got < q.need && (q.r < r || (q.r === r && q.kind === kind))) { q.got++; if (q.got === q.need && !G.sim) UI.toast('獵妖榜：' + D.BEAST[q.kind].n + ' 已達成'); }
    },
    claim(i) {
      const q = huntGen().list[i]; if (!q || q.done || q.got < q.need) return; q.done = 1; const rw = huntRw(q);
      gainLs(rw.ls, '獵妖榜'); for (const [k, n] of Object.entries(rw.it)) Inv.add(k, n, '獵妖榜'); S.sect.con += rw.con;
      log('交付獵妖榜：' + D.BEAST[q.kind].n + ' ×' + q.need + '，得靈石 ' + U.f(rw.ls) + '、貢獻 ' + rw.con + '。', 'up');
    },
    realmCard() {
      FR.ensure(); const t = T(), o = foeOf(t.best + 1), rw = reward(t.best + 1);
      const tower = S.st < TOWER_ST ? `<div class="card" style="opacity:.6"><b>虛天殿</b><span class="mute">結丹之後開啟。</span></div>`
        : `<div class="card"><div class="hd"><b>虛天殿</b><span class="chip">最高第 ${t.best} 層</span></div><span class="mute">下一層：${U.esc(o.name)}（氣血 ${U.f(o.hp)}）。首次攻破得靈石 ${U.f(rw.ls)}、${Object.entries(rw.it).map(([k, n]) => D.IT[k].n + ' ×' + n).join('、')}。連勝會自動往上闖。</span>${UI.btn('xtClimb', '', '闖殿', 'gold sm', Bat.active())}</div>`;
      let hunt = `<div class="card" style="opacity:.6"><b>亂星海獵妖榜</b><span class="mute">築基之後開啟。</span></div>`;
      if (S.st >= HUNT_ST) { const h = huntGen(); hunt = `<div class="card"><div class="hd"><b>亂星海獵妖榜</b><span class="mute">每日刷新</span></div><span class="mute">懸賞都在你掛機的秘境，離線斬妖也計入；到更高階的秘境斬任何妖獸同樣算數。</span>${h.list.map((q, i) => { const rw = huntRw(q); return `<div class="row" style="justify-content:space-between;gap:6px;margin:4px 0"><span>${D.REG[q.r].n}・${D.BEAST[q.kind].n} <b>${Math.min(q.got, q.need)}/${q.need}</b><br><span class="mute" style="font-size:12px">靈石 ${U.f(rw.ls)}、${D.IT['c' + Math.min(9, q.r + 2)].n} ×2、化毒丹 ×1、貢獻 ${rw.con}</span></span>${q.done ? '<span class="mute">已交付</span>' : UI.btn('huntClaim', i, '交付', 'sm', q.got < q.need)}</div>`; }).join('')}</div>`; }
      return `<h2>虛天殿・獵妖榜 ${UI.q('xt')}</h2><div class="grid">${tower}${hunt}</div>`;
    },
    /* 新手引導 */
    steps() { return [
      ['打坐修煉', '修為會自動累積，看頂部的修為條。', () => S.exp > 0 || S.st > 0, 'cult'],
      ['衝擊瓶頸突破', '修為滿了就到「修煉」分頁衝擊瓶頸。', () => S.st >= 1, 'cult'],
      ['進入秘境', '到「秘境」分頁選彩霞山，斬妖得靈石與材料。', () => S.stat.kills >= 1, 'realm'],
      ['播種靈草', '到「洞府」分頁在藥田播下種子。', () => S.stat.harvest >= 1 || S.plots.some(p => p.sd), 'cave'],
      ['煉第一爐丹', '到「百藝」分頁煉製回春丹。', () => S.stat.craft >= 1, 'craft'],
      ['參悟功法', '到「功法」分頁用悟道點參悟長春功。', () => Object.values(S.tech).some(v => v > 0), 'dao'],
      ['宗門任務', '到「宗門」分頁完成任務、領取貢獻。', () => S.sect.con > 0, 'sect'],
    ]; },
    guideCard() {
      if (S.guideOff || S.st >= 13) return ''; const st = api.steps(), done = st.filter(s => s[2]()).length;
      if (done === st.length) { S.guideOff = 1; log('新手引導完成，修行之路由此展開。', 'up'); return ''; }
      const cur = st.find(s => !s[2]());
      return `<div class="card" style="border-color:var(--gold)"><div class="hd"><b>入門指引 ${done}/${st.length}</b><button class="ghost sm" data-a="guideOff">隱藏</button></div>
        <div class="row" style="flex-wrap:wrap;gap:4px;margin:4px 0">${st.map(s => `<span class="chip" style="${s[2]() ? 'opacity:.5;text-decoration:line-through' : s === cur ? 'border-color:var(--gold)' : ''}">${s[0]}</span>`).join('')}</div>
        <span>下一步：<b>${cur[0]}</b>　<span class="mute">${cur[1]}</span></span> ${cur[3] !== UI.tab ? UI.btn('tab', cur[3], '前往', 'gold sm') : ''}</div>`;
    },
  };
  return api;
})();
D.HELP.xt = '虛天殿：結丹後開啟的爬塔。每層是一場回合戰，敵人強度固定逐層提升，連勝會自動往上闖，敗了就停下。首次攻破某層才有獎勵；每 5 層多給妖丹，每 10 層是守殿傀儡，攻破可得下一境界的破境丹。\n亂星海獵妖榜：築基後開啟，每日三張懸賞，都是你目前掛機秘境裡的妖獸，離線斬妖也計入；換到更高階的秘境，斬任何妖獸都算數。達標後交付領取靈石、妖丹、化毒丹與宗門貢獻。';
D.ACH.push(['虛天殿', '攻破虛天殿第 10 層', () => S.fr && S.fr.tower && S.fr.tower.best >= 10], ['殿頂', '攻破虛天殿第 50 層', () => S.fr && S.fr.tower && S.fr.tower.best >= 50]);
{
  const pr = UI.P.realm; UI.P.realm = () => XT.realmCard() + pr();
  const pc = UI.P.cult; UI.P.cult = () => XT.guideCard() + pc();
  const act = UI.act;
  UI.act = function (a, x, el) {
    if (a === 'xtClimb') { XT.climb(); return; }
    if (a === 'huntClaim') { XT.claim(+x); UI.render(); return; }
    if (a === 'guideOff') { S.guideOff = 1; UI.render(); return; }
    return act.call(UI, a, x, el);
  };
  const kl = Sys.killLoot; Sys.killLoot = function (r, d, elite, kind, bag) { const o = kl.call(Sys, r, d, elite, kind, bag); XT.onKill(r, kind); return o; }; // 離線斬妖同樣計入
}
/* 平衡模擬：每天闖一次虛天殿（以回合數估勝負）、交付全部獵妖榜（取上限，偏樂觀） */
{
  const sm = Sim.manage; Sim.manage = function () {
    sm.call(Sim); if (!S.fr) return; const d = U.day(G.now());
    if (S.st >= 13) { const h = XT.hunt(); h.list.forEach((q, i) => { if (!q.done) { q.got = q.need; XT.claim(i); } }); }
    if (S.st >= 17 && S.fr.simTower !== d) {
      S.fr.simTower = d; const st = F.stats(), t = S.fr.tower || (S.fr.tower = { best: 0 });
      for (let k = 0; k < 60; k++) {
        const fl = t.best + 1, o = XT.foeOf(fl), my = st.atk * F.skMult('sword') * 1.3 * (1 + st.crit * (st.cdm - 1)) + FR.bugDps() * 1.2;
        const foe = o.atk * (1 - st.dr), turnsToWin = o.hp / my, turnsToDie = st.hp * 1.4 / Math.max(1, foe);
        if (turnsToWin >= turnsToDie) break;
        const rw = XT.reward(fl); t.best = fl; gainLs(rw.ls, '虛天殿'); for (const [id, n] of Object.entries(rw.it)) Inv.add(id, n, '虛天殿');
      }
    }
  };
}

/* ===== 青竹蜂雲劍、啼魂獸、外傳 ===== */
const QZ = (() => {
  const MAX = 72, ST = 17;
  // 前 36 口用金雷竹＋庚精；後 36 口改用金雷竹＋元磁神石，讓七十二口成為長期目標
  const cost = n => ({ items: n < 36 ? { o4: 1 + Math.floor(n / 6), o3: 2 } : { o4: 6, o5: 1 + Math.floor((n - 36) / 6) }, ls: Math.round(300 * 1.06 ** n) });
  const tier = n => n >= 72 ? 3 : n >= 36 ? 2 : n >= 9 ? 1 : 0;
  const api = {
    MAX, cost, tier,
    n: () => (S.fr && S.fr.qz) || 0,
    forge() {
      if (S.st < ST) return toast('結丹之後方能煉製本命飛劍'); const n = api.n(); if (n >= MAX) return;
      const c = cost(n); if (S.ls < c.ls || !Inv.has(c.items)) return toast('材料不足');
      spendLs(c.ls, '青竹蜂雲劍'); Inv.take(c.items); S.fr.qz = n + 1;
      const t0 = tier(n), t1 = tier(n + 1);
      if (!G.sim) log('以金雷竹煉成第 ' + (n + 1) + ' 口青竹蜂雲劍。' + (t1 > t0 ? '劍數達 ' + [0, 9, 36, 72][t1] + ' 口，大庚劍陣威能大增！' : ''), t1 > t0 ? 'up' : '');
    },
    card() {
      const n = api.n(), c = cost(n), t = tier(n);
      if (S.st < ST) return `<h2>本命法寶 ${UI.q('qz')}</h2><div class="card" style="opacity:.6"><b>青竹蜂雲劍</b><span class="mute">結丹之後開啟。</span></div>`;
      return `<h2>本命法寶 ${UI.q('qz')}</h2><div class="card"><div class="hd"><b>青竹蜂雲劍</b><span class="chip">${n} / ${MAX} 口</span></div>
        <div class="prog" style="width:100%"><i style="width:${n / MAX * 100}%;background:linear-gradient(90deg,#4f8a6a,#9fd6b2)"></i></div>
        <span class="mute">攻擊 +${(n * .8).toFixed(1)}%　大庚劍陣傷害 +${[0, 15, 30, 50][t]}%　下一階：${t < 3 ? [9, 36, 72][t] + ' 口' : '已圓滿'}</span>
        ${n < MAX ? `<div class="row" style="margin-top:6px">${UI.need(c.items)} <span class="it ${S.ls >= c.ls ? '' : 'bad'}">靈石 ${U.f(c.ls)}</span>${UI.btn('qzForge', '', '煉劍', 'gold sm')}</div>` : '<span class="mute">七十二口飛劍俱成，劍陣圓滿。</span>'}</div>`;
    },
  };
  return api;
})();
const TH = (() => { // 啼魂獸
  const ST = 21, food = lv => ({ ['c' + Math.min(9, lv + 3)]: 2 });
  const api = {
    ST, food,
    get: () => S.fr && S.fr.th,
    rate: () => { const t = api.get(); return t ? .1 + t.lv * .04 : 0; }, // 每分鐘吞噬心魔點數
    tick() { // 依時間吞噬心魔（離線同樣計算）
      const t = api.get(); if (!t) return; const now = G.now(), dt = Math.min(12 * 3600, (now - (t.at || now)) / 1000); t.at = now;
      if (S.demon > 0 && dt > 0) { const eat = Math.min(S.demon, api.rate() * dt / 60); S.demon -= eat; t.ate = (t.ate || 0) + eat; }
    },
    feed() {
      const t = api.get(); if (!t || t.lv >= 9) return; const f = food(t.lv);
      if (!Inv.has(f)) return toast('需要' + Object.entries(f).map(([k, n]) => D.IT[k].n + ' ×' + n).join('、'));
      Inv.take(f); t.lv++; if (!G.sim) log('啼魂獸吞下妖丹，長嘯一聲，氣息更勝從前（' + D.PIN[t.lv - 1] + '）。', 'up');
    },
    card() {
      const t = api.get();
      if (!t) return `<h2>啼魂獸 ${UI.q('th')}</h2><div class="card" style="opacity:.6"><b>？？？</b><span class="mute">元嬰之後，或有一段奇緣。</span></div>`;
      const f = food(t.lv);
      return `<h2>啼魂獸 ${UI.q('th')}</h2><div class="card"><div class="hd"><b>${D.PIN[t.lv - 1]}啼魂獸</b><span class="chip">已吞心魔 ${Math.round(t.ate || 0)}</span></div>
        <span class="mute">伏在你肩頭，專噬陰魂邪念。每小時吞噬心魔 ${(api.rate() * 60).toFixed(1)} 點（離線亦然），參悟功法引動心魔的機率 −${t.lv * 2}%。</span>
        ${t.lv < 9 ? `<div class="row" style="margin-top:6px">${UI.need(f)}${UI.btn('thFeed', '', '餵養', 'sm', !Inv.has(f))}</div>` : '<span class="mute">已至九品。</span>'}</div>`;
    },
  };
  return api;
})();
D.HELP.qz = '青竹蜂雲劍：結丹後以金雷竹與庚精逐口煉製，第 37 口起改用金雷竹與元磁神石，最多七十二口。每口攻擊 +0.8%；集滿 9／36／72 口時，大庚劍陣傷害分別 +15%／30%／50%。';
D.HELP.th = '啼魂獸：元嬰後經外傳奇緣獲得。隨時間吞噬心魔（離線亦然），並降低參悟功法時引動心魔的機率。以妖丹餵養可升品，最高九品。';
D.ACH.push(['劍成', '煉成七十二口青竹蜂雲劍', () => QZ.n() >= 72], ['啼魂', '收服啼魂獸', () => !!TH.get()]);
{
  const fs = F.stats; F.stats = function () { const s = fs.call(F); s.atk *= 1 + QZ.n() * .008; return s; };
  const sk = F.skMult; F.skMult = function (id) { const m = sk.call(F, id); return id === 'rain' ? m * (1 + [0, .15, .3, .5][QZ.tier(QZ.n())]) : m; };
  // 啼魂獸降低參悟心魔機率：參悟前暫時以亂數修正
  const tt = Sys.techTry; Sys.techTry = function (id, cb) { const t = TH.get(); if (!t) return tt.call(Sys, id, cb); const r0 = U.r, cut = t.lv * .02; let first = true; U.r = () => { const v = r0(); if (first) { first = false; return Math.min(.999, v + cut); } return v; }; try { return tt.call(Sys, id, cb); } finally { U.r = r0; } };
  UI.P.daoSk = () => QZ.card(); // 青竹蜂雲劍放在功法分頁的「神通」子頁（強化大庚劍陣）
  const pp = UI.P.pet; UI.P.pet = () => TH.card() + pp();
  const act = UI.act; UI.act = function (a, x, el) {
    if (a === 'qzForge') { QZ.forge(); UI.render(); return; }
    if (a === 'thFeed') { TH.feed(); UI.render(); return; }
    return act.call(UI, a, x, el);
  };
  const tick = G.tick; G.tick = function (dt) { tick(dt); TH.tick(); };
  const off = offline; offline = function (...a) { const r = off(...a); TH.tick(); return r; };
  const sm = Sim.manage; Sim.manage = function () {
    sm.call(Sim); TH.tick();
    for (let k = 0; k < 4 && S.st >= 17 && QZ.n() < QZ.MAX; k++) { const c = QZ.cost(QZ.n()); if (S.ls > c.ls * 3 && Inv.has(c.items)) QZ.forge(); else break; }
    if (S.st >= TH.ST && !TH.get()) S.fr.th = { lv: 1, at: G.now(), ate: 0 };
    if (TH.get() && Inv.has(TH.food(TH.get().lv))) TH.feed();
  };
}

/* ---------- 外傳：依玩法里程碑展開，最後一篇為飛升後的靈界篇 ---------- */
{
  const J = (...a) => a.filter(Boolean).join('　');
  const add = (id, n) => { Inv.add(id, n, '外傳'); return D.IT[id].n + ' ×' + n; };
  const karma = v => { S.story.karma = U.cl(S.story.karma + v, -100, 100); return '因果 ' + (v > 0 ? '+' : '') + v; };
  const ls = k => { const v = Math.round(40 * 1.3 ** Math.min(8, Math.floor(S.st / 5)) * k); gainLs(v, '外傳'); return '靈石 +' + U.f(v); };
  const W = [
    { id: 'w1', st: 9, n: '外傳・墨府', hint: '煉氣九層', p: ['你回了一趟嘉元城。墨府門庭冷落，墨大夫留下的幾位遺孀與女兒，正被城中幫派逼著交出祖產。', '當年的事，她們並不知道全貌。'],
      ch: [{ n: '暗中出手，替墨府解圍', go: () => J('幫派一夜之間散了。墨府的人始終不知道是誰幫的忙。', karma(10), add('h2', 3)) },
        { n: '留下靈石，悄然離去', need: () => S.ls >= 200, nt: '需 200 靈石', go: () => { spendLs(200, '外傳'); return J('你把一袋靈石放在墨府門前，沒有留下名字。', karma(6)); } },
        { n: '前塵已了，不必回頭', go: () => '你在城外站了一會兒，轉身走了。' }] },
    { id: 'w2', st: 17, if: () => QZ.n() >= 1, n: '外傳・金雷竹', hint: '煉成第一口青竹蜂雲劍', p: ['據說雷擊過的竹林裡，偶爾會長出一株通體金紋的竹子。你守了三個雷雨夜，才找到一截。', '竹身入手微麻，隱有雷鳴。你削下第一片竹片時，便知道這會是你的本命之物。'], go: () => J(add('o4', 2), add('o3', 2)) },
    { id: 'w3', st: 13, if: () => S.fr && S.fr.bug && S.fr.bug.lv >= 3, n: '外傳・噬金', hint: '噬金蟲群達到三品', p: ['噬金蟲群一夜之間啃穿了洞府的鐵門。你本該生氣，卻發現牠們齊齊停在門外，像在等你下令。', '從那天起，你出門時袖中總是沙沙作響。'], go: () => J(add('o3', 3), ls(2)) },
    { id: 'w4', st: 17, if: () => S.fr && S.fr.tower && S.fr.tower.best >= 10, n: '外傳・虛天鼎', hint: '攻破虛天殿第十層', p: ['虛天殿第十層的守殿傀儡倒下時，殿頂傳來一聲鼎鳴。', '各派修士都說，殿中最深處供著一尊虛天鼎，能鎮萬物、收烈焰。也有人說，那只是傳聞。', '你抬頭望向更高的殿層。'], go: () => J(add('c' + Math.min(9, 5), 3), ls(3)) },
    { id: 'w5', st: 21, n: '外傳・啼魂', hint: '元嬰', p: ['你途經一處古戰場，夜裡陰風不止，遍地都是殘魂哭聲。', '哭聲忽然停了。一隻似狐非狐、雙耳極長的小獸從屍骨堆裡鑽出來，嘴邊還叼著半縷黑氣。', '牠盯著你看了很久，然後跳上了你的肩頭。'],
      go: () => { if (!S.fr.th) S.fr.th = { lv: 1, at: G.now(), ate: 0 }; return '收服啼魂獸。牠會替你吞噬心魔。'; } },
    { id: 'w6', st: 33, n: '外傳・大晉', hint: '合體', p: ['天南太小了。你渡過茫茫大海，來到修仙界最繁華的大晉。', '這裡的元嬰修士多如過江之鯽，坊市裡賣的東西你連名字都叫不出來。', '你忽然想起當年第一次走進黃楓谷坊市的樣子。'],
      ch: [{ n: '隱姓埋名，四處遊歷', go: () => J('你在大晉走了一百年，見過的人和事，夠寫好幾本傳記。', (S.ins += 400, '悟道點 +400')) },
        { n: '尋訪拍賣會，搜羅奇珍', go: () => J('你在一場拍賣會上搶下一株萬年靈藥。', add('h9', 1), ls(-4)) }] },
    { id: 'w7', st: D.MAXST, if: () => S.story && S.story.done.c13, n: '外傳・靈界', hint: '讀完主線終章', p: ['接引之光散去，你站在一片陌生的天地之中。', '這裡的靈氣濃得像水，隨手一株野草都抵得上人界的百年靈藥。一隻路過的妖禽低頭看了你一眼，那眼神，像在看一隻螻蟻。', '你忽然笑了。', '五里溝的少年，又一次成了最弱的那一個。', '——那就再修一遍。'], go: () => J((S.ins += 1000, '悟道點 +1000'), ls(10)) },
  ];
  Story.CH.push(...W);
  const pn = Story.panel; Story.panel = function () { return pn.call(Story).replace('<h2>篇章', '<h2>篇章・外傳'); };
}

/* ===== 出關報告：離線期間的完整收穫 ===== */
{
  const off = offline;
  offline = function (afk) {
    if (G.sim) return off(afk);
    const b = { exp: S.exp, st: S.st, ls: S.ls, inv: { ...S.inv }, demon: S.demon, ate: TH.get() ? TH.get().ate || 0 : 0, drops: S.fr ? S.fr.drops : 0, bug: S.fr && S.fr.bug ? S.fr.bug.n : 0, ins: S.ins };
    if (G.now() - S.last >= 30e3) TH.tick(); // 啼魂獸先吞，再算自然消散
    const r = off(afk); if (!r) return r;
    FR.nextDrop();
    const rows = [], it = [];
    if (S.st > b.st) rows.push(['境界', `${D.ST[b.st].n} → <b>${D.ST[S.st].n}</b>`]);
    else rows.push(['修為', '+' + U.f(S.exp - b.exp)]);
    if (S.ls !== b.ls) rows.push(['靈石', (S.ls > b.ls ? '+' : '') + U.f(S.ls - b.ls)]);
    if (S.ins > b.ins) rows.push(['悟道點', '+' + U.f(S.ins - b.ins)]);
    const ate = TH.get() ? (TH.get().ate || 0) - b.ate : 0;
    if (ate < .5 && b.demon - S.demon >= 1) rows.push(['心魔', `${Math.round(b.demon)} → ${Math.round(S.demon)}`]);
    if (ate >= .5) rows.push(['啼魂獸', `吞噬心魔 ${Math.round(ate)} 點（心魔 ${Math.round(b.demon)} → ${Math.round(S.demon)}）`]);
    if (S.fr && S.fr.drops > b.drops) rows.push(['掌天瓶', `凝出綠液 ${S.fr.drops - b.drops} 滴（現有 ${S.fr.drops}/3）`]);
    if (S.fr && S.fr.bug && S.fr.bug.n !== b.bug) rows.push(['噬金蟲', `${b.bug} → ${S.fr.bug.n} 隻`]);
    for (const [id, n] of Object.entries(S.inv)) { const d = n - (b.inv[id] || 0); if (d > 0 && D.IT[id]) it.push(`<span class="it">${D.IT[id].n} ×${U.f(d)}</span>`); }
    const head = '閉關 ' + U.t(r.dt) + (r.dt > r.capped ? '（僅計 12 小時）' : '') + '，全額結算。';
    r.txt = head + `<span style="display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:10px 0">${rows.map(([k, v]) => `<span class="mute">${k}</span><span>${v}</span>`).join('')}</span>` + (it.length ? `<span class="mute">所得</span><span class="row" style="flex-wrap:wrap;gap:6px;margin-top:4px">${it.join('')}</span>` : '');
    return r;
  };
}

/* ===== 大庚劍陣：青竹蜂雲劍實際飛出 ===== */
{
  const fx = [];
  const fire = () => { const n = QZ.n(); if (n > 0) fx.push({ t0: performance.now(), n: Math.min(n, 72), seed: Math.random() * 99 }); };
  const blade = (g, x, y, ang, L, a) => {
    g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha = a;
    g.shadowColor = 'rgba(120,230,170,.9)'; g.shadowBlur = 10;
    const gr = g.createLinearGradient(-L / 2, 0, L / 2, 0); gr.addColorStop(0, '#2f6b45'); gr.addColorStop(.6, '#7fd3a0'); gr.addColorStop(1, '#e8fff0');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-L / 2, -L * .05); g.lineTo(L * .38, -L * .06); g.lineTo(L / 2, 0); g.lineTo(L * .38, L * .06); g.lineTo(-L / 2, L * .05); g.closePath(); g.fill();
    g.shadowBlur = 0; g.strokeStyle = 'rgba(230,200,90,.85)'; g.lineWidth = Math.max(1, L * .025);
    for (const k of [-.25, 0, .22]) { g.beginPath(); g.moveTo(L * k, -L * .055); g.lineTo(L * k, L * .055); g.stroke(); } // 竹節金紋
    g.restore();
  };
  const dr = Bat.draw; Bat.draw = function () {
    dr.call(this); if (!fx.length || !this.W) return;
    const g = this.g, W = this.W, H = this.H, now = performance.now(), fp = S.opt.view === 'fp';
    for (let j = fx.length - 1; j >= 0; j--) {
      const e = fx[j], t = (now - e.t0) / 1000; if (t > 1.5 || !this.B) { fx.splice(j, 1); continue; }
      const cx = W / 2, cy = H * (fp ? .5 : .4), R = Math.min(W, H) * (.12 + Math.min(1, t / .45) * .16), L = Math.min(W, H) * (fp ? .09 : .06);
      for (let i = 0; i < e.n; i++) {
        const h = Art.hash(i, e.seed), ring = i % 3, a0 = i / e.n * Math.PI * 2 + t * (1.6 - ring * .4), rr = R * (1 - ring * .22);
        const ox = cx + Math.cos(a0) * rr, oy = cy + Math.sin(a0) * rr * .45;
        const dive = U.cl((t - .45 - h * .3) / .45, 0, 1);
        if (dive <= 0) { blade(g, ox, oy, a0 + Math.PI / 2, L, Math.min(1, t / .25)); continue; }
        const tx = W * (.15 + Art.hash(i, 3 + e.seed) * .7), ty = H * (.62 + Art.hash(i, 5 + e.seed) * .25), k = dive * dive;
        const x = ox + (tx - ox) * k, y = oy + (ty - oy) * k, ang = Math.atan2(ty - oy, tx - ox);
        g.save(); g.globalAlpha = .35 * (1 - dive); g.strokeStyle = '#9fe6bb'; g.lineWidth = L * .06; g.beginPath(); g.moveTo(ox + (tx - ox) * k * .6, oy + (ty - oy) * k * .6); g.lineTo(x, y); g.stroke(); g.restore();
        if (dive < 1) blade(g, x, y, ang, L, 1);
        else { g.save(); g.globalAlpha = Math.max(0, 1 - (t - .9 - h * .3) / .4); g.fillStyle = '#c8ffd9'; g.beginPath(); g.arc(tx, ty, L * .18, 0, 7); g.fill(); g.restore(); }
      }
      if (t < .9) { g.save(); g.globalAlpha = Math.min(1, t / .2) * (1 - t / .9); g.fillStyle = '#d8ffe6'; g.font = `700 ${Math.round(Math.min(W, H) * .045)}px 'LXGW WenKai TC',serif`; g.textAlign = 'center'; g.shadowColor = '#2f6b45'; g.shadowBlur = 8; g.fillText(`青竹蜂雲劍 ×${QZ.n()}`, cx, cy + R * .45 + Math.min(W, H) * .05); g.restore(); }
    }
  };
  const cs = Bat.cast; Bat.cast = function (B, id, manual) { const r = cs.call(this, B, id, manual); if (id === 'rain' && r !== false) fire(); return r; };
  const td = Bat.tbDo; Bat.tbDo = function (id) { const B = this.B, ok = B && B.kind === 'tb' && !B.busy && !B.over; const r = td.call(this, id); if (ok && id === 'rain' && this.B && this.B.busy) fire(); return r; };
}

/* ===== 每日目標：每天三件小事，全數完成另有獎勵 ===== */
const DG = (() => {
  const POOL = [
    { k: 'kill', n: '秘境斬妖', need: () => 40, ok: () => true },
    { k: 'craft', n: '百藝製作', need: () => 3, ok: () => true },
    { k: 'harvest', n: '藥園收成', need: () => 2, ok: () => S.plots && S.plots.length > 0 },
    { k: 'task', n: '完成宗門任務', need: () => 2, ok: () => true },
    { k: 'tech', n: '參悟功法', need: () => 1, ok: () => S.st >= 1 },
    { k: 'hunt', n: '交付獵妖榜', need: () => 1, ok: () => S.st >= 13 },
    { k: 'tower', n: '闖虛天殿', need: () => 1, ok: () => S.st >= 17 },
  ];
  const rw = () => { const r = Sys.unlockedReg(); return { ls: Math.round(40 * 1.33 ** r), it: { ['c' + Math.min(9, r + 1)]: 1, p_detox: 1 } }; };
  const bonus = () => { const r = Sys.unlockedReg(); return { ins: 15 * (r + 1), it: { ['c' + Math.min(9, r + 2)]: 1, ['h' + Math.min(9, r + 1)]: 1 } }; };
  const get = () => {
    if (!S.fr) return null; const d = U.day(G.now()); let g = S.fr.daily;
    if (!g || g.d !== d) {
      const av = POOL.filter(p => p.ok()), pick = [];
      let h = (d * 2654435761) >>> 0; while (pick.length < 3 && av.length) { h = (h * 1103515245 + 12345) >>> 0; pick.push(av.splice(h % av.length, 1)[0]); }
      g = S.fr.daily = { d, list: pick.map(p => ({ k: p.k, need: p.need(), got: 0, done: 0 })), bonus: 0 };
    }
    return g;
  };
  const api = {
    get, rw, bonus,
    add(k, n = 1) { const g = get(); if (!g) return; for (const q of g.list) if (q.k === k && !q.done && q.got < q.need) { q.got = Math.min(q.need, q.got + n); if (q.got >= q.need && !G.sim) toast('每日目標完成：' + POOL.find(p => p.k === k).n); } },
    claim(i) {
      const g = get(), q = g && g.list[i]; if (!q || q.done || q.got < q.need) return;
      q.done = 1; const r = rw(); gainLs(r.ls, '每日目標'); for (const [id, n] of Object.entries(r.it)) Inv.add(id, n, '每日目標');
      if (!g.bonus && g.list.every(x => x.done)) { g.bonus = 1; const b = bonus(); S.ins += b.ins; for (const [id, n] of Object.entries(b.it)) Inv.add(id, n, '每日目標'); if (!G.sim) log('今日三件事俱已了結，心境通明（悟道點 +' + b.ins + '）。', 'up'); }
    },
    card() {
      const g = get(); if (!g || g.bonus || g.list.every(q => q.done)) return ''; const r = rw(), b = bonus(), nm = id => D.IT[id].n;
      return `<h2>今日功課 ${UI.q('dg')}</h2><div class="card">${g.list.map((q, i) => { if (q.done) return ''; const P = POOL.find(p => p.k === q.k); return `<div class="row" style="justify-content:space-between;margin:4px 0"><span>${P.n} <b>${q.got}/${q.need}</b></span>${q.done ? '<span class="mute">已領取</span>' : UI.btn('dgClaim', i, '領取', 'sm', q.got < q.need)}</div>`; }).join('')}
        <span class="mute" style="font-size:12px">每件：靈石 ${U.f(r.ls)}、${Object.entries(r.it).map(([k, n]) => nm(k) + ' ×' + n).join('、')}。三件全數領取再得：悟道點 ${b.ins}、${Object.entries(b.it).map(([k, n]) => nm(k) + ' ×' + n).join('、')}${g.bonus ? '（已得）' : ''}。</span></div>`;
    },
  };
  return api;
})();
D.HELP.dg = '今日功課：每天依你已開啟的玩法挑三件小事。完成後逐件領取靈石與妖丹；三件全數領取另得悟道點、妖丹與靈藥。每日零時更換。';
{
  const kl = Bat.kill; Bat.kill = function (B, f) { const was = f.dead, r = kl.call(this, B, f); if (!was && f.dead && B.kind === 'rt') DG.add('kill'); return r; };
  const cr = Sys.craft; Sys.craft = function (ri, times) { let n = 0; const ax = Sys.artXp; Sys.artXp = function (...a) { n++; return ax.apply(Sys, a); }; try { return cr.call(Sys, ri, times); } finally { Sys.artXp = ax; if (n) DG.add('craft', n); } };
  const hv = Sys.harvest; Sys.harvest = function (i) { const p = S.plots[i], k0 = p && p.sd + ':' + p.t0; const r = hv.call(Sys, i); const q = S.plots[i]; if (p && k0 !== (q && q.sd + ':' + q.t0)) DG.add('harvest'); return r; };
  const td = Sys.taskDone; Sys.taskDone = function (i) { const t = S.sect.tasks[i], was = t && t.done; const r = td.call(Sys, i); if (t && !was && t.done) DG.add('task'); return r; };
  const tt = Sys.techTry; Sys.techTry = function (id, cb) { const i0 = S.ins; const r = tt.call(Sys, id, cb); if (S.ins < i0) DG.add('tech'); return r; };
  const cl = XT.claim; XT.claim = function (i) { const q = XT.hunt().list[i], was = q && q.done; const r = cl.call(XT, i); if (q && !was && q.done) DG.add('hunt'); return r; };
  const cb = XT.climb; XT.climb = function () { const r = cb.call(XT); if (Bat.active() || G.sim) DG.add('tower'); return r; };
  const pr = UI.P.realm; UI.P.realm = () => DG.card() + pr();
  const act = UI.act; UI.act = function (a, x, el) { if (a === 'dgClaim') { DG.claim(+x); UI.render(); return; } return act.call(UI, a, x, el); };
  const sm = Sim.manage; Sim.manage = function () { sm.call(Sim); const g = DG.get(); if (!g) return; g.list.forEach((q, i) => { q.got = q.need; DG.claim(i); }); }; // 模擬：假設每天做完（偏樂觀）
}

/* ===== 後期用途：淬元（妖丹）、淬劍（礦料）——無上限，成本逐級遞增 ===== */
const LATE = (() => {
  const CY_ST = 33;
  const core = () => 'c9';
  const cyCost = L => ({ items: { [core()]: Math.ceil(5 * 1.15 ** L) }, ls: Math.round(5e3 * 1.08 ** L) });
  const qjCost = L => ({ items: { o5: Math.ceil(10 * 1.1 ** L) }, ls: 0 });
  const lv = k => (S.fr && S.fr[k]) || 0;
  const buy = (k, c, msg) => { if (S.ls < c.ls || !Inv.has(c.items)) return toast('材料不足'), false; if (c.ls) spendLs(c.ls, msg); Inv.take(c.items); S.fr[k] = lv(k) + 1; return true; };
  const row = (c, a, label, ok) => `<div class="row" style="margin-top:6px;flex-wrap:wrap">${UI.need(c.items)}${c.ls ? ` <span class="it ${S.ls >= c.ls ? '' : 'bad'}">靈石 ${U.f(c.ls)}</span>` : ''}${UI.btn(a, '', label, 'gold sm', !ok)}${UI.btn(a, 'x10', '十次', 'sm', !ok)}</div>`;
  const api = {
    CY_ST, cyCost, qjCost, lv,
    cy() { return buy('cy', cyCost(lv('cy')), '淬元'); },
    qj() { if (QZ.n() < QZ.MAX) return false; return buy('qj', qjCost(lv('qj')), '淬劍'); },
    cyCard() {
      if (S.st < CY_ST) return '';
      const L = lv('cy'), c = cyCost(L), ok = S.ls >= c.ls && Inv.has(c.items);
      return `<h2>淬元 ${UI.q('cy')}</h2><div class="card"><div class="hd"><b>妖丹淬元</b><span class="chip">第 ${L} 重</span></div>
        <span class="mute">煉化妖丹精元入體。目前攻擊、氣血 +${(L * .25).toFixed(2)}%，下一重再 +0.25%。</span>${row(c, 'cyDo', '淬元', ok)}</div>`;
    },
    qjExtra() {
      if (QZ.n() < QZ.MAX) return '';
      const L = lv('qj'), c = qjCost(L), ok = Inv.has(c.items);
      return `<div class="card"><div class="hd"><b>淬劍</b><span class="chip">第 ${L} 重</span></div>
        <span class="mute">七十二口飛劍已成，以元磁神石反覆淬鍊劍身。目前攻擊 +${(L * .3).toFixed(1)}%、大庚劍陣 +${L}%。</span>${row(c, 'qjDo', '淬劍', ok)}</div>`;
    },
  };
  return api;
})();
D.HELP.cy = '淬元：合體後開啟。消耗九級妖丹與靈石，永久提升攻擊與氣血各 0.25%，沒有上限，每重成本遞增。用來消化後期堆積的妖丹。';
D.HELP.qz += '集滿七十二口後可「淬劍」：消耗元磁神石，每重攻擊 +0.3%、大庚劍陣 +1%，沒有上限。';
D.ACH.push(['淬元十重', '淬元達到第十重', () => LATE.lv('cy') >= 10], ['百鍊', '淬劍達到第二十重', () => LATE.lv('qj') >= 20]);
{
  const fs = F.stats; F.stats = function () { const s = fs.call(F), c = LATE.lv('cy'), q = LATE.lv('qj'); s.atk *= (1 + c * .0025) * (1 + q * .003); s.hp *= 1 + c * .0025; return s; };
  const sk = F.skMult; F.skMult = function (id) { const m = sk.call(F, id); return id === 'rain' ? m * (1 + LATE.lv('qj') * .01) : m; };
  const qc = QZ.card; QZ.card = function () { return qc.call(QZ) + LATE.qjExtra(); };
  const pc = UI.P.cult; UI.P.cult = () => { const h = pc(), c = LATE.cyCard(), i = h.indexOf('<h2>見聞'); return i >= 0 ? h.slice(0, i) + c + h.slice(i) : h + c; };
  const act = UI.act; UI.act = function (a, x, el) {
    if (a === 'cyDo' || a === 'qjDo') { const f = a === 'cyDo' ? LATE.cy : LATE.qj; let n = 0; for (let i = 0; i < (x === 'x10' ? 10 : 1); i++) { if (!f()) break; n++; } if (n && !G.sim) log((a === 'cyDo' ? '淬元' : '淬劍') + ' ' + n + ' 重，至第 ' + LATE.lv(a === 'cyDo' ? 'cy' : 'qj') + ' 重。', 'up'); UI.render(); return; }
    return act.call(UI, a, x, el);
  };
  const sm = Sim.manage; Sim.manage = function () { // 模擬：只動用超過兩倍成本的庫存
    sm.call(Sim);
    {
      for (let k = 0; k < 30 && S.st >= LATE.CY_ST; k++) { const c = LATE.cyCost(LATE.lv('cy')); if (S.ls > c.ls * 2 && Object.entries(c.items).every(([id, n]) => (S.inv[id] || 0) >= n * 2)) LATE.cy(); else break; }
      for (let k = 0; k < 30 && QZ.n() >= QZ.MAX; k++) { const c = LATE.qjCost(LATE.lv('qj')); if (Object.entries(c.items).every(([id, n]) => (S.inv[id] || 0) >= n * 2)) LATE.qj(); else break; }
    }
  };
}

/* 道途：更改角色名字 */
{
  const pr = UI.P.road; UI.P.road = () => `<h2>道號</h2><div class="card"><div class="row" style="justify-content:space-between"><b>${U.esc(S.name)}</b>${UI.btn('rename', '', '改名', 'sm')}</div></div>` + pr();
  const act = UI.act; UI.act = function (a, x, el) { if (a === 'rename') return UI.askName(); return act.call(UI, a, x, el); };
}
