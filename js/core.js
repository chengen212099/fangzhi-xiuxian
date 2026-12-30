'use strict';
/* ===== 核心：狀態、公式、時間、存檔 ===== */
const U = {
  r: () => Math.random(),
  ri: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
  cl: (x, a, b) => x < a ? a : x > b ? b : x,
  pick: a => a[Math.floor(Math.random() * a.length)],
  f(n) {
    n = Number(n) || 0; const s = n < 0 ? '-' : ''; n = Math.abs(n);
    if (n >= 1e12) return s + (n / 1e12).toFixed(2) + '兆';
    if (n >= 1e8) return s + (n / 1e8).toFixed(2) + '億';
    if (n >= 1e4) return s + (n / 1e4).toFixed(n >= 1e6 ? 0 : 1) + '萬';
    return s + (n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n));
  },
  pct: x => (x * 100).toFixed(x < .1 ? 1 : 0) + '%',
  t(sec) { sec = Math.max(0, Math.floor(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? h + '時' + m + '分' : m ? m + '分' + s + '秒' : s + '秒'; },
  day(ms) { const d = new Date(ms); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); },
  esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  soft(x, k) { return x <= k ? x : k + Math.log1p(x - k) * .8; }, // 軟上限
};
let S = null;
const G = { now: () => (G.simNow != null ? G.simNow : Date.now()), listeners: [], sim: false };

function newState() {
  const t = G.now();
  const roll = 4; // 開局固定四靈根（同原著韓立），之後可用洗髓丹洗練
  const els = D.ELEM.slice().sort(() => U.r() - .5).slice(0, roll);
  const ARTS = {}; D.ARTS.forEach(a => ARTS[a] = { lv: 1, x: 0 });
  return {
    v: 1, name: '韓立', created: t, last: t, age: 16, st: 0, exp: 0,
    root: { q: 4, el: els }, ls: 60, inv: { p_heal: 3, h1: 2, s1: 2, paper: 2 },
    tox: 0, demon: 0, injury: 0, reb: 0, lifeB: 0, lifeP: {},
    tech: { k1: 0 }, main: 'k1', ins: 0, inherit: 0,
    body: 0, soul: { id: null, lv: 0, x: 0 },
    cave: { lv: 1, vein: 0, gather: 0 }, plots: [{}, {}, {}],
    arts: ARTS, sk: { sword: 1, fire: 0, thunder: 0, shield: 0, rain: 0, art: 0 },
    gear: [], eq: -1, pups: [], pupOn: -1, formOn: null,
    pets: [], petOn: -1, disp: [], dis: [], petSeq: 1,
    sect: { rank: 0, con: 0, tasks: [], day: '', tour: '', pay: '', perm: { lib: 0, drill: 0 }, buy: { day: '', n: {} } },
    formLv: { f_gather: 1, f_kill: 1, f_guard: 1 }, qiV: 1,
    mkt: { f: {}, pr: {}, t: 0 }, auc: { day: '', lots: [] },
    farm: { day: '', n: [0, 0, 0, 0, 0, 0, 0, 0, 0] }, depthMax: [0, 0, 0, 0, 0, 0, 0, 0, 0], bossWin: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    stat: { kills: 0, boss: 0, giant: 0, craft: 0, reborn: 0, btFail: 0, harvest: 0, tourWin: 0, maxDepth: 0, trib: 0, auction: 0, play: 0, expGot: 0, lsGot: 0, lsSpent: 0 },
    ach: {}, seen: {}, opt: { view: 'tp', autoMinor: true, deeper: true, stopNoPill: true, healAt: .4 },
    log: [], ledger: {},
  };
}
/* 收支帳本（審計用） */
function led(k, v) { if (!S.ledger) S.ledger = {}; S.ledger[k] = (S.ledger[k] || 0) + v; }

/* ---- 物品 ---- */
const Inv = {
  n: id => S.inv[id] || 0,
  add(id, n = 1, src) { if (n <= 0) return; S.inv[id] = (S.inv[id] || 0) + n; if (src) led('item:' + src, n); },
  has(m) { for (const k in m) if ((S.inv[k] || 0) < m[k]) return false; return true; },
  take(m) { if (!Inv.has(m)) return false; for (const k in m) { S.inv[k] -= m[k]; if (S.inv[k] <= 0) delete S.inv[k]; } return true; },
  name: id => (D.IT[id] || D.ART[id] || D.PUP[id] || D.FORM[id] || { n: id }).n,
};
function gainLs(v, src) { v = Math.floor(v); S.ls += v; S.stat.lsGot += v; led('ls+:' + src, v); }
function spendLs(v, src) { v = Math.ceil(v); if (S.ls < v) return false; S.ls -= v; S.stat.lsSpent += v; led('ls-:' + src, v); return true; }

/* ---- 公式 ---- */
const F = {
  /* 以「單層目標修煉秒數」反推：煉氣約一兩日，築基每層約一日，其後每層 ×1.147 */
  // 煉氣期逐層加重（第一層不變、第十三層 ×9），讓築基落在第 3～4 天；築基後 ×1.2 保持後期節奏
  req: i => 1.13 ** i * (i <= 12 ? 120 * 1.42 ** i * (1 + 8 * i / 12) : 58000 * 1.147 ** (i - 13) * 1.2),
  base: i => 1.13 ** i,
  mi: () => D.ST[S.st].mi,
  lifeMax: () => D.MAJ[F.mi()].life + S.lifeB,
  rootM: () => D.ROOTQ[S.root.q].m,
  bonusParts() {
    const t = D.TECH.find(x => x.id === S.main);
    const gath = F.form('f_gather');
    const p = {
      功法: t ? (S.tech[t.id] || 0) * t.per : 0, 洞府: (S.cave.lv - 1) * .05, 靈脈: S.cave.vein * .12, 聚靈陣: gath,
      觀想: S.soul.id === 'ming' ? S.soul.lv * .04 : 0, 藏經閣: S.sect.perm.lib * .02,
    };
    return p;
  },
  /* 陣法效果：lv 陣階（聚靈陣另看已佈座數） */
  form(id, lv = S.formLv[id] || 1) { return id === 'f_gather' ? ([0, .15, .25, .32][S.cave.gather] || 0) * (1 + .15 * (lv - 1)) : id === 'f_kill' ? .25 * (1 + .25 * (lv - 1)) : .15 + .02 * (lv - 1); },
  petKinds: () => new Set(S.pets.map(p => p.sp)).size,
  mult() {
    const p = F.bonusParts(); let sum = 0; for (const k in p) sum += p[k];
    let m = F.rootM() * (1 + U.soft(sum, 2)) * (1 + S.reb * .05);
    return m;
  },
  rate() { return F.base(S.st) * F.mult(); },
  /* 戰鬥屬性 */
  stats() {
    const i = S.st, g = S.eq >= 0 ? S.gear[S.eq] : null, A = g ? D.ART[g.id] : null;
    const sp = g ? g.sp : 0;
    const gui = S.soul.id === 'gui' ? S.soul.lv : 0, hong = S.soul.id === 'hong' ? S.soul.lv : 0, ming = S.soul.id === 'ming' ? S.soul.lv : 0;
    const k = (1 + F.petKinds() * .02) * (1 + S.sect.perm.drill * .02);
    const atk = 10 * k * 1.27 ** i * (1 + (A ? A.atk * (1 + sp * .08) : 0)) * (1 + S.body * .04);
    const hp = 120 * k * 1.27 ** i * (1 + S.body * .15) * (1 + gui * .06);
    const dr = Math.min(.6, S.body * .03 + (A ? A.def : 0));
    return { atk, hp, dr, crit: .08 + ming * .01, cdm: 1.6 + hong * .05, skm: 1 + hong * .07, shm: 1 + gui * .08, spirit: sp };
  },
  power() { const s = F.stats(); return Math.round(s.atk * 6 + s.hp * .6 + s.dr * 2000 * 1.27 ** S.st / 10); },
  skMult(id) { return 1 + (S.sk[id] || 0) * .12; },
  /* 妖獸 */
  enemy(r, d, elite, kind) {
    const eff = Math.min(D.REG[r].st + d * .45, 60);
    const B = D.BEAST[kind] || {};
    let hp = 50 * 1.27 ** eff, atk = 4.5 * 1.27 ** eff;
    if (B.tank) { hp *= 1.4; atk *= .85; }
    if (elite) { hp *= 3; atk *= 1.6; }
    return { hp, atk, eff };
  },
  eliteRate: (r, d) => Math.min(.05 + d * .02 + (D.REG[r].law === 'mist' ? .1 : 0), .45),
  dropMult(r) { return 1 / (1 + S.farm.n[r] / 1500); },
  killExp: () => F.rate() * 1.8,
};

/* ---- 日誌與事件 ---- */
function log(m, c = '') { S.log.unshift({ t: G.now(), m, c }); if (S.log.length > 80) S.log.length = 80; G.emit && G.emit('log'); }
function toast(m) { if (!G.sim && typeof UI !== 'undefined') UI.toast(m); }
G.emit = (e) => { for (const f of G.listeners) f(e); };

/* ---- 每日刷新 ---- */
function daily() {
  const d = U.day(G.now());
  if (S.farm.day !== d) { S.farm.day = d; S.farm.n = S.farm.n.map(() => 0); S.farm.b = [0, 0, 0, 0, 0, 0, 0, 0, 0]; }
  if (S.sect.day !== d) { S.sect.day = d; Sys.genTasks(); }
  if (S.sect.pay !== d) { S.sect.pay = d; const p = Sys.payToday(); gainLs(p, '宗門俸祿'); log('領取宗門俸祿 ' + U.f(p) + ' 靈石（' + D.RANK[S.sect.rank].n + '）'); }
  if (S.auc.day !== d) Sys.genAuction(d);
}

/* ---- 主時間推進（線上與離線共用）---- */
function advance(dt, mode) { // mode: 'on' 線上打坐, 'bat' 戰鬥中, 'off' 離線
  const eff = mode === 'bat' ? .25 : 1; // 離線與線上收益相同（玩家選擇：不必為了修煉一直開著遊戲）
  // 修為
  if (S.st < D.MAXST || S.exp < F.req(S.st)) {
    const g = F.rate() * dt * eff; S.exp += g; S.stat.expGot += g; led('exp:打坐', g);
  }
  const cap = F.req(S.st) * (S.st >= D.MAXST ? 1 : 1.0);
  if (S.exp > cap) S.exp = cap;
  if (S.opt.autoMinor && S.exp >= cap) Sys.tryMinor(true);
  if (S.opt.autoMajor && !G.sim && S.exp >= cap && Sys.isMajorGate() && !(typeof Bat !== 'undefined' && Bat.fighting())) { // 大境界自動衝擊瓶頸：依設定服丹，丹藥不足就等
    const M = D.MAJ[D.ST[S.st + 1].mi], n = Math.min(3, S.opt.majorPills ?? 1); if (!M.pill || Inv.n(M.pill) >= n) Sys.tryMajor(M.pill ? n : 0);
  }
  // 悟道點、神魂、器靈
  const ming = S.soul.id === 'ming' ? S.soul.lv : 0;
  S.ins += dt * .05 * (1 + ming * .08 + S.inherit);
  if (S.soul.id) { S.soul.x += dt * .1; Sys.soulUp(); }
  if (S.eq >= 0) { const g = S.gear[S.eq]; g.sx = (g.sx || 0) + dt * .08; Sys.spiritUp(); }
  // 狀態
  S.tox = U.cl(S.tox - dt / D.TOX.sec, 0, D.TOX.max);
  if (S.opt.autoPill && S.exp < F.req(S.st) && S.tox + D.TOX.pill <= D.TOX.max && Inv.n(Sys.qiId())) Sys.eatQi(Sys.qiId(), 1, true);
  S.demon = Math.max(0, S.demon - dt / 180);
  S.injury = 0; // 負傷系統已取消
  S.opt.deeper = true; S.opt.stopNoPill = true; S.opt.afk = true; // 固定開啟，不再讓玩家勾選
  // 弟子
  for (const p of S.dis) Sys.disTick(p, dt);
  // 壽元
  S.age += dt / 7200; // 現實 2 小時 ≈ 1 年
  if (S.age >= F.lifeMax()) Sys.reborn();
  S.stat.play += dt;
}
G.tick = function (dt) {
  daily();
  advance(dt, 'on'); // 線上不論打坐或秘境戰鬥，修煉皆為全速
  Sys.autoFarm(); Sys.dispTick();
  Sys.mktTick();
  Sys.achCheck();
  S.last = G.now();
};

/* ---- 離線結算 ---- */
function offline(afk) {
  const now = G.now(); let dt = (now - S.last) / 1000;
  if (dt < 30) return null;
  const capped = Math.min(dt, 12 * 3600);
  const e0 = S.exp, st0 = S.st, ls0 = S.ls, inv0 = JSON.stringify(S.inv);
  let left = capped;
  while (left > 0) { const step = Math.min(60, left); advance(step, 'off'); left -= step; }
  Sys.dispTick(); Sys.autoFarm();
  S.last = now;
  const gained = S.st > st0 ? '突破至 ' + D.ST[S.st].n : '修為 +' + U.f(S.exp - e0);
  return { dt, capped, txt: '閉關 ' + U.t(dt) + (dt > capped ? '（僅計 12 小時）' : '') + '，全額結算：' + gained + (S.ls !== ls0 ? '，靈石 ' + (S.ls - ls0 >= 0 ? '+' : '') + U.f(S.ls - ls0) : '') + '。' };
}

/* ---- 存檔 ---- */
const KEY = 'xianmo_save_v1';
const Save = {
  ok: true,
  get(k) { try { return localStorage.getItem(k); } catch (e) { Save.ok = false; return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { Save.ok = false; return false; } },
  write() { if (G.sim) return; S.last = G.now();
    // 秘境中存檔時，一併記下尚未結算的戰利品；若遊戲被關掉，下次開啟時自動補結算
    const B = typeof Bat !== 'undefined' && Bat.B; if (S.hunt && B && B.kind === 'rt' && !B.over && B.r === S.hunt.r) { S.hunt.d = B.d; if (B.t > 60) S.hunt.kpm = B.kills / B.t * 60; }
    Save.set(KEY, JSON.stringify(S)); },
  backup() { if (G.sim) return; const i = Math.floor(G.now() / 6e5) % 3; Save.set(KEY + '_bak' + i, JSON.stringify({ t: G.now(), s: S })); },
  backups() { const r = []; for (let i = 0; i < 3; i++) { const v = Save.get(KEY + '_bak' + i); if (v) try { const o = JSON.parse(v); r.push({ i, t: o.t, st: o.s.st }); } catch (e) { } } return r.sort((a, b) => b.t - a.t); },
  restore(i) { const v = Save.get(KEY + '_bak' + i); if (!v) return false; S = migrate(JSON.parse(v).s); Save.write(); return true; },
  load() { const v = Save.get(KEY); if (!v) return null; try { return migrate(JSON.parse(v)); } catch (e) { return null; } },
  exp() { const j = JSON.stringify(S); return 'XM1.' + btoa(unescape(encodeURIComponent(j))); },
  imp(txt) {
    txt = txt.trim(); if (!txt.startsWith('XM1.')) throw new Error('格式不符');
    const o = JSON.parse(decodeURIComponent(escape(atob(txt.slice(4)))));
    if (typeof o.st !== 'number' || !o.inv) throw new Error('存檔內容不完整');
    S = migrate(o); Save.write();
  },
};
function migrate(o) { // 補齊新欄位，舊檔永遠可讀
  const n = newState();
  if (o.qiV === undefined && o.inv) { // 丹藥改制：舊的黃龍丹、金髓丸換成目前境界的修煉丹，舊丹毒清空
    const a = o.inv.p_qi || 0, b = o.inv.p_qi2 || 0, id = D.QI[D.ST[U.cl(o.st | 0, 0, D.MAXST)].mi]; delete o.inv.p_qi; delete o.inv.p_qi2; if (a + b) o.inv[id] = a + b * 2; o.tox = 0;
  }
  for (const k in n) if (o[k] === undefined) o[k] = n[k];
  for (const k of ['stat', 'opt', 'sect', 'cave', 'sk', 'arts']) for (const j in n[k]) if (o[k][j] === undefined) o[k][j] = n[k][j];
  o.st = U.cl(o.st | 0, 0, D.MAXST);
  return o;
}
