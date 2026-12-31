'use strict';
/* ===== 繪圖插槽 =====
   放入 img/ 的圖檔並在此登記，即取代對應的程序繪製；未登記者沿用水墨程序繪圖。
   idle  ：洞府打坐主畫面（16:10 左右，建議 1600×1000）
   hero  ：修煉頁的主角立繪卡
   sect  ：宗門頁頂部的山門橫幅
   reg0–reg8：九處秘境的地面貼圖（可無縫拼接的方形圖，建議 1024×1024） */
const ASSETS = {
  idle: 'img/idle.webp', hero: 'img/hero.webp', sect: 'img/sect.webp',
  reg0: 'img/reg0.webp', reg1: 'img/reg1.webp', reg2: 'img/reg2.webp', reg3: 'img/reg3.webp', reg4: 'img/reg4.webp',
  b_hero_side: 'img/b_hero_side.webp',
  b_wolf: 'img/b_wolf.webp', b_boar: 'img/b_boar.webp', b_bird: 'img/b_bird.webp', b_snake: 'img/b_snake.webp',
  b_spider: 'img/b_spider.webp', b_toad: 'img/b_toad.webp', b_bear: 'img/b_bear.webp',
  b_lizard: 'img/b_lizard.webp', b_golem: 'img/b_golem.webp', b_demon: 'img/b_demon.webp',
  b_boss0: 'img/boss0.webp', b_boss1: 'img/boss1.webp', b_boss2: 'img/boss2.webp', b_boss3: 'img/boss3.webp', b_boss4: 'img/boss4.webp',
  b_boss5: 'img/boss5.webp', b_boss6: 'img/boss6.webp', b_boss7: 'img/boss7.webp', b_boss8: 'img/boss8.webp', b_giant: 'img/giant.webp',
  p_pine: 'img/p_pine.webp', p_rock: 'img/p_rock.webp', p_grass: 'img/p_grass.webp',
  p_dead: 'img/p_dead.webp', p_reed: 'img/p_reed.webp', p_snowpine: 'img/p_snowpine.webp', p_ice: 'img/p_ice.webp', p_vent: 'img/p_vent.webp',
  p_pillar: 'img/p_pillar.webp', p_crystal: 'img/p_crystal.webp', p_sword: 'img/p_sword.webp', p_bones: 'img/p_bones.webp',
  sky0: 'img/sky0.webp', sky1: 'img/sky1.webp', sky2: 'img/sky2.webp', fp_hands: 'img/fp_hands.webp',
  reg5: 'img/reg5.webp', reg6: 'img/reg6.webp', reg7: 'img/reg7.webp', reg8: 'img/reg8.webp',
};
window.ASSETS = ASSETS;
/* 彩繪圖示：img/i/<編號>.webp；有登記的用彩繪，其餘沿用程序繪製 */
Art.ICO = new Set('a1 a2 a3 a4 a5 a6 a7 a8 blood bone bp1 bp2 bp3 bp4 bp5 bp6 bp7 bp8 bug c1 c2 c3 c4 c5 c6 c7 c8 c9 egg f_gather f_guard f_kill h1 h2 h3 h4 h5 h6 h7 h8 h9 jade ls o1 o2 o3 o4 o5 p_body p_calm p_detox p_heal p_heal2 p_life p_qi p_qi2 p_qi3 p_qi4 p_qi5 p_qi6 p_qi7 p_qi8 p_qi9 p_wash paper q1 q2 q3 q4 s1 s2 s3 s4 s5 s6 s7 s8 s9 sk_art sk_blink sk_eye sk_fire sk_luo sk_rain sk_shield sk_sword sk_thunder so_gui so_hong so_ming t_escape t_fire t_guard t_thunder tech token wood zt'.split(' '));
Art.ico = id => Art.ICO.has(id) ? 'img/i/' + id + '.webp' : '';
{ const i0 = Art.icon; Art.icon = function (id) { return Art.ico(id) || i0.call(Art, id); }; }
Art.pics = {};
Art.pic = k => { const u = ASSETS[k]; if (!u) return null; let p = Art.pics[k]; if (!p) { p = Art.pics[k] = new Image(); p.src = u; } return p.complete && p.naturalWidth ? p : null; };
{
  const g0 = Art.ground; Art.ground = function (ri) { return Art.pic('reg' + (D.REG[ri] ? D.REG[ri].tex : ri)) || g0.call(Art, ri); };
  const cover = (g, im, W, H) => { const k = Math.max(W / im.width, H / im.height), w = im.width * k, h = im.height * k; g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); };
  /* 遠景：彩霞山、血色禁地、慕蘭草原用彩繪長卷（左右鏡像相接，環視時不見接縫） */
  const m0 = Art.mountains; Art.mountains = function (g, W, H, R, off = 0, hz = H * .5) {
    const im = R.tex < 3 && Art.pic('sky' + R.tex); if (!im) return m0.call(Art, g, W, H, R, off, hz);
    const h = hz * 1.12, w = Math.max(W * .6, h * im.width / im.height); let i = Math.floor(off / w);
    g.fillStyle = R.sky[1]; g.fillRect(0, 0, W, hz + 2);
    g.save(); g.beginPath(); g.rect(0, 0, W, hz + 2); g.clip();
    for (let x = i * w - off; x < W; x += w, i++) { g.save(); if (i & 1) { g.translate(x + w, 0); g.scale(-1, 1); } else g.translate(x, 0); g.drawImage(im, 0, 0, w + 1, h); g.restore(); }
    const mist = g.createLinearGradient(0, hz * .74, 0, hz); mist.addColorStop(0, Art.rgba(R.sky[1], 0)); mist.addColorStop(1, Art.rgba(R.sky[1], 1)); g.fillStyle = mist; g.fillRect(0, hz * .74, W, hz * .26 + 2);
    g.restore();
  };
  /* 戰鬥主角：彩繪立繪＋程序動作（位移、傾斜、呼吸、揮斬弧光） */
  const h0 = Art.hero;
  Art.hero = function (g, x, y, s, dir, st = {}) {
    const im = !st.robe && st.mode !== 'sit' && Art.pic('b_hero_side');
    if (!im) return h0.call(Art, g, x, y, s, dir, st);
    const t = st.t || 0, a = U.cl(st.a ?? 1, 0, 1), m = st.mode || 'idle', [dx] = Art.dirVec(dir), side = dx < -.2 ? -1 : 1;
    const H = 64 * s, W = H * im.width / im.height;
    let ox = 0, oy = 0, rot = 0, sy = 1;
    if (m === 'walk') { oy = -Math.abs(Math.sin(t * 9)) * 2.4 * s; rot = Math.sin(t * 9) * .035; }
    else if (m === 'atk') { const k = Math.sin(a * Math.PI); ox = k * 7 * s; rot = .12 * k - .05; }
    else if (m === 'hurt') { const k = 1 - a; ox = -k * 5 * s; rot = -.16 * k; }
    else sy = 1 + Math.sin(t * 2.2) * .012;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(10,12,10,.28)'; g.beginPath(); g.ellipse(0, 0, W * .32, 4.5 * s, 0, 0, 7); g.fill();
    g.scale(side, 1); g.translate(ox, oy); g.rotate(rot); g.scale(1, sy);
    g.drawImage(im, -W * .5, -H, W, H);
    if (m === 'atk' && a > .15 && a < .9) { // 劍光弧
      const k = (a - .15) / .75; g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(200,245,235,${.75 * (1 - k)})`; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) { g.lineWidth = (5 - i * 1.5) * s; g.beginPath(); g.arc(W * .15, -H * .45, (26 + i * 5) * s, -1.6 + k * .8, -.1 + k * 1.6); g.stroke(); }
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
  };
  /* 戰鬥妖獸：彩繪圖＋程序動作。h＝圖高（以 s 為單位），face＝原圖朝向（-1 朝左），fly＝浮空 */
  const BS = { wolf: { h: 36 }, boar: { h: 36 }, bird: { h: 40, fly: 1 }, snake: { h: 30 }, spider: { h: 30 }, toad: { h: 31 }, bear: { h: 44 }, lizard: { h: 28 }, golem: { h: 50 }, demon: { h: 44 },
    giant: { h: 40 }, boss0: { h: 44 }, boss1: { h: 50 }, boss2: { h: 52 }, boss3: { h: 46 }, boss4: { h: 54 }, boss5: { h: 40 }, boss6: { h: 54 }, boss7: { h: 54 }, boss8: { h: 58 } };
  /* 地物：有圖就用彩繪圖（h＝圖高，以 s 為單位），沒有就用程式畫 */
  const PS = { pine: 115, rock: 34, grass: 22, dead: 100, reed: 46, snowpine: 118, ice: 50, vent: 34, pillar: 78, crystal: 54, sword: 56, bones: 38 }, p0 = Art.prop;
  Art.prop = function (g, k, x, y, s, R, t, v = .5) {
    const im = PS[k] && Art.pic('p_' + k); if (!im) return p0.call(Art, g, k, x, y, s, R, t, v);
    const H = PS[k] * (.85 + v * .3) * s, W = H * im.width / im.height;
    g.save(); g.translate(x, y); g.fillStyle = 'rgba(20,20,20,.16)'; g.beginPath(); g.ellipse(0, 0, W * .38, Math.max(3, H * .06), 0, 0, 7); g.fill();
    if (k === 'grass' || k === 'reed') g.rotate(Math.sin(t * 1.3 + v * 9) * .03); if (v > .5) g.scale(-1, 1); g.drawImage(im, -W / 2, -H * .97, W, H); g.restore();
  };
  const b0 = Art.beast;
  Art.beast = function (g, kind, x, y, s, dir, st = {}, col, elite) {
    const cfg = (!col || kind === 'giant') && BS[kind], im = cfg && Art.pic('b_' + kind); // 巨獸也帶顏色參數，仍用彩繪圖
    if (!im) return b0.call(Art, g, kind, x, y, s, dir, st, col, elite);
    const t = st.t || 0, m = st.mode || 'walk', a = U.cl(st.a ?? 0, 0, 1), [dx] = Art.dirVec(dir), side = dx > .2 ? -1 : 1;
    const H = cfg.h * s, W = H * im.width / im.height;
    let ox = 0, oy = 0, rot = 0, sx = 1, sy = 1;
    if (cfg.fly) oy = -14 * s + Math.sin(t * 5) * 3 * s;
    if (m === 'walk') { const p = Math.sin(t * (kind === 'snake' ? 5 : 10)); if (kind === 'snake') sx = 1 + p * .04; else { oy -= Math.abs(p) * 1.8 * s; rot = p * .03; } }
    else if (m === 'atk') { const k = Math.sin(a * Math.PI); ox = -k * 8 * s; rot = -k * .1; sy = 1 + k * .05; }
    else if (m === 'hurt') ox = (Math.random() - .5) * 4 * s;
    else { sy = 1 + Math.sin(t * 2.5) * .02; }
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(15,15,12,.28)'; g.beginPath(); g.ellipse(0, 0, W * .34, 5 * s, 0, 0, 7); g.fill();
    if (elite) { const gr = g.createRadialGradient(0, -H * .45 + oy, 2, 0, -H * .45 + oy, H * .8); gr.addColorStop(0, 'rgba(230,170,60,0)'); gr.addColorStop(.6, 'rgba(230,170,60,.22)'); gr.addColorStop(1, 'rgba(230,170,60,0)'); g.fillStyle = gr; g.fillRect(-H, -H * 1.5 + oy, H * 2, H * 2); }
    g.scale(side, 1); g.translate(ox, oy); g.rotate(rot); g.scale(sx, sy);
    g.drawImage(im, -W / 2, -H, W, H);
    if (st.hit > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = st.hit * .45; g.drawImage(im, -W / 2, -H, W, H); }
    g.restore();
  };
  const hook = () => {
    for (const k in ASSETS) if (!/^reg/.test(k)) Art.pic(k); // 預載主畫面圖
    const di = Bat.drawIdle; Bat.drawIdle = function (g, W, H, fp) {
      const im = !fp && Art.pic('idle'); if (!im) return di.call(Bat, g, W, H, fp);
      const k = Math.max(W / im.width, H / im.height), w = im.width * k, h = im.height * k, ox = (W - w) / 2, oy = (H - h) / 2, t = Bat.T || 0;
      g.drawImage(im, ox, oy, w, h);
      // 靈氣流光與光點
      const cx = ox + 650 * k, cy = oy + 500 * k;
      for (let i = 0; i < 26; i++) { const a = t * (.35 + (i % 3) * .1) + i * 2.4, r = (90 + (i % 6) * 28) * k; Art.orb(g, cx + Math.cos(a) * r, cy - 60 * k + Math.sin(a) * r * .5 - ((t * 20 + i * 37) % 160) * k * .4, (1.6 + (i % 3)) * Math.max(.7, k), i % 4 ? '#bfeee0' : '#f4d27a'); }
      if (Bat.flare > 0) { g.globalAlpha = Bat.flare; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,230,160,0)'); gr.addColorStop(.5, 'rgba(255,230,160,.7)'); gr.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = gr; g.fillRect(cx - 50 * k, 0, 100 * k, H); g.globalAlpha = 1; }
    };
    const pc = UI.P.cult; UI.P.cult = () => (Art.pic('hero') ? `<div class="pcard"><img class="hero-img" style="object-position:50% 18%" alt="${U.esc(S.name)}立繪" src="${ASSETS.hero}"><div class="plab"><b>${U.esc(S.name)}・${D.ST[S.st].n}</b><span>${D.MAJ[F.mi()].n}期・壽元 ${F.lifeMax()} 載・${S.root.el.join('')}${D.ROOTQ[S.root.q].n}</span></div></div>` : '') + pc();
    const ps = UI.P.sect; UI.P.sect = () => (Art.pic('sect') ? `<div class="pcard"><img class="hero-img" alt="${D.SECT}山門" src="${ASSETS.sect}"><div class="plab"><b>${D.SECT}・${D.RANK[S.sect.rank].n}</b><span>山門石階，坊市燈火——宗門日常與生計都在這裡。</span></div></div>` : '') + ps();
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', hook); else setTimeout(hook);
}
