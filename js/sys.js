'use strict';
/* ===== 養成系統 ===== */
const Sys = {
  /* ---------- 突破 ---------- */
  isMajorGate() { return S.st < D.MAXST && D.ST[S.st + 1].mi !== D.ST[S.st].mi; },
  minorRate() { return U.cl(.95 - .004 * S.st - S.demon / 600, .5, .95); },
  tryMinor(auto) {
    if (S.st >= D.MAXST || S.exp < F.req(S.st) || Sys.isMajorGate()) return false;
    if (U.r() < Sys.minorRate()) { S.exp = 0; S.st++; if (!G.sim) Bat.flare = 1; log('衝擊瓶頸成功，晉入 ' + D.ST[S.st].n, 'up'); toast('晉入 ' + D.ST[S.st].n); return true; }
    S.exp *= .9; log('衝擊瓶頸受阻，修為散去一成。', 'bad'); return false;
  },
  majorRate(pills) {
    const m = D.ST[S.st + 1].mi, M = D.MAJ[m];
    const add = [0, .22, .35, .42][pills] || 0;
    let p = (pills ? M.base : M.base * .35) + add + (F.rootM() - 1) * .1 + S.reb * .01 + S.body * .004 - Math.min(.25, S.demon / 400);
    return U.cl(p, .01, .85);
  },
  tryMajor(pills, done) {
    if (!Sys.isMajorGate() || S.exp < F.req(S.st)) return;
    const m = D.ST[S.st + 1].mi, M = D.MAJ[m];
    if (pills > 0 && !Inv.take({ [M.pill]: pills })) return toast('破境丹不足');
    const ok = U.r() < Sys.majorRate(pills);
    const fail = (heavy) => {
      S.exp = F.req(S.st) * (heavy ? .4 : .6); S.demon = Math.min(100, S.demon + (heavy ? 25 : 12));
      S.age += F.lifeMax() * (heavy ? .03 : .015); S.stat.btFail++;
      log((heavy ? '天劫之下身受重創' : '衝擊' + M.n + '失敗') + '：修為倒退、折損壽元。道途未斷，來日再戰。', 'bad');
      toast(heavy ? '渡劫失敗' : '突破失敗'); done && done(false);
    };
    if (!ok) return fail(false);
    const win = () => { S.exp = 0; S.st++; if (!G.sim) Bat.flare = 1; log('突破成功！晉入 ' + D.ST[S.st].n + '，壽元上限 ' + F.lifeMax() + ' 載。', 'up'); toast('大境界突破：' + D.ST[S.st].n); done && done(true); };
    if (M.trib) {
      const r = Sys.tribPlan(m);
      if (!G.sim && !Bat.fighting()) { Bat.pauseRT(); Bat.trib(r, () => r.ok ? (S.stat.trib++, win()) : fail(true));
      } else r.ok ? (S.stat.trib++, win()) : fail(true);
    } else win();
  },
  /* 天劫：預先算好每道雷，再交給畫面播放 */
  tribPlan(m) {
    const N = D.MAJ[m].trib, s = F.stats();
    const tal = Math.min(5, Inv.n('t_thunder')); if (tal) Inv.take({ t_thunder: tal });
    const gui = S.soul.id === 'gui' ? S.soul.lv : 0;
    let hp = s.hp; const hits = [];
    for (let i = 0; i < N; i++) {
      const d = s.hp * .95 / N * (.6 + .8 * i / Math.max(1, N - 1)) * (.75 + U.r() * .5) * (1 - tal * .08) * (1 - s.dr * .5) * (1 - gui * .02);
      hp -= d; hits.push({ d, hp: Math.max(0, hp) }); if (hp <= 0) break;
    }
    return { N, hits, ok: hp > 0, max: s.hp, tal };
  },
  /* ---------- 壽元 ---------- */
  reborn() {
    S.stat.reborn++; const old = D.ST[S.st].n;
    S.st = Math.max(0, S.st - 2); S.exp = 0; S.age = 16; S.lifeB = 0; S.lifeP = {}; S.reb = Math.min(5, S.reb + 1); S.injury = 0; S.demon = 0;
    log('壽元耗盡，於 ' + old + ' 坐化。一點真靈不昧，轉世重修，境界跌至 ' + D.ST[S.st].n + '，得宿慧一層。', 'bad');
    toast('坐化轉世：向死而生'); if (Bat.active()) Bat.stop(true);
  },
  lifePill() {
    const m = F.mi(), c = S.lifeP[m] || 0;
    if (!Inv.take({ p_life: 1 })) return;
    const add = Math.round(D.MAJ[m].life * .1 / 2 ** c); S.lifeB += add; S.lifeP[m] = c + 1;
    log('服下延年益壽丹，壽元 +' + add + ' 載（此境界第 ' + (c + 1) + ' 枚，效力遞減）。', 'up');
  },
  /* ---------- 丹藥 ---------- */
  qiId: () => D.QI[F.mi()],
  qiRoom: () => Math.max(0, Math.floor((D.TOX.max - S.tox) / D.TOX.pill + 1e-6)),
  eatQi(id, n, quiet) { // 修煉丹：回傳實際服用枚數
    const gap = F.mi() - D.QI.indexOf(id); if (gap < 0) { toast('藥力過猛，需' + D.MAJ[D.QI.indexOf(id)].n + '期方可服用'); return 0; }
    const req = F.req(S.st), v = req * D.TOX.pct[D.QI.indexOf(id)] * .3 ** gap; let k = 0, got = 0;
    while (k < n && S.exp < req && S.tox + D.TOX.pill <= D.TOX.max + 1e-6 && Inv.take({ [id]: 1 })) { const g = Math.min(v, req - S.exp); S.exp += g; got += g; S.tox += D.TOX.pill; k++; }
    if (k) { led('exp:丹藥', got); if (!quiet) log('服下' + D.IT[id].n + ' ×' + k + '，修為 +' + U.f(got) + '，丹毒 ' + Math.round(S.tox) + '/' + D.TOX.max + '。'); }
    else if (!quiet) toast(S.exp >= req ? '修為已圓滿，先衝擊瓶頸' : Inv.n(id) ? '丹毒已滿，等它消退或服化毒丹' : '沒有' + D.IT[id].n);
    return k;
  },
  detox(n) { let k = 0; while (k < n && S.tox > 0 && Inv.take({ p_detox: 1 })) { S.tox = Math.max(0, S.tox - D.TOX.detox); k++; } if (k) log('服下化毒丹 ×' + k + '，丹毒降至 ' + Math.round(S.tox) + '。'); else toast(S.tox > 0 ? '沒有化毒丹' : '體內沒有丹毒'); return k; },
  eat(id) {
    if (D.QI.includes(id)) Sys.eatQi(id, 1);
    else if (id === 'p_detox') Sys.detox(1);
    else if (id === 'p_calm') { if (Inv.take({ p_calm: 1 })) { S.demon = Math.max(0, S.demon - 30); log('清心丹入腹，心魔消退。'); } }
    else if (id === 'p_life') Sys.lifePill();
    else if (id === 'p_wash') Sys.washStart();
  },
  /* ---------- 靈根 ---------- */
  pendingRoot: null,
  washStart() {
    if (!Inv.take({ p_wash: 1 })) return;
    const tot = D.ROOTQ.reduce((a, b) => a + b.w, 0); let x = U.r() * tot, q = 0;
    for (; q < D.ROOTQ.length; q++) { x -= D.ROOTQ[q].w; if (x <= 0) break; }
    q = Math.min(q, D.ROOTQ.length - 1); const R = D.ROOTQ[q];
    const el = R.odd ? [U.pick(['雷', '冰', '風'])] : D.ELEM.slice().sort(() => U.r() - .5).slice(0, R.k);
    Sys.pendingRoot = { q, el }; log('洗髓丹化開，靈根重塑為「' + el.join('') + R.n + '」——可選擇是否接受。');
  },
  washAccept(yes) { if (!Sys.pendingRoot) return; if (yes) { S.root = Sys.pendingRoot; log('新靈根已定：' + S.root.el.join('') + D.ROOTQ[S.root.q].n, 'up'); } else log('散去新根，保留舊有靈根。'); Sys.pendingRoot = null; },
  /* ---------- 功法 ---------- */
  techCost(t, L) { const tier = D.TECH.findIndex(x => x.id === t); return Math.round(40 * (tier + 1) * 1.8 ** L); },
  techTry(id, cb) {
    const T = D.TECH.find(x => x.id === id), L = S.tech[id] || 0;
    if (S.st < T.req || L >= T.max) return;
    const c = Sys.techCost(id, L); if (S.ins < c) return toast('悟道點不足');
    S.ins -= c;
    const tier = D.TECH.indexOf(T), gui = S.soul.id === 'gui' ? S.soul.lv : 0;
    const pd = U.cl(.04 + .025 * L + .03 * tier - gui * .01, .02, .5);
    if (U.r() < pd) {
      S.demon = Math.min(100, S.demon + 15 + 5 * L);
      if (S.demon >= 100 && Bat.fighting()) { S.demon = 99; S.ins += c * .5; log('戰鬥中心魔驟起，你強行壓下（返還半數悟道點）。下次參悟前宜先服清心丹。', 'bad'); cb && cb(); return; }
      if (S.demon >= 100) { log('心魔入體！須於幻境中斬卻心魔。', 'bad'); if (!G.sim) Bat.demon(win => { if (win) { S.demon = 20; S.tech[id] = L + 1; log('斬破心魔，' + T.n + '突破第 ' + (L + 1) + ' 重。', 'up'); } else { S.demon = 60; log('心魔反噬，功法未能突破。', 'bad'); }
        UI.summary({ title: win ? '斬破心魔' : '心魔反噬', rows: win ? [['功法', T.n + ' 第 ' + (L + 1) + ' 重'], ['心魔', '降至 20']] : [['心魔', '降至 60']] }); cb && cb(); }); else { S.demon = 60; } return; }
      S.ins += c * .5; log('參悟時心魔驟起，功虧一簣（返還半數悟道點）。心魔 ' + Math.round(S.demon), 'bad');
    } else { S.tech[id] = L + 1; log('參悟有成，' + T.n + '第 ' + (L + 1) + ' 重。', 'up'); }
    cb && cb();
  },
  /* ---------- 法體 ---------- */
  bodyCost(b) { return { bone: Math.ceil(3 * (b + 1) ** 1.5), blood: b + 1, p_body: 1 }; },
  bodyTry() {
    const b = S.body; if (b >= Math.min(12, F.mi() + 2)) return toast('淬體已至此境極限');
    const c = Sys.bodyCost(b), ls = Math.round(50 * 2.5 ** b);
    if (!Inv.has(c) || S.ls < ls) return toast('材料或靈石不足');
    Inv.take(c); spendLs(ls, '淬體');
    if (U.r() < Math.max(.35, .8 - .05 * b)) { S.body++; log('百骨齊鳴，淬體第 ' + S.body + ' 重。', 'up'); }
    else log('淬體失敗，材料散去。', 'bad');
  },
  /* ---------- 神魂 ---------- */
  soulPick(id) { if (S.soul.id && S.soul.lv > 0 && S.soul.id !== id) log('散去' + D.SOUL.find(x => x.id === S.soul.id).n + '，改修新圖。'); S.soul = { id, lv: S.soul.id === id ? S.soul.lv : 0, x: 0 }; },
  soulReq: lv => 300 * 1.9 ** lv,
  soulUp() { const cap = (F.mi() + 1) * 2; while (S.soul.lv < cap && S.soul.x >= Sys.soulReq(S.soul.lv)) { S.soul.x -= Sys.soulReq(S.soul.lv); S.soul.lv++; log('神魂觀想至第 ' + S.soul.lv + ' 重。', 'up'); } if (S.soul.lv >= cap) S.soul.x = Math.min(S.soul.x, Sys.soulReq(S.soul.lv)); },
  /* ---------- 器靈 ---------- */
  spReq: lv => 600 * 1.7 ** lv,
  spiritUp() { const g = S.gear[S.eq]; if (!g) return; while (g.sp < 10 && g.sx >= Sys.spReq(g.sp)) { g.sx -= Sys.spReq(g.sp); g.sp++; log(D.ART[g.id].n + '器靈溫養至 ' + g.sp + ' 層。', 'up'); } },
  /* 多餘法寶：熔入本命（轉為器靈經驗，連同它自己溫養過的一半）或分解（退回約一半材料） */
  equip(n) { const g = S.gear[n]; if (!g || n === S.eq) return; const o = S.gear[S.eq]; if (o) { const sp = g.sp, sx = g.sx; g.sp = o.sp; g.sx = o.sx; o.sp = sp; o.sx = sx; } S.eq = n; log('以心血祭煉' + D.ART[g.id].n + '為本命法寶' + (o && g.sp ? '，器靈隨主遷入（' + g.sp + ' 層）。' : '。')); },
  smeltVal(i) { const g = S.gear[i], gr = D.ART[g.id].g; let own = g.sx || 0; for (let l = 0; l < g.sp; l++) own += Sys.spReq(l); return Math.round(500 * 2.4 ** (gr - 1) + own * .5); },
  salvageMats(i) { const r = D.RC.find(x => x.o === S.gear[i].id && x.a === '器'), out = {}; if (r) for (const k in r.i) { const n = Math.floor(r.i[k] / 2); if (n > 0) out[k] = n; } return out; },
  dropGear(i) { S.gear.splice(i, 1); if (S.eq > i) S.eq--; },
  smelt(i) { const g = S.gear[i]; if (!g || i === S.eq || S.eq < 0) return; const v = Sys.smeltVal(i), m = S.gear[S.eq]; Sys.dropGear(i); m.sx += v; log('將' + D.ART[g.id].n + '熔入' + D.ART[m.id].n + '，器靈經驗 +' + U.f(v) + '。', 'up'); Sys.spiritUp(); },
  salvage(i) { const g = S.gear[i]; if (!g || i === S.eq) return; const m = Sys.salvageMats(i); Sys.dropGear(i); for (const k in m) Inv.add(k, m[k], '分解'); log('分解' + D.ART[g.id].n + '，得' + (Object.entries(m).map(([k, n]) => Inv.name(k) + '×' + n).join('、') || '些許殘料') + '。'); },
  feedSpiritN(cid, n) { let k = 0; while (k < n && S.gear[S.eq] && S.gear[S.eq].sp < 10 && Inv.n(cid) > 0) { Sys.feedSpirit(cid); k++; } return k; },
  feedSpirit(cid) { const g = S.gear[S.eq]; if (!g || g.sp >= 10 || !Inv.take({ [cid]: 1 })) return; g.sx += 120 * 2.4 ** (D.IT[cid].g - 1); Sys.spiritUp(); },
  /* ---------- 神通 ---------- */
  skCost(id) { const L = S.sk[id] || 0; return { ls: Math.round(80 * 2.1 ** L), c: { ['c' + Math.min(9, 1 + Math.floor(L * .8))]: 1 + Math.floor(L / 2) } }; },
  skUp(id) {
    const K = D.SK.find(x => x.id === id), L = S.sk[id] || 0;
    if (S.st < K.req || L >= 10) return; const c = Sys.skCost(id);
    if (!Inv.has(c.c) || S.ls < c.ls) return toast('材料不足');
    Inv.take(c.c); spendLs(c.ls, '神通精進'); S.sk[id] = L + 1; log(K.n + '精進至第 ' + (L + 1) + ' 重。', 'up');
  },
  /* ---------- 洞府 ---------- */
  caveCost: lv => ({ ls: Math.round(150 * 3.1 ** (lv - 1)), o: { ['o' + Math.min(5, Math.ceil(lv / 2))]: 2 + lv } }),
  caveUp() {
    if (S.cave.lv >= 9) return; if (S.cave.lv >= F.mi() + 2) return toast('擴建至第 ' + (S.cave.lv + 1) + ' 層需達' + D.MAJ[S.cave.lv - 1].n + '期');
    const c = Sys.caveCost(S.cave.lv); if (!Inv.has(c.o) || S.ls < c.ls) return toast('材料不足');
    Inv.take(c.o); spendLs(c.ls, '洞府擴建'); S.cave.lv++; S.plots.push({}); log('洞府擴建至第 ' + S.cave.lv + ' 層。', 'up');
  },
  veinCost: v => ({ ls: Math.round(400 * 3.4 ** v), c: { ['c' + Math.min(9, v + 1)]: 3 + v } }),
  veinUp() {
    if (S.cave.vein >= 9 || S.cave.vein >= S.cave.lv) return toast('洞府層數不足以承載更高靈脈');
    const c = Sys.veinCost(S.cave.vein); if (!Inv.has(c.c) || S.ls < c.ls) return toast('材料不足');
    Inv.take(c.c); spendLs(c.ls, '靈脈'); S.cave.vein++; log('引得 ' + D.PIN[S.cave.vein - 1] + '靈脈入府。', 'up');
  },
  placeGather() { if (S.cave.gather >= 3 || !Inv.take({ f_gather: 1 })) return; S.cave.gather++; log('佈下聚靈陣（第 ' + S.cave.gather + ' 座）。'); },
  /* ---------- 陣法祭煉 ---------- */
  formSpare: id => Math.max(0, Inv.n(id) - (id === 'f_gather' ? 0 : 1)), // 戰鬥陣法要留一副使用
  formUp(id) {
    const lv = S.formLv[id] || 1; if (lv >= 9) return; if (lv >= S.arts['陣'].lv) return toast('陣階不能超過陣法造詣');
    if (Sys.formSpare(id) < lv) return toast('多餘的陣盤不足'); Inv.take({ [id]: lv }); S.formLv[id] = lv + 1; log(D.FORM[id].n + '祭煉至' + D.PIN[lv] + '。', 'up');
  },
  /* ---------- 藥園 ---------- */
  growT(g) { return 600 * 1.7 ** (g - 1) / (1 + S.cave.vein * .1) / (1 + (S.arts['植'].lv - 1) * .05); },
  plant(i, sid) {
    const p = S.plots[i]; if (!p || p.sd) return; const g = D.IT[sid].g;
    if (g > S.arts['植'].lv + 1) return toast('靈植造詣不足');
    if (!Inv.take({ [sid]: 1 })) return; p.sd = sid; p.t0 = G.now(); p.dur = Sys.growT(g);
  },
  /* 自動播種：S.autoSeed[i] = '' 不自動、'best' 最高可種、或指定種子 id。成熟即採收並重種（離線亦按時間補算，最多 12 小時）*/
  autoPick(i) {
    const want = (S.autoSeed || [])[i]; if (!want) return null; const top = Math.min(9, S.arts['植'].lv + 1);
    const ok = sid => D.IT[sid].g <= top && (Inv.n(sid) > 0 || (S.opt.seedBuy && Sys.mktList.includes(sid) && S.ls >= Sys.price(sid) * 3 && (Sys.buy(sid, 1), Inv.n(sid) > 0)));
    if (want !== 'best') return ok(want) ? want : null;
    for (let g = top; g >= 1; g--) if (Inv.n('s' + g) > 0) return 's' + g;
    if (S.opt.seedBuy) for (let g = top; g >= 1; g--) if (ok('s' + g)) return 's' + g;
    return null;
  },
  autoFarm() {
    if (!S.autoSeed || !S.autoSeed.some(x => x)) return;
    const now = G.now(), floor = now - 12 * 3600e3;
    S.plots.forEach((p, i) => {
      if (!S.autoSeed[i]) return;
      for (let k = 0; k < 300; k++) {
        let t = now;
        if (p.sd) { const done = p.t0 + p.dur * 1000; if (done > now) return; Sys.harvest(i); p = S.plots[i]; if (p.sd) return; t = Math.max(done, floor); }
        const sid = Sys.autoPick(i); if (!sid) return;
        Sys.plant(i, sid); if (!p.sd) return; p.t0 = t; // 從上次成熟的時刻起算
      }
    });
  },
  harvest(i) {
    const p = S.plots[i]; if (!p || !p.sd) return; if ((G.now() - p.t0) / 1000 < p.dur) return;
    const g = D.IT[p.sd].g, lv = S.arts['植'].lv; const n = 2 + U.ri(0, 2) + Math.floor(lv / 3);
    Inv.add('h' + g, n, '藥園'); if (U.r() < .35 + lv * .03) Inv.add(p.sd, 1, '藥園');
    Sys.artXp('植', 10 * g * 1.6 ** (g - 1)); S.stat.harvest++; S.plots[i] = {};
    log('採收' + D.IT['h' + g].n + ' ×' + n);
  },
  /* ---------- 六藝 ---------- */
  artReq: lv => 50 * 2.4 ** (lv - 1),
  artXp(a, x) { const A = S.arts[a]; A.x += x; while (A.lv < 9 && A.x >= Sys.artReq(A.lv)) { A.x -= Sys.artReq(A.lv); A.lv++; log(D.ARTN[a] + '造詣晉升' + D.PIN[A.lv - 1] + '。', 'up'); } },
  craftRate(r) { const lv = S.arts[r.a].lv; return U.cl(.55 + .1 * (lv - r.g), .05, .95); },
  craft(ri, times = 1) {
    const r = D.RC[ri]; let ok = 0, made = 0;
    for (let t = 0; t < times; t++) {
      if (r.g > S.arts[r.a].lv + 1) { toast('造詣不足'); break; }
      if (!Inv.take(r.i)) { if (!t) toast('材料不足'); break; }
      S.stat.craft++;
      if (U.r() < Sys.craftRate(r)) {
        ok++; let n = 1; const lv = S.arts[r.a].lv;
        if (r.a === '丹' && lv > r.g && U.r() < .15 * (lv - r.g)) n = 2;
        n *= r.y || 1; made += n;
        if (D.ART[r.o]) S.gear.push({ id: r.o, sp: 0, sx: 0 });
        else if (D.PUP[r.o]) S.pups.push(r.o);
        else Inv.add(r.o, n, '煉製');
        Sys.artXp(r.a, 12 * r.g * 1.7 ** (r.g - 1));
      } else Sys.artXp(r.a, 4 * r.g * 1.7 ** (r.g - 1));
    }
    if (times) log('開爐 ' + times + ' 次，成 ' + ok + ' 次，得 ' + Inv.name(r.o) + ' ×' + made + '。', ok ? 'up' : 'bad');
  },
  /* ---------- 靈獸 ---------- */
  newPet(kind, r) { const p = { id: S.petSeq++, sp: kind, lv: 1, x: 0, bl: 0, r }; S.pets.push(p); if (S.petOn < 0) S.petOn = p.id; return p; },
  petPow(p) { return F.stats().atk * .3 * (1 + p.lv * .06) * [1, 1.3, 1.7, 2.2, 3][p.bl] * (1 + (S.arts['獸'].lv - 1) * .05) * (p.sp === 'lizard' ? 1.35 : 1); },
  petXp(p, v) { p.x += v; while (p.lv < 60 && p.x >= 30 * 1.25 ** p.lv) { p.x -= 30 * 1.25 ** p.lv; p.lv++; } if (p.lv >= 60) p.x = 0; },
  petFree: p => !!p && p.id !== S.petOn && !S.disp.find(d => d.pid === p.id),
  releaseMats(p) { const m = { blood: 1 + p.bl * 2 + Math.floor(p.lv / 10) }; m['c' + Math.min(9, (p.r || 0) + 1)] = 1 + Math.floor(p.lv / 8); return m; },
  release(p) {
    if (!Sys.petFree(p)) return; const m = Sys.releaseMats(p);
    S.pets.splice(S.pets.indexOf(p), 1); for (const k in m) Inv.add(k, m[k], '放生'); Sys.artXp('獸', 10 * (p.bl + 1));
    log('放生' + D.BEAST[p.sp].n + '（' + p.lv + ' 級），得' + Object.keys(m).map(k => Inv.name(k) + '×' + m[k]).join('、') + '。');
  },
  devourVal(p) { let v = p.x; for (let i = 1; i < p.lv; i++) v += 30 * 1.25 ** i; return Math.round(v * .8 + 40); },
  devourCh(e, f) { return e.sp !== f.sp || e.bl >= 4 ? 0 : f.bl >= e.bl ? .35 : .15; },
  /* 每種留最強一隻（出戰、派遣中的也保留），回傳其餘可處理的靈獸 */
  petExtra(sp) {
    const best = {}; for (const p of S.pets) { const b = best[p.sp]; if (!b || p.bl > b.bl || (p.bl === b.bl && p.lv > b.lv)) best[p.sp] = p; }
    return S.pets.filter(p => (!sp || p.sp === sp) && best[p.sp] !== p && Sys.petFree(p));
  },
  releaseAll(sp) { const L = Sys.petExtra(sp), m = {}; for (const p of L) { const a = Sys.releaseMats(p); for (const k in a) { m[k] = (m[k] || 0) + a[k]; Inv.add(k, a[k], '放生'); } Sys.artXp('獸', 10 * (p.bl + 1)); S.pets.splice(S.pets.indexOf(p), 1); } if (L.length) log('放生 ' + L.length + ' 隻靈獸，得' + Object.keys(m).map(k => Inv.name(k) + '×' + m[k]).join('、') + '。'); },
  devourAll(sp) {
    const L = Sys.petExtra(sp), e = S.pets.find(x => x.id === S.petOn); if (!e || !L.length) return; const lv0 = e.lv, b0 = e.bl;
    for (const f of L) { const ch = Sys.devourCh(e, f); S.pets.splice(S.pets.indexOf(f), 1); Sys.petXp(e, Sys.devourVal(f)); Sys.artXp('獸', 15 * (f.bl + 1)); if (ch && U.r() < ch) e.bl++; }
    log(D.BEAST[e.sp].n + '吞噬了 ' + L.length + ' 隻靈獸，等級 ' + lv0 + ' → ' + e.lv + (e.bl > b0 ? '，血脈覺醒為「' + D.BLOOD[e.bl] + '」' : '') + '。', 'up');
  },
  devour(f) {
    const e = S.pets.find(x => x.id === S.petOn); if (!e || !Sys.petFree(f)) return;
    const lv0 = e.lv, ch = Sys.devourCh(e, f); S.pets.splice(S.pets.indexOf(f), 1); Sys.petXp(e, Sys.devourVal(f)); Sys.artXp('獸', 15 * (f.bl + 1));
    let t = D.BEAST[e.sp].n + '吞噬了' + D.BEAST[f.sp].n + (e.lv > lv0 ? '，升至 ' + e.lv + ' 級' : '，修為增長');
    if (ch && U.r() < ch) { e.bl++; t += '，血脈覺醒為「' + D.BLOOD[e.bl] + '」！'; } else t += '。';
    log(t, 'up'); toast(t);
  },
  petFeedN(p, cid, n) { let k = 0; while (k < n && p.lv < 60 && Inv.n(cid) > 0) { Sys.petFeed(p, cid); k++; } return k; },
  petFeed(p, cid) { if (!p || p.lv >= 60 || !Inv.take({ [cid]: 1 })) return; Sys.petXp(p, 40 * 2.4 ** (D.IT[cid].g - 1)); Sys.artXp('獸', 5 * D.IT[cid].g); },
  awakeCost: p => ({ blood: 2 * (p.bl + 1), ['c' + Math.min(9, p.bl * 2 + 2)]: 2 }),
  awaken(p) {
    if (p.bl >= 4) return; const c = Sys.awakeCost(p); if (!Inv.take(c)) return toast('材料不足');
    const ch = .5 / (p.bl + 1) + (S.arts['獸'].lv - 1) * .03;
    Sys.artXp('獸', 30 * (p.bl + 1) ** 2);
    if (U.r() < ch) { p.bl++; log(D.BEAST[p.sp].n + '血脈覺醒為「' + D.BLOOD[p.bl] + '」！', 'up'); } else log('血脈覺醒未成，精血散去。', 'bad');
  },
  dispatch(p, hrs, r) {
    if (p.id === S.petOn || S.disp.find(d => d.pid === p.id)) return;
    if (r > Sys.unlockedReg()) return;
    if (S.disp.length >= Sys.dispMax()) return toast('同時派遣上限 ' + Sys.dispMax() + ' 隻（御獸造詣提升）');
    S.disp.push({ pid: p.id, end: G.now() + hrs * 3600e3, h: hrs, r }); log(D.BEAST[p.sp].n + '前往' + D.REG[r].n + '尋寶，' + hrs + ' 小時後歸來。');
  },
  /* 派遣收穫（預覽與結算共用）：it 為 [最少, 最多] */
  dispGain(p, h, r) {
    const k = h * (1 + p.bl * .3) * (1 + p.lv * .02) * (p.sp === 'bird' ? 1.5 : 1), t = Math.min(9, r + 1), R = (a, b) => [Math.floor(a * k), Math.ceil(b * k)];
    return { ls: Math.round(200 * 1.3 ** r * k), it: { ['h' + t]: R(3, 6), ['c' + t]: R(1.5, 3), ['s' + t]: R(0, .5), bone: R(2, 4), blood: R(1, 2) }, egg: Math.min(.5, .015 * k) };
  },
  dispMax: () => 1 + Math.floor(S.arts['獸'].lv / 3),
  dispTick() {
    const now = G.now();
    for (const d of S.disp.slice()) {
      if (now < d.end) continue; S.disp.splice(S.disp.indexOf(d), 1);
      const p = S.pets.find(x => x.id === d.pid); if (!p) continue;
      const w = Sys.dispGain(p, d.h, d.r), items = {}, ls = w.ls; gainLs(ls, '派遣');
      for (const id in w.it) { const n = U.ri(w.it[id][0], w.it[id][1]); if (n > 0) { Inv.add(id, n, '派遣'); items[id] = n; } }
      if (U.r() < w.egg) { Inv.add('egg', 1, '派遣'); items.egg = 1; }
      Sys.artXp('獸', 8 * d.h);
      log(D.BEAST[p.sp].n + '尋寶歸來：靈石 ' + ls + Object.keys(items).map(i => '、' + Inv.name(i) + '×' + items[i]).join(''));
    }
  },
  /* ---------- 弟子 ---------- */
  disCost: () => Math.round(200 * 3 ** S.dis.length),
  recruit() {
    if (S.dis.length >= Math.min(8, S.cave.lv)) return toast('洞府容不下更多弟子');
    if (!spendLs(Sys.disCost(), '收徒')) return toast('靈石不足');
    const n = D.DISN.find(x => !S.dis.some(d => d.n === x)) || '無名';
    const d = { n, tal: +(0.6 + U.r() * .9).toFixed(2), lv: 0, x: 0, job: 'herb', acc: 0, inh: 0 };
    S.dis.push(d); log('收' + n + '為徒，資質 ' + d.tal + '。', 'up');
  },
  disRate: d => (D.JOB[d.job] || D.JOB.herb).u * (1 + d.lv * .15) * d.tal, // 每小時件數
  disYield(d) { const r = Sys.unlockedReg(), g = Math.min(9, Math.max(1 + Math.floor(d.lv / 5), r)); return d.job === 'task' ? { con: 1 + Math.floor(r / 2) } : { id: d.job === 'ore' ? 'o' + Math.min(5, Math.ceil(g / 2)) : (d.job === 'hunt' ? 'c' : 'h') + g }; },
  disTick(d, dt) {
    const cult = d.job === 'cult' ? 3 : 1; d.x += dt * .02 * d.tal * cult;
    while (d.lv < 45 && d.x >= 60 * 1.32 ** d.lv) { d.x -= 60 * 1.32 ** d.lv; d.lv++; if (d.lv % 9 === 0) { S.inherit += .03; d.inh++; log('弟子' + d.n + '修至 ' + D.ST[Math.min(d.lv, D.MAXST)].n + '，傳承感悟反哺：悟道速度 +3%。', 'up'); } }
    if (d.job === 'cult') return;
    d.acc += dt / 3600 * Sys.disRate(d);
while (d.acc >= 1) { d.acc--; const y = Sys.disYield(d); d.got = (d.got || 0) + 1; if (y.con) { S.sect.con += y.con; led('con+:弟子', y.con); } else Inv.add(y.id, 1, '弟子'); }
  },
  /* ---------- 宗門 ---------- */
  unlockedReg() { let r = 0; D.REG.forEach((R, i) => { if (S.st >= R.st - 2) r = i; }); return r; },
  /* 懸賞與任務以目前掛機的秘境為準 */
  huntReg() { const u = Sys.unlockedReg(); return S.hunt ? Math.min(u, S.hunt.r) : u; },
  genTasks() {
    const r = Sys.unlockedReg(), t = [], hr = Sys.huntReg();
    const kinds = ['kill', 'give', 'craft'];
    for (let i = 0; i < 3; i++) {
      const k = kinds[i], rr = U.ri(Math.max(0, r - 1), r);
      if (k === 'kill') t.push({ k, r: hr, n: 30 + hr * 5, got: 0, con: 24 + hr * 16 });
      if (k === 'give') { const id = U.pick(['h' + (rr + 1), 'c' + (rr + 1), 'bone']); t.push({ k, id, n: id === 'bone' ? 10 : 4, con: 20 + rr * 16 }); }
      if (k === 'craft') t.push({ k, n: 5, got: 0, base: S.stat.craft, con: 20 + rr * 12 });
    }
    S.sect.tasks = t;
  },
  taskDone(i) {
    const t = S.sect.tasks[i]; if (!t || t.done) return;
    if (t.k === 'give') { if (!Inv.take({ [t.id]: t.n })) return toast('物品不足'); }
    else if (t.k === 'kill' && t.got < t.n) return; else if (t.k === 'craft' && S.stat.craft - t.base < t.n) return;
    t.done = 1; S.sect.con += t.con; gainLs(t.con * 3 * (1 + S.st * .1), '宗門任務'); log('完成宗門任務，貢獻 +' + t.con);
  },
  payToday() { const r = Sys.unlockedReg(); return Math.round(D.RANK[S.sect.rank].pay * 20 * 1.6 * 1.3 ** r); },
  conTotal() { return S.sect.con + (S.sect.spent || 0); },
  promote() {
    const n = D.RANK[S.sect.rank + 1]; if (!n) return;
    if (Sys.conTotal() < n.c || S.st < n.st) return toast('累計貢獻或境界不足');
    S.sect.rank++; log('晉升' + D.SECT + n.n + '。', 'up');
  },
  /* perm 永久加成（價格遞增）；day 每日限購；k 為特殊效果 */
  sectShop: [
    { k: 'lib', perm: 1, n: '藏經閣參研', d: '修煉加成永久 +2%' }, { k: 'drill', perm: 1, n: '演武堂磨礪', d: '攻擊與氣血永久 +2%' },
    { id: 'p_detox', c: 20, day: 10 }, { k: 'ins', c: 60, day: 3, n: '悟道玉簡' }, { k: 'clear', c: 100, day: 1, n: '清瘴令', d: '今日各秘境的掉落遞減歸零，掉落恢復全滿' }, { k: 'dew', c: 150, day: 1, n: '天地靈液', d: '掌天瓶綠液 +1 滴' },
    { id: 'egg', c: 200, day: 1 }, { id: 'p_life', c: 1500, r: 3 }, { id: 'p_wash', c: 6000, r: 4 },
    { id: 'bp1', c: 120 }, { id: 'bp2', c: 600, r: 2 }, { id: 'bp3', c: 2600, r: 3 }, { id: 'bp4', c: 9000, r: 4 }, { id: 'bp5', c: 30000, r: 5 }],
  PERM_MAX: 15,
  sectCost: it => it.perm ? Math.round(100 * 1.5 ** S.sect.perm[it.k]) : it.c,
  sectKey: it => it.id || it.k,
  sectLeft(it) { if (it.perm) return Sys.PERM_MAX - S.sect.perm[it.k]; if (!it.day) return Infinity; const b = S.sect.buy; return b.day === U.day(G.now()) ? it.day - (b.n[Sys.sectKey(it)] || 0) : it.day; },
  insGain: () => Math.round(360 * (1 + (S.soul.id === 'ming' ? S.soul.lv : 0) * .08 + S.inherit)),
  sectBuy(i) {
    const it = Sys.sectShop[i], c = Sys.sectCost(it), d = U.day(G.now()), n = it.n || Inv.name(it.id);
    if (S.sect.rank < (it.r || 0)) return toast('職位不足'); if (Sys.sectLeft(it) <= 0) return toast(it.perm ? '已達上限' : '今日已兌換完'); if (S.sect.con < c) return toast('貢獻不足');
    if (it.k === 'dew' && (!S.fr || S.fr.drops >= 3)) return toast('掌天瓶已滿，先用掉一滴');
    S.sect.con -= c; S.sect.spent = (S.sect.spent || 0) + c; led('con-:兌換', c);
    if (S.sect.buy.day !== d) S.sect.buy = { day: d, n: {} }; if (it.day) S.sect.buy.n[Sys.sectKey(it)] = (S.sect.buy.n[Sys.sectKey(it)] || 0) + 1;
    if (it.perm) S.sect.perm[it.k]++; else if (it.k === 'ins') S.ins += Sys.insGain(); else if (it.k === 'clear') S.farm.n = S.farm.n.map(() => 0); else if (it.k === 'dew') S.fr.drops++; else Inv.add(it.id, 1, '宗門兌換');
    log('以 ' + c + ' 貢獻兌換' + n + '。', 'up');
  },
  /* ---------- 坊市 ---------- */
  mktBase: ['s1', 's2', 's3', 's4', 'h1', 'h2', 'paper', 'wood', 'jade', 'o1', 'o2', 'bone', 'p_heal', 'p_qi', 't_fire'],
  /* 材料取得途徑：依掉落表、藥園、坊市、配方自動整理，回傳 [來源, 說明, 是否已開放] */
  where(id) {
    const out = [], un = Sys.unlockedReg(), R = D.REG, tier = +String(id).slice(1), k = String(id)[0], top = R.length - 1;
    const regs = f => R.map((x, i) => [x, i]).filter(([x, i]) => f(i));
    const dung = (list, how) => list.forEach(([x, i]) => out.push(['秘境・' + x.n, how, i <= un]));
    if (/^[chs]\d$/.test(id)) {
      const rs = regs(i => Math.min(9, i + 1) === tier);
      dung(rs, k === 'c' ? '擊殺妖獸掉落（精英機率高很多）' : k === 'h' ? '擊殺妖獸掉落（精英機率高很多）' : '擊殺妖獸偶爾掉落');
      if (k === 'c') regs(i => Math.min(9, i + 2) === tier).forEach(([x, i]) => out.push(['秘境・' + x.n, '上古遺種（巨獸）必掉 3 顆', i <= un]));
      if (k === 'h') out.push(['洞府・藥園', '種下「' + D.IT['s' + tier].n + '」，成熟後採收', true]);
      if (k === 's') out.push(['洞府・藥園', '採收「' + D.IT['h' + tier].n + '」時有機會回收種子', true]);
    }
    if (/^o\d$/.test(id)) dung(regs(i => Math.min(5, Math.ceil((i + 1) / 2)) === tier), '擊殺妖獸偶爾掉落');
    if (id === 'bone') out.push(['任一秘境', '擊殺妖獸常見掉落（約四分之一）', true]);
    if (id === 'blood') out.push(['任一秘境', '擊殺精英妖獸常掉，一般妖獸偶爾掉', true]);
    if (['paper', 'wood', 'jade'].includes(id)) out.push(['任一秘境', '擊殺妖獸偶爾掉落（較少見）', true]);
    if (Sys.mktBase.includes(id)) out.push(['坊市', '直接購買', true]);
    else { const need = /^c\d$/.test(id) && tier <= 7 ? Math.max(0, tier - 2) : ['o3', 'h3', 'h4'].includes(id) ? 2 : ['o4', 'h5', 'h6'].includes(id) ? 4 : -1;
      if (need >= 0) out.push(['坊市', '宗門職位達「' + D.RANK[need].n + '」後可購買', S.sect.rank >= need]); }
    if (id === 'p_detox') out.push(['宗門・藏經閣', '每日可兌換 10 枚', true], ['秘境・獵妖榜', '每張懸賞 1 枚', S.st >= 13], ['秘境・今日功課', '每件 1 枚', true]);
    if (id === 'egg') out.push(['宗門・藏經閣', '每日可兌換 1 枚', true], ['靈獸派遣', '有機率帶回', true]);
    if (['p_wash', 'p_life', 'egg', 't_thunder'].includes(id) || D.QI[F.mi()] === id || /^bp/.test(id)) out.push(['坊市・拍賣', '每日拍賣有機會出現', true]);
    D.RC.forEach(r => { if (r.o === id) out.push(['百藝・' + D.ARTN[r.a], '自行' + (r.a === '丹' ? '煉製' : '製作') + '（需' + D.PIN[r.g - 1] + '造詣）', r.g <= S.arts[r.a].lv + 1]); });
    return out;
  },
  regDrops(r) { const t = Math.min(9, r + 1); return ['c' + t, 'h' + t, 's' + t, 'o' + Math.min(5, Math.ceil((r + 1) / 2)), 'bone', 'blood', 'paper', 'wood', 'jade']; },
  get mktList() { const r = S.sect.rank, a = Sys.mktBase.slice(); for (let g = 1; g <= Math.min(7, r + 2); g++) a.push('c' + g); if (r >= 2) a.push('o3', 'h3', 'h4'); if (r >= 4) a.push('o4', 'h5', 'h6'); return a; },
  price(id, sell) {
    const b = (D.IT[id] ? D.IT[id].p : 50) * (!sell && D.IT[id] && D.IT[id].t === 'core' ? 1.6 : 1), f = S.mkt.f[id] || 1, pr = S.mkt.pr[id] || 0;
    return Math.max(1, Math.round(sell ? b * f * .55 * (1 - pr) : b * f * (1 + pr * .5)));
  },
  mktTick() {
    const h = Math.floor(G.now() / 3600e3); if (S.mkt.t === h) return; const steps = Math.min(24, h - (S.mkt.t || h - 1)); S.mkt.t = h;
    for (const id in D.IT) { let f = S.mkt.f[id] || 1; for (let k = 0; k < steps; k++) f = U.cl(f * (1 + (U.r() - .5) * .16) + (1 - f) * .08, .6, 1.6); S.mkt.f[id] = f; if (S.mkt.pr[id]) S.mkt.pr[id] *= .9 ** steps; }
  },
  buy(id, n = 1) { for (let k = 0; k < n; k++) { const p = Sys.price(id); if (!spendLs(p, '坊市購買')) { if (!k) toast('靈石不足'); break; } Inv.add(id, 1, '坊市'); S.mkt.pr[id] = Math.min(.6, (S.mkt.pr[id] || 0) + .01); } },
  sell(id, n = 1) { let got = 0; for (let k = 0; k < n; k++) { if (!Inv.take({ [id]: 1 })) break; const p = Sys.price(id, true); gainLs(p, '坊市出售'); got += p; S.mkt.pr[id] = Math.min(.6, (S.mkt.pr[id] || 0) + .02); } if (got) log('售出 ' + Inv.name(id) + '，得靈石 ' + got); },
  genAuction(d) {
    const m = Math.min(8, F.mi() + 1), pool = ['p_wash', 'p_life', 'bp' + m, 'egg', 't_thunder', 's' + Math.min(9, m + 3), Sys.qiId(), 'c' + Math.min(9, m + 2)];
    S.auc = { day: d, lots: pool.sort(() => U.r() - .5).slice(0, 3).map(id => { const q = D.QI.includes(id) ? 10 : 1, v = (D.IT[id] || { p: 500 }).p * q * 1.5 ** F.mi(); return { id, n: id === 't_thunder' ? 3 : q, cur: Math.round(v * .6), max: Math.round(v * (.9 + U.r() * .9)), who: '', done: 0 }; }) };
  },
  bid(i) {
    const L = S.auc.lots[i]; if (!L || L.done) return;
    const my = Math.round(L.cur * 1.1); if (S.ls < my) return toast('靈石不足');
    if (L.max >= my * 1.1 && U.r() < .85) { L.cur = Math.round(Math.min(L.max, my * (1.05 + U.r() * .1))); L.who = U.pick(D.RIVAL); log(L.who + '加價至 ' + L.cur + ' 靈石。'); }
    else { spendLs(my, '拍賣'); L.done = 1; L.cur = my; L.who = '你'; Inv.add(L.id, L.n, '拍賣'); S.stat.auction++; log('落槌！以 ' + my + ' 靈石拍得 ' + Inv.name(L.id) + ' ×' + L.n, 'up'); }
  },
  /* ---------- 成就 ---------- */
  achCheck() { for (const a of D.ACH) if (!S.ach[a[0]] && a[2](S)) { S.ach[a[0]] = G.now(); log('成就：「' + a[0] + '」— ' + a[1], 'up'); toast('成就達成：' + a[0]); } },
  /* ---------- 掛機秘境：離開遊戲時，依離開前的斬妖速度折算擊殺 ---------- */
  AFK_EFF: 1, // 離線斬妖效率（相對於線上）：與線上相同
  afkFarm(a, sec, bag) {
    const kpm = U.cl(a.kpm || 10, 1, 23), n = Math.floor(Math.min(sec, 12 * 3600) / 60 * kpm * Sys.AFK_EFF);
    bag = bag || { ls: 0, exp: 0, items: {}, pets: [], r: a.r };
    for (let i = 0; i < n; i++) { const e = U.r() < F.eliteRate(a.r, a.d); Sys.killLoot(a.r, a.d, e, U.pick(D.REG[a.r].beasts), bag); }
    bag.n = (bag.n || 0) + n; return bag;
  },
  afkTxt(a, bag) { const it = Object.entries(bag.items).filter(x => x[1] > 0); return `掛機${D.REG[a.r].n}第 ${a.d} 層，斬妖 ${bag.n} 隻：靈石 ${U.f(bag.ls)}、修為 ${U.f(bag.exp)}${it.length ? '、' + it.map(([k, v]) => Inv.name(k) + '×' + v).join('、') : ''}。`; },
  /* ---------- 擊殺掉落（即時戰、回合戰、模擬共用）---------- */
  killLoot(r, d, elite, kind, bag) {
    const dm = F.dropMult(r) * (D.REG[r].law === 'blood' ? 1.3 : 1) * (1 + d * .02);
    S.farm.n[r]++; S.stat.kills++;
    const add = (id, n) => { if (n > 0) bag.items[id] = (bag.items[id] || 0) + n; };
    bag.ls += Math.round(1.6 * 1.3 ** r * (1 + d * .03) * (elite ? 4 : 1) * dm);
    bag.exp += F.killExp() * (elite ? 3 : 1) * (D.REG[r].law === 'void' ? 1.5 : 1);
    const ch = (p) => U.r() < p * dm;
    if (ch(elite ? .6 : .12)) add('c' + Math.min(9, r + 1), 1);
    if (ch(elite ? .5 : .1)) add('h' + Math.min(9, r + 1), 1);
    if (ch(.06)) add('s' + Math.min(9, r + 1), 1);
    if (ch(.25)) add('bone', 1);
    if (ch(elite ? .25 : .03)) add('blood', 1);
    if (ch(.07)) add('o' + Math.min(5, Math.ceil((r + 1) / 2)), 1);
    if (ch(.03)) add(U.pick(['paper', 'wood', 'jade']), 1);
    if (S.pets.length + bag.pets.length < 30 && ch(elite ? .004 : .0003)) { bag.pets.push(kind); }
    for (const t of S.sect.tasks) if (t.k === 'kill' && t.r <= r && !t.done) t.got = Math.min(t.n, t.got + 1);
    return bag;
  },
  bankBag(bag, frac = 1, src = '秘境') {
    gainLs(bag.ls * frac, src); const e = bag.exp * frac; S.exp = Math.min(F.req(S.st), S.exp + e); led('exp:擊殺', e);
    for (const k in bag.items) Inv.add(k, Math.floor(bag.items[k] * frac), src);
    if (frac >= 1) for (const k of bag.pets) { const p = Sys.newPet(k, bag.r); log('收服' + D.BEAST[k].n + '幼崽！', 'up'); }
  },
};
