'use strict';
/* ===== 平衡模擬：同一套公式，模擬一位每天上線兩次、各一小時的玩家 ===== */
const Sim = {
  last: '', res: null,
  dps(st) { let d = st.atk * F.skMult('sword') / 1.1; for (const K of D.SK) if (K.id !== 'sword' && K.id !== 'shield' && (S.sk[K.id] || 0) > 0 && S.st >= K.req && (K.id !== 'art' || S.eq >= 0)) d += st.atk * K.m * (K.hits || 1) * F.skMult(K.id) * st.skm / K.cd * (K.id === 'rain' || K.id === 'fire' ? 1.6 : 1); return d * (1 + st.crit * (st.cdm - 1)); },
  pick() { // 選可穩定清怪的最高秘境與深度
    const st = F.stats(), dps = Sim.dps(st) + (S.petOn >= 0 && S.pets.length ? Sys.petPow(S.pets[0]) / 1.2 : 0);
    let best = null;
    for (let r = 0; r <= Sys.unlockedReg(); r++) for (let d = 0; d < 60; d++) {
      const e = F.eliteRate(r, d), n = F.enemy(r, d, 0, 'wolf'), hp = n.hp * (1 - e) + n.hp * 3 * e, atk = n.atk * (1 + e);
      const kps = dps / hp, sustain = st.hp * .012 + (Inv.n('p_heal') ? st.hp * .4 / 60 : 0);
      const incoming = atk / 1.4 * (1 - st.dr) * Math.max(0, 2.6 * (1 / 2.6) / Math.max(kps, .01)) * .35;
      if (kps < 1 / 2.6 * .85 || incoming > sustain * 1.6) break;
      const v = 1.35 ** r * (1 + d * .05) * Math.min(1 / 2.6, kps);
      if (!best || v > best.v) best = { r, d, kps: Math.min(1 / 2.6, kps * .9), v };
    }
    return best;
  },
  need() { // 卡關時缺什麼：回傳所缺妖丹品階
    if (!Sys.isMajorGate()) return 0; const M = D.MAJ[D.ST[S.st + 1].mi], rc = D.RC.find(r => r.o === M.pill);
    for (const k in rc.i) if (Inv.n(k) < rc.i[k] * 2) { if (Sys.mktList.includes(k)) Sys.buy(k, rc.i[k] * 2 - Inv.n(k)); if (Inv.n(k) < rc.i[k] && /^[ch]\d$/.test(k)) return +k.slice(1); }
    return 0;
  },
  battle(sec) {
    const ng = Sim.need(); let b = Sim.pick();
    if (ng && b && ng - 1 !== b.r && ng - 1 <= Sys.unlockedReg()) { const r = ng - 1, st = F.stats(), dps = Sim.dps(st), n = F.enemy(r, 0, 0, 'wolf'); b = { r, d: 0, kps: Math.min(1 / 2.6, dps / n.hp * .9), v: 0 }; } if (!b) { G.simNow += sec * 1000; advance(sec, 'on'); return; }
    const bag = { ls: 0, exp: 0, items: {}, pets: [], r: b.r }, n = Math.floor(sec * b.kps);
    const steps = 6; for (let s = 0; s < steps; s++) { G.simNow += sec / steps * 1000; advance(sec / steps, 'on'); }
    for (let i = 0; i < n; i++) { const e = U.r() < F.eliteRate(b.r, b.d); Sys.killLoot(b.r, b.d, e, U.pick(D.REG[b.r].beasts), bag); }
    if (Inv.n('p_heal')) Inv.take({ p_heal: Math.min(Inv.n('p_heal'), Math.ceil(sec / 400)) });
    S.depthMax[b.r] = Math.max(S.depthMax[b.r], b.d); S.stat.maxDepth = Math.max(S.stat.maxDepth, b.d);
    Sys.bankBag(bag, 1, '秘境');
    Sim.bt = b;
  },
  manage() {
    const keep = (id, n, ri) => { let k = 0; while (Inv.n(id) < n && k++ < 30) { const i = D.RC.findIndex(r => r.o === id); if (i < 0 || !Inv.has(D.RC[i].i) || D.RC[i].g > S.arts[D.RC[i].a].lv + 1) break; Sys.craft(i, 1); } };
    // 藥園
    S.plots.forEach((p, i) => { if (p.sd && (G.now() - p.t0) / 1000 >= p.dur) Sys.harvest(i); });
    S.plots.forEach((p, i) => { if (!p.sd) { const lv = S.arts['植'].lv; for (let g = Math.min(9, lv + 1); g >= 1; g--) { if (Inv.n('s' + g)) { Sys.plant(i, 's' + g); break; } if (g <= 4 && g === Math.min(4, lv + 1) && S.ls > Sys.price('s' + g) * 6) { Sys.buy('s' + g, 1); Sys.plant(i, 's' + g); break; } } } });
    // 破境
    if (Sys.isMajorGate() && S.exp >= F.req(S.st)) {
      const M = D.MAJ[D.ST[S.st + 1].mi]; keep(M.pill, 3);
      if (M.trib) keep('t_thunder', 5);
      const have = Math.min(3, Inv.n(M.pill));
      if (!S._gate) S._gate = G.now();
      if (have >= 2 || (have >= 1 && G.now() - S._gate > 86400e3) || G.now() - S._gate > 4 * 86400e3) { Sys.tryMajor(have); if (!Sys.isMajorGate()) S._gate = 0; }
    }
    // 丹符
    keep('p_heal', 15); keep('t_escape', 2); keep('p_heal2', 6);
    { const q = Sys.qiId(); keep(q, 30); if (Inv.n('p_detox') && S.tox > 40) Sys.detox(Inv.n('p_detox')); Sys.eatQi(q, 20, true); }
    if (S.demon > 40) { keep('p_calm', 1); Sys.eat('p_calm'); }
    if (S.age > F.lifeMax() * .8) { keep('p_life', 1); if (Inv.n('p_life')) Sys.eat('p_life'); }
    if (Inv.n('p_wash') && S.root.q >= 3) { Sys.eat('p_wash'); if (Sys.pendingRoot) Sys.washAccept(Sys.pendingRoot.q < S.root.q); }
    // 法寶、陣、傀儡
    for (const id of Object.keys(D.ART).reverse()) { if (S.gear.some(g => g.id === id)) break; const i = D.RC.findIndex(r => r.o === id); if (Inv.has(D.RC[i].i) && D.RC[i].g <= S.arts['器'].lv + 1) { Sys.craft(i, 1); break; } }
    if (S.gear.length) { let bi = 0; S.gear.forEach((g, i) => { if (D.ART[g.id].g > D.ART[S.gear[bi].id].g) bi = i; }); S.eq = bi; }
    if (S.cave.gather < 3) { keep('f_gather', 1); Sys.placeGather(); }
    if (!Inv.n('f_kill')) keep('f_kill', 1); if (Inv.n('f_kill')) S.formOn = 'f_kill';
    for (const id of ['f_gather', 'f_kill']) { const L = S.formLv[id]; if (S.cave.gather >= 3 && L < S.arts['陣'].lv) { keep(id, L + 1); if (Sys.formSpare(id) >= L) Sys.formUp(id); } }
    for (const id of ['q4', 'q3', 'q2', 'q1']) { if (S.pups.includes(id)) break; const i = D.RC.findIndex(r => r.o === id); if (Inv.has(D.RC[i].i) && D.RC[i].g <= S.arts['器'].lv + 1) { Sys.craft(i, 1); break; } }
    if (S.pups.length) { let bi = 0; S.pups.forEach((p, i) => { if (D.PUP[p].g > D.PUP[S.pups[bi]].g) bi = i; }); S.pupOn = bi; }
    // 洞府
    { const v = Sys.veinCost(S.cave.vein), [cid, cn] = Object.entries(v.c)[0]; if (S.cave.vein < S.cave.lv && Sys.mktList.includes(cid) && S.ls > v.ls * 1.5 + Sys.price(cid) * cn) Sys.buy(cid, Math.max(0, cn - Inv.n(cid))); }
    for (let k = 0; k < 3; k++) { const c = Sys.caveCost(S.cave.lv); if (S.cave.lv < 9 && S.cave.lv < F.mi() + 2 && S.ls > c.ls * 1.3 && Inv.has(c.o)) Sys.caveUp(); const v = Sys.veinCost(S.cave.vein); if (S.cave.vein < S.cave.lv && S.ls > v.ls * 1.3 && Inv.has(v.c)) Sys.veinUp(); }
    if (S.dis.length < Math.min(8, S.cave.lv) && S.ls > Sys.disCost() * 2) Sys.recruit();
    S.dis.forEach((d, i) => d.job = i % 2 ? 'ore' : 'herb');
    // 功法
    const best = D.TECH.filter(t => S.st >= t.req).pop(); if (best && S.main !== best.id && (S.tech[S.main] || 0) >= 9) S.main = best.id;
    for (let k = 0; k < 5; k++) { const L = S.tech[S.main] || 0; if (L < 9 && S.ins >= Sys.techCost(S.main, L)) Sys.techTry(S.main); else break; }
    if (!S.soul.id && S.st >= 2) Sys.soulPick('ming');
    // 法體
    for (let k = 0; k < 3; k++) { const c = Sys.bodyCost(S.body); if (S.body < Math.min(12, F.mi() + 2) && S.ls > 50 * 2.5 ** S.body * 2) { keep('p_body', 1); if (Inv.has(c)) Sys.bodyTry(); else break; } else break; }
    // 神通
    for (const K of D.SK) { const c = Sys.skCost(K.id), [cid, cn] = Object.entries(c.c)[0]; if (S.st >= K.req && (S.sk[K.id] || 0) < 10 && Sys.mktList.includes(cid) && S.ls > c.ls * 3 + Sys.price(cid) * cn) Sys.buy(cid, Math.max(0, cn - Inv.n(cid))); }
    for (const K of D.SK) for (let k = 0; k < 3; k++) { const c = Sys.skCost(K.id); if (S.st >= K.req && (S.sk[K.id] || 0) < 10 && S.ls > c.ls * 3 && Inv.has(c.c)) Sys.skUp(K.id); else break; }
    // 宗門
    S.sect.tasks.forEach((t, i) => Sys.taskDone(i));
    Sys.promote();
    const nb = D.MAJ[Math.min(8, F.mi() + 1)].pill; const si = Sys.sectShop.findIndex(x => x.id === nb); if (si >= 0 && Sys.isMajorGate() && Inv.n(nb) < 2) Sys.sectBuy(si);
    for (const i of [0, 1, 2]) { const it = Sys.sectShop[i]; for (let k = 0; k < 5 && Sys.sectLeft(it) > 0 && S.sect.con > Sys.sectCost(it) * 1.5; k++) Sys.sectBuy(i); }
    // 靈獸
    if (S.pets.length && S.petOn < 0) S.petOn = S.pets[0].id;
    for (const p of S.pets) if (p.id !== S.petOn) Sys.dispatch(p, 4, Sys.unlockedReg());
    for (const p of S.pets) for (const c of ['c1', 'c2', 'c3']) while (Inv.n(c) > 12) Sys.petFeed(p, c);
    // 出售多餘
    for (const id of ['bone', 'paper', 'wood']) if (Inv.n(id) > 40) Sys.sell(id, Inv.n(id) - 40);
  },
  snap(day) {
    const s = F.stats();
    return { day, st: D.ST[S.st].n, sti: S.st, exp: S.exp / F.req(S.st), ls: Math.round(S.ls), pow: F.power(), atk: Math.round(s.atk), hp: Math.round(s.hp), cave: S.cave.lv, vein: S.cave.vein, body: S.body, tech: D.TECH.find(t => t.id === S.main).n + (S.tech[S.main] || 0), arts: D.ARTS.map(a => S.arts[a].lv).join('/'), pets: S.pets.length, dis: S.dis.length, reb: S.stat.reborn, fail: S.stat.btFail, age: Math.round(S.age) + '/' + F.lifeMax(), reg: Sim.bt ? D.REG[Sim.bt.r].n + '·' + Sim.bt.d : '-', rate: F.rate(), rank: D.RANK[S.sect.rank].n, kills: S.stat.kills };
  },
  run(days = 90) {
    const saved = S, sr = Math.random; let seed = 20261214;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    G.sim = true; const t0 = new Date(); t0.setHours(8, 0, 0, 0); G.simNow = t0.getTime();
    let out;
    try {
      S = newState(); S.opt.autoPill = true; S.root = { q: 4, el: ['金', '木', '水', '土'] }; S.last = G.now(); daily(); Sys.genTasks();
      const marks = [1, 7, 30, 90, 180, 365].filter(d => d <= days), rows = [], reach = {};
      for (let day = 1; day <= days; day++) {
        for (let ses = 0; ses < 2; ses++) {
          if (day > 1 || ses > 0) { G.simNow += 11 * 3600e3; offline(Sim.bt && Sim.afk !== false); if (Sim.bt && Sim.afk !== false) Sys.bankBag(Sys.afkFarm({ r: Sim.bt.r, d: Sim.bt.d, kpm: Sim.bt.kps * 60 }, 11 * 3600), 1, '掛機'); }
          daily(); Sim.manage(); Sim.battle(1800);
          for (let k = 0; k < 30; k++) { G.simNow += 60e3; G.tick(60); }
          Sim.manage();
          const mj = D.MAJ[F.mi()].n; if (!reach[mj]) reach[mj] = (day - 1 + ses * .5 + .5).toFixed(1);
        }
        if (marks.includes(day)) rows.push(Sim.snap(day));
      }
      out = { rows, reach, ledger: Object.assign({}, S.ledger), stat: Object.assign({}, S.stat) };
    } finally { S = saved; Math.random = sr; G.sim = false; G.simNow = null; }
    Sim.res = out; Sim.last = Sim.html(out); return out;
  },
  html(o) {
    const r = o.rows;
    const t1 = `<div class="scroll"><table><tr><th>天</th><th>境界</th><th>修為進度</th><th>修煉/秒</th><th>戰力</th><th>靈石</th><th>主戰區</th><th>洞府/靈脈</th><th>淬體</th><th>主修</th><th>六藝</th><th>靈獸</th><th>弟子</th><th>職位</th><th>壽元</th><th>突破失敗</th><th>坐化</th></tr>${r.map(x => `<tr><td>${x.day}</td><td>${x.st}</td><td>${U.pct(x.exp)}</td><td>${U.f(x.rate)}</td><td>${U.f(x.pow)}</td><td>${U.f(x.ls)}</td><td>${x.reg}</td><td>${x.cave}/${x.vein}</td><td>${x.body}</td><td>${x.tech}</td><td>${x.arts}</td><td>${x.pets}</td><td>${x.dis}</td><td>${x.rank}</td><td>${x.age}</td><td>${x.fail}</td><td>${x.reb}</td></tr>`).join('')}</table></div>`;
    const t2 = `<p class="mute">踏入各大境界的天數：${Object.entries(o.reach).map(([k, v]) => k + ' 第' + v + '天').join('、')}</p>`;
    const L = o.ledger, ls = Object.keys(L).filter(k => k.startsWith('ls')).sort((a, b) => L[b] - L[a]), ex = Object.keys(L).filter(k => k.startsWith('exp'));
    const t3 = `<div class="scroll"><table><tr><th>靈石來源</th><th>數量</th><th>靈石去向</th><th>數量</th></tr>${(() => { const a = ls.filter(k => k.startsWith('ls+')), b = ls.filter(k => k.startsWith('ls-')); const n = Math.max(a.length, b.length); let h = ''; for (let i = 0; i < n; i++) h += `<tr><td>${a[i] ? a[i].slice(4) : ''}</td><td>${a[i] ? U.f(L[a[i]]) : ''}</td><td>${b[i] ? b[i].slice(4) : ''}</td><td>${b[i] ? U.f(L[b[i]]) : ''}</td></tr>`; return h; })()}</table></div>
    <p class="mute">修為來源：${ex.map(k => k.slice(4) + ' ' + U.pct(L[k] / ex.reduce((s, j) => s + L[j], 0))).join('、')}</p>`;
    return t1 + t2 + t3;
  },
};
