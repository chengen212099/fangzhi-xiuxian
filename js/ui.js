'use strict';
/* 只在內容改變時才重繪（戰鬥疊層每幀呼叫） */
Object.defineProperty(Element.prototype, '_set', { set(h) { if (this._h !== h) { this._h = h; this.innerHTML = h; } } });
/* ===== 介面 ===== */
const $ = id => document.getElementById(id);
const UI = {
  kanji: { cult: '修', dao: '法', realm: '境', cave: '府', craft: '藝', pet: '獸', sect: '宗', mkt: '市', bag: '囊', story: '傳', road: '途' },
  tab: 'cult', sub: { craft: '丹', dao: '神通' }, down: false, sel: {},
  tabs: [['cult', '修煉'], ['dao', '功法'], ['realm', '秘境'], ['cave', '洞府'], ['craft', '百藝'], ['pet', '靈獸'], ['sect', '宗門'], ['mkt', '坊市'], ['bag', '行囊'], ['road', '道途']],
  img: (id, s = 40) => Art.ico(id) ? `<img alt="" src="${Art.ico(id)}" style="width:${s}px;height:${s}px;vertical-align:middle;margin-right:8px">` : '',
  skBg: id => Art.ico('sk_' + id) ? ` pic" style="background-image:url(${Art.ico('sk_' + id)})` : '',
  ic: (id, n) => `<span class="it"><img alt="" src="${Art.icon(id)}">${U.esc(Inv.name(id))}${n != null ? '×' + n : ''}</span>`,
  need(m) { return Object.entries(m).map(([k, v]) => `<span class="it src ${Inv.n(k) >= v ? '' : 'bad'}" data-a="where" data-x="${k}" role="button" tabindex="0"><img alt="" src="${Art.icon(k)}">${U.esc(Inv.name(k))} ${Inv.n(k)}/${v}</span>`).join(' '); },
  q: k => `<button class="q" data-a="help" data-x="${k}" aria-label="說明">?</button>`,
  btn: (a, x, t, cls = '', dis = false) => `<button class="${cls}" data-a="${a}" data-x="${x}"${dis ? ' disabled' : ''}>${t}</button>`,
  toast(m) { const d = document.createElement('div'); d.textContent = m; $('toast').appendChild(d); setTimeout(() => d.remove(), 2600); },
  petCore: {}, dispR: {}, num: {},
  /* 數量輸入框：值記在 UI.num[key]，重繪不會遺失 */
  numIn: (key, def, lab) => `<input type="number" inputmode="numeric" min="1" step="1" data-a="num" data-x="${key}" value="${UI.num[key] || def}" aria-label="${lab}" style="width:76px">`,
  numOf: (key, def) => Math.max(1, Math.floor(+UI.num[key] || def)),
  cores: () => ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'].filter(c => Inv.n(c)),
  feedRow(key, cur, selA, act, word, dis) {
    const cs = UI.cores(); if (!cs.length) return '<span class="mute">沒有妖丹可用。</span>'; const c = cs.includes(cur) ? cur : cs[cs.length - 1];
    return `<span style="display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap"><select data-a="${selA}" data-x="${key}" aria-label="選擇妖丹">${cs.map(k => `<option value="${k}"${k === c ? ' selected' : ''}>${D.IT[k].n}（${U.f(Inv.n(k))}）</option>`).join('')}</select>${UI.numIn('f' + key, 10, word + '數量')}${UI.btn(act, key + ':' + c + ':n', dis ? '已滿' : word, 'sm', dis)}${UI.btn(act, key + ':' + c + ':all', '全部', 'ghost sm', dis)}</span>`;
  },
  skNew: () => D.SK.some(K => S.st >= K.req && !(S.sk[K.id] || 0) && (K.id !== 'art' || S.gear.length) && (() => { const c = Sys.skCost(K.id); return S.ls >= c.ls && Inv.has(c.c); })()),
  modal(html) { $('mbox').innerHTML = html + '<div class="row" style="margin-top:14px;justify-content:flex-end"><button data-a="close">收起</button></div>'; $('modal').style.display = 'flex'; },
  close() { $('modal').style.display = 'none'; },
  askName() { // 第一次進入：自訂角色名字
    UI.modal(`<h3>放置修仙</h3><p>你是越國五里溝出身的凡人少年，四靈根，資質平平，身上只有一只來歷不明的綠色小瓶。</p>
      <label style="display:block;margin:12px 0 4px">你的名字</label>
      <div class="row" style="gap:8px"><input id="nmIn" maxlength="8" value="${U.esc(S.name)}" autocomplete="off" style="flex:1;padding:8px 12px;border-radius:10px;border:1px solid var(--line2);background:var(--card2);font-size:18px">
      <button class="gold" id="nmOk">踏入仙途</button></div>
      <p class="mute" style="font-size:13px;margin-top:8px">一至八個字，之後可在「道途」分頁更改。打坐自會積累修為；修為圓滿後衝擊瓶頸。入秘境斬妖可得靈石與材料。點擊任意「?」查看說明。</p>`);
    const inp = $('nmIn'), ok = () => { const v = inp.value.replace(/[<>"'&\s]/g, '').slice(0, 8); if (!v) return UI.toast('請輸入名字'); S.name = v; S.nameSet = 1; Save.write(); UI.close(); UI.render(); UI.toast('歡迎，' + v); };
    $('nmOk').onclick = ok; inp.onkeydown = e => { if (e.key === 'Enter') ok(); };
  },
  summary(s) {
    const items = (s.items || []).map(([k, v]) => UI.ic(k, v)).join(' ');
    const pets = (s.pets || []).map(k => `<span class="it"><img alt="" src="${Art.petIcon(k, 0)}">${D.BEAST[k].n}幼崽</span>`).join(' ');
    UI.modal(`<h3>${U.esc(s.title)}</h3><div class="kv">${(s.rows || []).map(r => `<span>${r[0]}</span><span>${r[1]}</span>`).join('')}</div>${items ? '<p>' + items + '</p>' : ''}${pets ? '<p>' + pets + '</p>' : ''}${s.note ? '<p class="mute">' + U.esc(s.note) + '</p>' : ''}`);
    UI.render();
  },
  /* ---------- 頂部 ---------- */
  bar() {
    const st = D.ST[S.st], req = F.req(S.st), lm = F.lifeMax(), warn = S.age > lm * .85;
    const rate = F.rate(), left = S.st >= D.MAXST ? 0 : Math.max(0, req - S.exp) / Math.max(1e-9, rate);
    const nx = D.ST[S.st + 1];
    $('bar').innerHTML = `<div class="who"><b class="nm">${U.esc(S.name)}</b><span class="rp">${st.n}</span><span class="mute">${D.RANK[S.sect.rank].n}</span>
      <span class="res"><span title="靈石"><i class="gem"></i>${U.f(S.ls)}</span><span title="宗門貢獻"><i class="coin"></i>${U.f(S.sect.con)}</span><span class="pw">戰力 ${U.f(F.power())}</span></span></div>
      <div><div class="pl"><span>修為${nx ? '（距' + nx.n + (S.exp >= req ? '：可衝擊瓶頸' : '約 ' + U.t(left)) + '）' : ''}</span><b>${U.f(S.exp)} / ${U.f(req)}</b></div><div class="prog"><i style="width:${U.cl(S.exp / req * 100, 0, 100)}%"></i></div></div>
      <div class="meta"><span>修煉 <b>${U.f(rate)}</b>/秒</span><span>靈根 <b>${S.root.el.join('')}${D.ROOTQ[S.root.q].n}</b></span><span class="${warn ? 'bad' : ''}">壽元 <b>${Math.floor(S.age)}</b>/${lm} 載</span>` +
      (S.demon >= 1 ? `<span class="${S.demon > 50 ? 'bad' : ''}">心魔 <b>${Math.round(S.demon)}</b></span>` : '') + (S.tox >= 1 ? `<span>丹毒 <b>${Math.round(S.tox)}</b>/${D.TOX.max}</span>` : '') + (S.reb ? `<span>宿慧 ${S.reb} 層</span>` : '') + '</div>';
    $('sect').textContent = D.SECT;
    for (const b of $('vseg').children) b.classList.toggle('on', b.dataset.x === (S.opt.view === 'fp' ? 'fp' : 'tp'));
  },
  /* ---------- 面板 ---------- */
  P: {
    cult() {
      const gate = Sys.isMajorGate(), full = S.exp >= F.req(S.st), parts = F.bonusParts();
      let bt = '';
      if (S.st >= D.MAXST) bt = '<p>已臻渡劫大圓滿。前路茫茫，唯有繼續打磨。</p>';
      else if (!gate) bt = `<div class="row">${UI.btn('minor', '', '衝擊瓶頸（' + U.pct(Sys.minorRate()) + '）', 'gold', !full)}<label class="row mute"><input type="checkbox" data-a="opt" data-x="autoMinor" ${S.opt.autoMinor ? 'checked' : ''}> 修為圓滿自動衝擊瓶頸</label></div>`;
      else {
        const M = D.MAJ[D.ST[S.st + 1].mi], have = Inv.n(M.pill), want = UI.sel.pills ?? S.opt.majorPills ?? 1, sel = Math.min(want, have, 3);
        bt = `<p>欲破 <b>${M.n}</b>：需${UI.ic(M.pill)}（持有 ${have}）。${M.trib ? '突破後須渡 <b>' + M.trib + '</b> 道天雷（避雷符 ' + Inv.n('t_thunder') + ' 張）。' : ''}</p>
        <div class="row">服用 ${[0, 1, 2, 3].map(n => `<button class="sm ${sel === n ? 'gold' : 'ghost'}" data-a="pills" data-x="${n}" ${n > have ? 'disabled' : ''}>${n} 枚</button>`).join('')}</div>
        <div class="row">${UI.btn('major', sel, '衝擊' + M.n + '（成功率 ' + U.pct(Sys.majorRate(sel)) + '）', 'gold', !full)}<label class="row mute"><input type="checkbox" data-a="opt" data-x="autoMajor" ${S.opt.autoMajor ? 'checked' : ''}> 修為圓滿自動衝擊（服 ${want} 枚，丹藥不足時等待）</label></div>`;
      }
      const pills = [...D.QI.filter(q => q !== Sys.qiId() && D.QI.indexOf(q) < F.mi()), 'p_calm', 'p_life', 'p_wash'].filter(i => Inv.n(i));
      const q = Sys.qiId(), room = Sys.qiRoom(), wait = room ? 0 : (S.tox + D.TOX.pill - D.TOX.max) * D.TOX.sec;
      const qi = `<div class="card"><div class="hd">${UI.ic(q, Inv.n(q))}<span class="chip">${D.MAJ[F.mi()].n}期修煉丹</span></div>
        <div class="pl"><span>丹毒</span><b>${Math.round(S.tox)} / ${D.TOX.max}</b></div><div class="prog"><i style="width:${S.tox / D.TOX.max * 100}%;background:linear-gradient(90deg,#5b8a52,#9a6ab0)"></i></div>
        <span class="mute">每枚修為 +${U.f(F.req(S.st) * D.TOX.pct[F.mi()])}（${+(D.TOX.pct[F.mi()] * 100).toFixed(1)}%）、丹毒 +${D.TOX.pill}。${room ? '還能服 <b>' + room + '</b> 枚。' : U.t(wait) + ' 後可再服一枚。'}每 18 分鐘消退 1 點，離線也算。</span>
        <div class="row">${UI.numIn('qi', 5, '服用數量')}${UI.btn('eatN', q, '服用', 'sm', !Inv.n(q) || !room || full)}${UI.btn('eatMax', q, '服到滿', 'ghost sm', !Inv.n(q) || !room || full)}${Inv.n(q) ? '' : UI.btn('goPill', '', '去煉製', 'ghost sm')}</div>
        <div class="row">${UI.ic('p_detox', Inv.n('p_detox'))}${UI.btn('detox', 1, '服 1 枚（丹毒 -2）', 'ghost sm', !Inv.n('p_detox') || S.tox <= 0)}${UI.btn('detox', 999, '全部服下', 'ghost sm', !Inv.n('p_detox') || S.tox <= 0)}<button class="ghost sm" data-a="where" data-x="p_detox">怎麼取得</button></div>
        <label class="row mute"><input type="checkbox" data-a="opt" data-x="autoPill" ${S.opt.autoPill ? 'checked' : ''}> 丹毒有空位時自動服用修煉丹</label></div>`;
      const pr = Sys.pendingRoot;
      return `<h2>境界 ${UI.q('bt')}</h2><div class="card">${bt}<div class="kv"><span>修煉加成</span><span>${Object.entries(parts).filter(p => p[1]).map(p => p[0] + ' +' + U.pct(p[1])).join('、') || '無'}　${UI.q('cult')}</span><span>靈根倍率</span><span>×${F.rootM()}</span></div></div>
      ${pr ? `<div class="card"><b>洗靈結果：${pr.el.join('')}${D.ROOTQ[pr.q].n}（×${D.ROOTQ[pr.q].m}）</b><span class="mute">現有：${S.root.el.join('')}${D.ROOTQ[S.root.q].n}（×${F.rootM()}）</span><div class="row">${UI.btn('wash', 1, '接受新根', 'gold')}${UI.btn('wash', 0, '保留舊根', 'ghost')}</div></div>` : ''}
      <h2>修煉丹 ${UI.q('pill')}</h2>${qi}
      ${pills.length ? `<h2>其他丹藥 ${UI.q('life')}</h2><div class="row">${pills.map(i => UI.btn('eat', i, UI.ic(i, Inv.n(i)), 'ghost sm')).join('')}</div>` : ''}
      <h2>見聞</h2><div id="log">${S.log.slice(0, 40).map(l => `<div class="${l.c}">${U.esc(l.m)}</div>`).join('')}</div>`;
    },
    dao() {
      const T = D.TECH.map(t => { const L = S.tech[t.id] || 0, ok = S.st >= t.req, c = Sys.techCost(t.id, L);
        return `<div class="card"><div class="hd"><b>${UI.img('tech')}${t.n}</b><span class="chip">${L}/${t.max} 重</span></div><span class="mute">${t.d} 每重修煉 +${U.pct(t.per)}</span>
        ${ok ? `<div class="row">${S.main === t.id ? '<span class="chip">主修</span>' : UI.btn('main', t.id, '改為主修', 'ghost sm')}${L < t.max ? UI.btn('tech', t.id, '參悟（' + U.f(c) + ' 悟道點）', 'sm', S.ins < c) : ''}</div>` : `<span class="mute">需 ${D.ST[t.req].n}</span>`}</div>`; }).join('');
      const bc = Sys.bodyCost(S.body), bls = Math.round(50 * 2.5 ** S.body), bmax = Math.min(12, F.mi() + 2);
      const soul = D.SOUL.map(s => `<div class="card"><div class="hd"><b>${UI.img('so_' + s.id, 48)}${s.n}</b>${S.soul.id === s.id ? `<span class="chip">第 ${S.soul.lv} 重</span>` : ''}</div><span class="mute">${s.d}</span>${S.soul.id === s.id ? `<div class="prog"><i style="width:${U.cl(S.soul.x / Sys.soulReq(S.soul.lv) * 100, 0, 100)}%"></i></div>` : UI.btn('soul', s.id, S.soul.id ? '散功改修' : '觀想此圖', 'ghost sm', S.st < 2)}</div>`).join('');
      const sk = D.SK.map(k => { const L = S.sk[k.id] || 0, c = Sys.skCost(k.id), ok = S.st >= k.req;
        return `<div class="card"><div class="hd"><b>${UI.img('sk_' + k.id, 48)}${k.n}</b><span class="chip">${L} 重</span></div><span class="mute">${k.d}</span>${ok ? (L < 10 ? `<div class="row">${UI.need(c.c)} <span class="it ${S.ls >= c.ls ? '' : 'bad'}">靈石 ${U.f(c.ls)}</span></div>${UI.btn('sk', k.id, L ? '精進' : '習得', 'sm')}` : '') : `<span class="mute">需 ${D.ST[k.req].n}</span>`}</div>`; }).join('');
      const subs = ['神通', '功法', '法體', '神魂'], cur = subs.includes(UI.sub.dao) ? UI.sub.dao : '神通';
      const bar = `<div class="row" style="position:sticky;top:0;z-index:3;background:var(--bg);padding:6px 0;margin-bottom:4px">${subs.map(x => `<button class="sm ${x === cur ? 'gold' : 'ghost'}${x === '神通' && UI.skNew() ? ' dot' : ''}" data-a="dsub" data-x="${x}">${x === '法體' ? '淬體' : x}</button>`).join('')}</div>`;
      const part = {
        神通: `<h2>神通 ${UI.q('battle')}<span class="mute">戰鬥時自動施放</span></h2><div class="grid">${sk}</div>` + (UI.P.daoSk ? UI.P.daoSk() : ''),
        功法: `<h2>功法 ${UI.q('tech')}<span class="mute">悟道點 ${U.f(S.ins)}　心魔 ${Math.round(S.demon)}</span></h2><div class="grid">${T}</div>`,
        法體: `<h2>法體 ${UI.q('body')}</h2><div class="card"><div class="hd"><b>淬體第 ${S.body} 重</b><span class="mute">此境上限 ${bmax} 重</span></div><span class="mute">氣血 +${S.body * 15}%、攻擊 +${S.body * 4}%、減傷 ${S.body * 3}%</span><div class="row">${UI.need(bc)} <span class="it ${S.ls >= bls ? '' : 'bad'}">靈石 ${U.f(bls)}</span></div><div class="row">${UI.btn('body', '', '淬體（' + U.pct(Math.max(.35, .8 - .05 * S.body)) + '）', 'gold', S.body >= bmax)}</div></div>
`,
        神魂: `<h2>神魂觀想 ${UI.q('soul')}</h2><div class="grid">${soul}</div>`,
      };
      return bar + part[cur];
    },
    realm() {
      const un = Sys.unlockedReg();
      const opt = `<div class="card"><div class="row">
        <label class="row">服丹線 <select data-a="healAt">${[.3, .4, .5, .6].map(v => `<option value="${v}" ${S.opt.healAt === v ? 'selected' : ''}>${v * 100}%</option>`).join('')}</select></label>
        <label class="row">腳下陣法 <select data-a="form"><option value="">無</option>${['f_kill', 'f_guard'].filter(f => Inv.n(f)).map(f => `<option value="${f}" ${S.formOn === f ? 'selected' : ''}>${D.FORM[f].n}・${D.PIN[S.formLv[f] - 1]}</option>`).join('')}</select></label>
        <label class="row">傀儡 <select data-a="pup"><option value="-1">無</option>${S.pups.map((p, i) => `<option value="${i}" ${S.pupOn === i ? 'selected' : ''}>${D.PUP[p].n}</option>`).join('')}</select></label></div>
        <span class="mute">出戰靈獸：${S.petOn >= 0 && S.pets.find(p => p.id === S.petOn) ? D.BEAST[S.pets.find(p => p.id === S.petOn).sp].n : '無'}　回春丹 ${Inv.n('p_heal')}　九轉還魂丹 ${Inv.n('p_heal2')}　土遁符 ${Inv.n('t_escape')}</span></div>`;
      const cards = D.REG.map((R, i) => {
        const lock = i > un, left = 3 - ((S.farm.b || [])[i] || 0);
        return `<div class="card" style="border-left:4px solid ${R.acc}"><div class="hd"><b>${R.n}</b><span class="mute">建議 ${D.ST[Math.min(D.MAXST, R.st)].n}</span></div><span class="mute">${R.ld}</span>
        <span class="mute">最深 ${S.depthMax[i]} 層　今日已斬 ${S.farm.n[i]}（掉落 ${U.pct(F.dropMult(i))}）</span>
        <div class="row" style="flex-wrap:wrap;gap:4px 10px;font-size:13px"><span class="mute">掉落：</span>${Sys.regDrops(i).map(id => `<span class="it src" data-a="where" data-x="${id}" role="button" tabindex="0"><img alt="" src="${Art.icon(id)}">${U.esc(Inv.name(id))}</span>`).join('')}</div>
        <div class="row">${lock ? '<span class="mute">境界不足，無法感應此地。</span>' : (S.hunt && S.hunt.r === i ? '<span class="chip">掛機中</span>' : UI.btn('enter', i, Bat.active() ? '改到此地' : '入秘境', 'gold', Bat.fighting())) + UI.btn('boss', i, '挑戰' + D.BOSS[i] + (left > 0 ? '' : '（獎勵遞減）'), 'sm', Bat.fighting() || S.depthMax[i] < 10)}</div>${!lock && S.depthMax[i] < 10 ? '<span class="mute">深入十層後可挑戰首領</span>' : ''}</div>`;
      }).join('');
      return `<h2>秘境輿圖 ${UI.q('battle')} ${UI.q('view')} ${UI.q('afk')}</h2>${opt}<div class="grid" style="margin-top:10px">${cards}</div>`;
    },
    cave() {
      const cc = Sys.caveCost(S.cave.lv), vc = Sys.veinCost(S.cave.vein);
      const seeds = Object.keys(S.inv).filter(k => D.IT[k] && D.IT[k].t === 'seed');
      const top = Math.min(9, S.arts['植'].lv + 1), as = S.autoSeed || [];
      const autoSel = i => `<label class="mute" style="font-size:12px">自動 <select data-a="autoSeed" data-x="${i}"><option value="">不自動</option><option value="best" ${as[i] === 'best' ? 'selected' : ''}>最高可種</option>${Array.from({ length: top }, (_, g) => 's' + (g + 1)).map(s => `<option value="${s}" ${as[i] === s ? 'selected' : ''}>${D.IT[s].n}（${Inv.n(s)}）</option>`).join('')}</select></label>`;
      const plots = S.plots.map((p, i) => {
        if (!p.sd) return `<div class="card plot"><b>藥田 ${i + 1}</b><span class="mute">空置</span>${seeds.length ? `<select data-a="plant" data-x="${i}"><option value="">播種……</option>${seeds.map(s => `<option value="${s}">${D.IT[s].n}（${Inv.n(s)}）</option>`).join('')}</select>` : '<span class="mute">無種子</span>'}${autoSel(i)}</div>`;
        const left = p.dur - (G.now() - p.t0) / 1000;
        return `<div class="card plot"><b>藥田 ${i + 1}</b>${UI.ic('h' + D.IT[p.sd].g)}<div class="prog" style="width:100%"><i style="width:${U.cl((1 - left / p.dur) * 100, 0, 100)}%"></i></div>${left > 0 ? `<span class="mute">${U.t(left)} 後成熟</span>` : UI.btn('harvest', i, '採收', 'gold sm')}${autoSel(i)}</div>`;
      }).join('');
      const dis = S.dis.map((d, i) => { const J = D.JOB[d.job], y = Sys.disYield(d), rt = Sys.disRate(d) * (y.con || 1); return `<div class="card"><div class="hd"><b>${d.n}</b><span class="chip">資質 ${d.tal}</span></div><span class="mute">${D.ST[Math.min(d.lv, D.MAXST)].n}　已傳承 ${d.inh} 次（再升 ${9 - d.lv % 9} 級下次傳承，悟道 +3%）</span><select data-a="job" data-x="${i}" aria-label="差事">${Object.entries(D.JOB).map(([k, j]) => `<option value="${k}" ${d.job === k ? 'selected' : ''}>${j.n}</option>`).join('')}</select><span class="mute">${J.d}</span>${rt ? `<span>每小時約 <b>${rt.toFixed(1)}</b> ${y.con ? '點貢獻' : '個' + Inv.name(y.id)}</span>` : ''}</div>`; }).join('');
      return `<h2>洞府 ${UI.q('cave')}</h2><div class="grid">
        <div class="card"><div class="hd"><b>洞府第 ${S.cave.lv} 層</b></div><span class="mute">藥田 ${S.plots.length}　弟子上限 ${Math.min(8, S.cave.lv)}　修煉 +${(S.cave.lv - 1) * 5}%</span>${S.cave.lv < 9 ? `<div class="row">${UI.need(cc.o)} <span class="it ${S.ls >= cc.ls ? '' : 'bad'}">靈石 ${U.f(cc.ls)}</span> <span class="it ${S.cave.lv < F.mi() + 2 ? '' : 'bad'}">境界 ${D.MAJ[S.cave.lv - 1].n}</span></div>${UI.btn('caveUp', '', '擴建至第 ' + (S.cave.lv + 1) + ' 層', 'sm')}` : ''}</div>
        <div class="card"><div class="hd"><b>靈脈 ${S.cave.vein ? D.PIN[S.cave.vein - 1] : '無'}</b></div><span class="mute">修煉 +${S.cave.vein * 12}%，藥田生長 +${S.cave.vein * 10}%</span>${S.cave.vein < 9 ? `<div class="row">${UI.need(vc.c)} <span class="it ${S.ls >= vc.ls ? '' : 'bad'}">靈石 ${U.f(vc.ls)}</span></div>${UI.btn('veinUp', '', '引脈', 'sm')}` : ''}</div>
        <div class="card"><div class="hd"><b>聚靈陣 ${S.cave.gather}/3</b><span class="chip">${D.PIN[S.formLv.f_gather - 1]}</span></div><span class="mute">修煉 +${U.pct(F.form('f_gather'))}。最多佈 3 座；多的陣盤可到「百藝・陣法」祭煉升階。</span>${UI.btn('gather', '', '佈陣（持有 ' + Inv.n('f_gather') + '）', 'sm', !Inv.n('f_gather') || S.cave.gather >= 3)}</div></div>
        <h2>藥園 ${UI.q('autoSeed')}</h2><div class="card"><label class="row"><input type="checkbox" data-a="opt" data-x="seedBuy" ${S.opt.seedBuy ? 'checked' : ''}> 自動播種時種子不足，向坊市購買（靈石須有售價三倍以上）</label></div><div class="grid">${plots}</div>
        <h2>弟子 ${UI.q('dis')}</h2><p class="mute">弟子會自動幫你做事，離線也不停，帶回的東西直接進行囊。${S.dis.length ? '目前悟道速度因傳承 +' + U.pct(S.inherit) + '。' : '先收一名弟子，再替他選差事。'}</p><div class="grid">${dis}<div class="card"><b>收徒</b><span class="mute">靈石 ${U.f(Sys.disCost())}</span>${UI.btn('recruit', '', '開山收徒', 'sm', S.dis.length >= Math.min(8, S.cave.lv))}</div></div>`;
    },
    craft() {
      const a = UI.sub.craft, A = S.arts[a];
      const tabs = D.ARTS.map(x => `<button class="sm ${x === a ? 'gold' : 'ghost'}" data-a="sub" data-x="${x}">${D.ARTN[x]} ${D.PIN[S.arts[x].lv - 1]}</button>`).join('');
      let body = '';
      if (a === '獸' || a === '植') body = `<p class="mute">${a === '獸' ? '御獸造詣來自餵養、覺醒、派遣靈獸，提升靈獸戰力與覺醒機率。' : '靈植造詣來自藥園採收，提升產量、回種率並縮短生長。'}</p>`;
      else body = '<div class="grid">' + D.RC.map((r, i) => [r, i]).filter(([r]) => r.a === a || (a === '器' && D.PUP[r.o])).map(([r, i]) => {
        const can = r.g <= A.lv + 1, ok = Inv.has(r.i);
        const own = D.ART[r.o] ? S.gear.filter(g => g.id === r.o).length : D.PUP[r.o] ? S.pups.filter(x => x === r.o).length : Inv.n(r.o);
        return `<div class="card"><div class="hd">${UI.ic(r.o)}<span class="mute" style="font-size:13px;margin-left:auto;margin-right:6px">持有 <b style="color:var(--tx)">${own}</b></span><span class="chip">${D.PIN[r.g - 1]}</span></div><span class="mute">${r.y ? '一爐 ' + r.y + ' 枚。' : ''}${U.esc((D.IT[r.o] || D.FORM[r.o] || {}).d || (D.ART[r.o] ? '法寶：攻擊 +' + U.pct(D.ART[r.o].atk) + '、減傷 ' + U.pct(D.ART[r.o].def) : D.PUP[r.o] ? '傀儡：出戰協攻，威力為攻擊 ' + U.pct(D.PUP[r.o].pw) : ''))}</span><div class="row">${UI.need(r.i)}</div>
        <div class="row">${can ? UI.btn('craft', i, '煉製（' + U.pct(Sys.craftRate(r)) + '）', 'sm', !ok) + UI.btn('craft5', i, '×5', 'ghost sm', !ok) : '<span class="mute">造詣不足</span>'}</div></div>`; }).join('') + '</div>';
      if (a === '陣') { // 陣階祭煉
        const eff = { f_gather: lv => '修煉 +' + U.pct(F.form('f_gather', lv)), f_kill: lv => '每秒造成攻擊 ' + U.pct(F.form('f_kill', lv)) + ' 傷害', f_guard: lv => '受到傷害 -' + U.pct(F.form('f_guard', lv)) };
        body = `<h2>陣法祭煉 ${UI.q('form')}</h2><p class="mute">多煉的同種陣盤用來提升陣階；陣階上限等於陣法造詣（目前${D.PIN[A.lv - 1]}）。</p><div class="grid">${Object.keys(D.FORM).map(f => { const lv = S.formLv[f], sp = Sys.formSpare(f), cap = lv >= A.lv;
          return `<div class="card"><div class="hd">${UI.ic(f)}<span class="chip">陣階 ${D.PIN[lv - 1]}</span></div><span class="mute">目前：${f === 'f_gather' && !S.cave.gather ? '尚未佈在洞府' : eff[f](lv)}${lv < 9 && !(f === 'f_gather' && !S.cave.gather) ? '<br>下一階：' + eff[f](lv + 1) : ''}</span>${lv >= 9 ? '<span class="mute">已至九品。</span>' : `<span class="${sp >= lv ? '' : 'bad'}">多餘陣盤 ${sp}/${lv}${f === 'f_gather' ? '' : '（另留 1 副使用）'}</span>${UI.btn('formUp', f, cap ? '需提升陣法造詣' : '祭煉', 'sm', cap || sp < lv)}`}</div>`; }).join('')}</div><h2>煉製陣盤</h2>` + body;
      }
      const eqSp = S.eq >= 0 && S.gear[S.eq] ? S.gear[S.eq].sp : 0, gStat = (g, sp) => '攻擊 +' + U.pct(D.ART[g.id].atk * (1 + sp * .08)) + '、減傷 ' + U.pct(D.ART[g.id].def);
      const gear = S.gear.map((g, i) => `<div class="card"><div class="hd">${UI.ic(g.id)}<span class="chip">器靈 ${g.sp} 層</span></div><span class="mute">${S.eq === i ? '目前：' + gStat(g, g.sp) + '（法寶本身 +' + U.pct(D.ART[g.id].atk) + '，器靈 ' + g.sp + ' 層再放大 ' + (g.sp * 8) + '%）' : '若祭為本命：' + gStat(g, eqSp) + (eqSp ? '（器靈 ' + eqSp + ' 層隨主遷入）' : '')}</span>${S.eq === i ? `<span class="chip">本命</span><div class="prog"><i style="width:${U.cl(g.sx / Sys.spReq(g.sp) * 100, 0, 100)}%"></i></div><div class="row">${UI.feedRow('sp', UI.spCore, 'spCore', 'feedSpN', '溫養', g.sp >= 10)}</div>` : `<div class="row">${UI.btn('equip', i, '祭煉為本命', 'ghost sm')} ${UI.btn('smeltAsk', i, '熔入本命', 'ghost sm', S.eq < 0)} ${UI.btn('salvAsk', i, '分解', 'ghost sm')}</div>`}</div>`).join('');
      return `<h2>六藝 ${UI.q('craft')}</h2><div class="row">${tabs}</div><p class="mute">${D.ARTN[a]}造詣 ${D.PIN[A.lv - 1]}　<span class="prog" style="display:inline-block;width:160px;vertical-align:middle"><i style="width:${A.lv >= 9 ? 100 : U.cl(A.x / Sys.artReq(A.lv) * 100, 0, 100)}%"></i></span></p>${body}
      <h2>法寶與器靈</h2><div class="grid">${gear || '<span class="mute">尚無法寶。煉器可得。</span>'}</div>`;
    },
    pet() {
      const un = Sys.unlockedReg(), cnt = {}; for (const p of S.pets) cnt[p.sp] = (cnt[p.sp] || 0) + 1;
      const sp = cnt[UI.sub.pet] ? UI.sub.pet : '', kinds = Object.keys(D.BEAST).filter(k => cnt[k]), extra = Sys.petExtra(sp), hasOn = S.pets.some(q => q.id === S.petOn);
      const busy = p => !!S.disp.find(x => x.pid === p.id);
      const list = S.pets.filter(p => !sp || p.sp === sp).sort((a, b) => (b.id === S.petOn) - (a.id === S.petOn) || busy(b) - busy(a) || b.bl - a.bl || b.lv - a.lv);
      const cards = list.map(p => { const B = D.BEAST[p.sp], d = S.disp.find(x => x.pid === p.id), ac = Sys.awakeCost(p), on = S.petOn === p.id;
        let disp = '';
        if (!on && !d) { const r = Math.min(un, UI.dispR[p.id] ?? un), w = Sys.dispGain(p, 1, r);
          disp = `<div class="row"><span class="mute">派遣到</span><select data-a="dispR" data-x="${p.id}" aria-label="派遣地點">${D.REG.slice(0, un + 1).map((R, i) => `<option value="${i}"${i === r ? ' selected' : ''}>${R.n}</option>`).join('')}</select>${[1, 2, 4].map(h => UI.btn('disp', p.id + ':' + h, h + ' 小時', 'ghost sm')).join('')}</div>
          <span class="mute">每小時約得：靈石 ${U.f(w.ls)}、${Object.entries(w.it).map(([k, v]) => Inv.name(k) + ' ' + v[0] + '～' + v[1]).join('、')}，另有 ${U.pct(w.egg)} 機率得靈獸卵</span>`; }
        return `<div class="card"><div class="hd"><span class="it"><img alt="" src="${Art.petIcon(p.sp, p.bl)}" style="width:48px;height:48px"><b>${B.n}</b></span><span class="chip">${D.BLOOD[p.bl]}</span></div>
        <span class="mute">等級 ${p.lv}　戰力 ${U.f(Sys.petPow(p))}</span>
        <span class="mute">天賦・${B.tr}</span>
        ${d ? `<span class="mute">派遣${D.REG[d.r].n}中，${U.t((d.end - G.now()) / 1000)} 後歸</span>` : `<div class="row">${on ? '<span class="chip">出戰</span>' : UI.btn('petOn', p.id, '出戰', 'ghost sm')}${UI.feedRow(p.id, UI.petCore[p.id], 'petCore', 'petFeedN', '餵養', p.lv >= 60)}</div>
        ${p.bl < 4 ? `<div class="row">${UI.need(ac)}${UI.btn('awaken', p.id, '血脈覺醒', 'sm')}</div>` : ''}${disp}
        ${Sys.petFree(p) ? `<div class="row">${hasOn ? UI.btn('devourAsk', p.id, '餵給出戰靈獸吞噬', 'ghost sm') : ''}${UI.btn('releaseAsk', p.id, '放生', 'ghost sm')}</div>` : ''}`}</div>`; }).join('');
      const eggs = Inv.n('egg') ? `<div class="card"><b>靈獸卵 ×${Inv.n('egg')}</b>${UI.btn('hatch', '', '孵化', 'gold sm', S.pets.length >= 30)}</div>` : '';
      const seen = Object.keys(D.BEAST).map(k => `<span class="chip">${S.seen[k] ? D.BEAST[k].n : '？？'}</span>`).join(' ');
      const tab = (k, n, c) => `<button class="sm ${sp === k ? 'gold' : 'ghost'}" data-a="psub" data-x="${k}">${n} ${c}</button>`;
      return `<h2>靈獸 ${S.pets.length}/30 ${UI.q('pet')}</h2><div class="card"><b>靈獸譜：已養 ${F.petKinds()}/10 種，攻擊與氣血 +${F.petKinds() * 2}%</b>
        <span class="mute">每種留一隻就有加成。一隻出戰，其餘可派遣（同時 ${S.disp.length}/${Sys.dispMax()} 隻，御獸造詣每三級多一隻）${UI.q('disp')}；重複的拿去吞噬或放生。</span></div>
        ${S.pets.length ? `<div class="row" style="margin:8px 0">${tab('', '全部', S.pets.length)}${kinds.map(k => tab(k, D.BEAST[k].n, cnt[k])).join('')}</div>` : ''}
        ${extra.length ? `<div class="card"><span>${sp ? D.BEAST[sp].n : '每個品種'}只留最強一隻，多出 <b>${extra.length}</b> 隻：</span><div class="row">${hasOn ? UI.btn('devAllAsk', sp, '全部餵給出戰靈獸', 'sm') : ''}${UI.btn('relAllAsk', sp, '全部放生', 'ghost sm')}</div></div>` : ''}
        <div class="grid" style="margin-top:8px">${cards || '<p class="mute">尚未收服靈獸。擊敗妖獸有機率掉落幼崽，精英與巨獸機率更高。</p>'}${eggs}</div><h2>妖獸圖鑑</h2><p>${seen}</p>`;
    },
    sect() {
      const R = D.RANK[S.sect.rank], N = D.RANK[S.sect.rank + 1], d = U.day(G.now());
      const tasks = S.sect.tasks.map((t, i) => {
        let tx = '', prog = '', can = false;
        if (t.k === 'kill') { tx = '於' + D.REG[t.r].n + '或更高階秘境斬妖 ' + t.n + ' 隻'; prog = t.got + '/' + t.n; can = t.got >= t.n; }
        if (t.k === 'give') { tx = '上繳' + Inv.name(t.id) + ' ' + t.n; prog = Inv.n(t.id) + '/' + t.n; can = Inv.n(t.id) >= t.n; }
        if (t.k === 'craft') { const g = S.stat.craft - t.base; tx = '開爐煉製 ' + t.n + ' 次'; prog = Math.min(g, t.n) + '/' + t.n; can = g >= t.n; }
        return `<div class="card"><b>${tx}</b><span class="mute">進度 ${prog}　貢獻 +${t.con}</span>${t.done ? '<span class="chip">已完成</span>' : UI.btn('task', i, '交付', 'sm', !can)}</div>`;
      }).join('');
      const shop = Sys.sectShop.map((it, i) => { if (/^bp/.test(it.id || '') && +it.id.slice(2) <= F.mi()) return ''; // 已用不到的破境丹不再列出
        const c = Sys.sectCost(it), left = Sys.sectLeft(it), lk = S.sect.rank < (it.r || 0), desc = it.k === 'ins' ? '立即得悟道點 ' + U.f(Sys.insGain()) + '（約兩小時份）' : it.d || D.IT[it.id].d || '可孵出隨機靈獸';
        const tag = it.perm ? '已 ' + S.sect.perm[it.k] + '/' + Sys.PERM_MAX + ' 次，共 +' + S.sect.perm[it.k] * 2 + '%' : it.day ? '今日剩 ' + left : D.RANK[it.r || 0].n;
        return `<div class="card"><div class="hd">${it.id ? UI.ic(it.id) : `<b>${it.n}</b>`}<span class="chip">${tag}</span></div><span class="mute">${desc}${it.k === 'clear' ? '（目前' + D.REG[Sys.huntReg()].n + '掉落剩 ' + U.pct(F.dropMult(Sys.huntReg())) + '）' : ''}</span>${UI.btn('sbuy', i, lk ? '需' + D.RANK[it.r].n : left <= 0 ? (it.perm ? '已達上限' : '今日已換完') : '兌換（' + U.f(c) + ' 貢獻）', 'ghost sm', lk || left <= 0 || S.sect.con < c)}</div>`; }).join('');
      return `<h2>${D.SECT} ${UI.q('sect')}</h2><div class="card"><div class="hd"><b>${UI.img('token')}${R.n}</b><span>貢獻 ${U.f(S.sect.con)}</span></div><span class="mute">每日俸祿 ${U.f(Sys.payToday())} 靈石（約等於掛機 ${R.pay} 分鐘，隨秘境進度成長）</span>${N ? `<span class="mute">晉升${N.n}：累計貢獻 ${U.f(Sys.conTotal())} / ${U.f(N.c)}、境界 ${D.ST[N.st].n}${S.st >= N.st ? ' ✓' : ''}</span>${UI.btn('promote', '', '申請晉升', 'sm', Sys.conTotal() < N.c || S.st < N.st)}` : ''}</div>
      <h2>今日任務</h2><div class="grid">${tasks}</div>
      <h2>宗門大比</h2><div class="card"><span class="mute">每日一次，三輪回合戰，對手隨你的實力浮動。</span>${UI.btn('tour', '', S.sect.tour === d ? '今日已參加' : '參加大比', 'gold sm', S.sect.tour === d || Bat.fighting())}</div>
      <h2>藏經閣兌換</h2><div class="grid">${shop}</div>`;
    },
    mkt() {
      const rows = Sys.mktList.map(id => { const f = S.mkt.f[id] || 1; return `<tr><td>${UI.ic(id)}</td><td class="${f > 1.1 ? 'bad' : f < .9 ? 'ok' : ''}">${Sys.price(id)}</td><td>${Sys.price(id, true)}</td><td>${Inv.n(id)}</td><td>${UI.btn('buy', id, '買', 'sm')} ${UI.btn('buy10', id, '×10', 'ghost sm')} ${UI.btn('sell', id, '賣', 'ghost sm', !Inv.n(id))}</td></tr>`; }).join('');
      const lots = S.auc.lots.map((L, i) => `<div class="card"><div class="hd">${UI.ic(L.id, L.n)}</div><span class="mute">現價 ${U.f(L.cur)}${L.who ? '（' + U.esc(L.who) + '）' : ''}</span>${L.done ? '<span class="chip">' + (L.who === '你' ? '已得標' : '已成交') + '</span>' : UI.btn('bid', i, '出價 ' + U.f(Math.round(L.cur * 1.1)), 'gold sm')}</div>`).join('');
      return `<h2>坊市 ${UI.q('market')}</h2><div class="scroll"><table><tr><th>物品</th><th>買價</th><th>收價</th><th>持有</th><th></th></tr>${rows}</table></div>
      <h2>今日拍賣</h2><div class="grid">${lots}</div>`;
    },
    bag() {
      const ids = Object.keys(S.inv).filter(k => S.inv[k] > 0).sort((a, b) => ((D.IT[a] || {}).t || '').localeCompare((D.IT[b] || {}).t || '') || ((D.IT[a] || {}).g || 0) - ((D.IT[b] || {}).g || 0));
      const sel = UI.sel.item && S.inv[UI.sel.item] ? UI.sel.item : null;
      const it = sel ? (D.IT[sel] || D.FORM[sel] || {}) : null;
      return `<h2>行囊</h2>${sel ? `<div class="card"><div class="hd">${UI.ic(sel, Inv.n(sel))}<span class="chip">${D.PIN[(it.g || 1) - 1]}</span></div><span class="mute">${U.esc(it.d || '材料')}</span><div class="row">${[...D.QI, 'p_detox', 'p_calm', 'p_life', 'p_wash'].includes(sel) ? UI.btn('eat', sel, '服用', 'sm') : ''}${D.IT[sel] ? UI.btn('sell', sel, '售出（' + Sys.price(sel, true) + '）', 'ghost sm') : ''}</div></div>` : ''}
      <div class="bag" style="margin-top:10px">${ids.map(k => `<button data-a="item" data-x="${k}"><img alt="" src="${Art.icon(k)}">${U.esc(Inv.name(k))}<b>${S.inv[k]}</b></button>`).join('') || '<span class="mute">空無一物</span>'}</div>`;
    },
    road() {
      const ach = D.ACH.map(a => `<div class="card" style="${S.ach[a[0]] ? '' : 'opacity:.55'}"><b>${a[0]}</b><span class="mute">${a[1]}</span></div>`).join('');
      const bk = Save.backups().map(b => `<button class="ghost sm" data-a="restore" data-x="${b.i}">${new Date(b.t).toLocaleString()} · ${D.ST[b.st].n}</button>`).join(' ');
      const help = Object.entries(D.HELP).map(([k, v]) => `<details><summary>${{ cult: '修煉', bt: '突破', life: '壽元', root: '靈根', tech: '功法心魔', body: '法體', soul: '神魂', cave: '洞府', craft: '六藝', pet: '靈獸', battle: '秘境戰鬥', view: '雙視角', market: '坊市', sect: '宗門', dis: '弟子', pill: '修煉丹與丹毒', form: '陣法祭煉', disp: '靈獸派遣', afk: '秘境掛機', autoSeed: '自動播種', zt: '掌天瓶', bug: '噬金蟲', xt: '虛天殿與獵妖榜', dg: '今日功課' }[k] || '其他'}</summary><p class="mute">${v}</p></details>`).join('');
      return `<h2>成就 <span class="mute">${Object.keys(S.ach).length}/${D.ACH.length}</span></h2><div class="grid">${ach}</div>
      <h2>手冊</h2>${help}
      <h2>存檔</h2><div class="card"><span class="mute">每 10 秒自動存檔，每 10 分鐘輪替三份備份。${Save.ok ? '' : '<b class="bad">此瀏覽器無法寫入本機儲存，請定期匯出。</b>'}</span><div class="row">${UI.btn('export', '', '匯出存檔')}${UI.btn('import', '', '匯入存檔', 'ghost')}${UI.btn('wipe', '', '重新入道', 'ghost')}</div><div class="row">${bk || '<span class="mute">尚無備份</span>'}</div></div>
      <h2>平衡審計</h2><div class="card"><span class="mute">以同一套公式離線模擬第 1、7、30、90 天的進度與收支（不影響你的存檔）。</span>${UI.btn('audit', '', '執行模擬', 'sm')}<div id="audit">${Sim.last || ''}</div></div>`;
    },
  },
  render() {
    // 秘境掛機的戰鬥畫面只在「秘境」分頁顯示；首領、天劫等戰鬥不論分頁都顯示
    document.body.classList.toggle('hideStage', !!Bat.B && Bat.B.kind === 'rt' && !Bat.B.over && UI.tab !== 'realm');
    if (Bat.rs && Bat.cv && !Bat.cv.width && Bat.cv.getBoundingClientRect().width) Bat.rs(); // 由隱藏轉為顯示時重算畫布大小
    if (UI.down) return;
    { const a = document.activeElement; if (a && a.matches && a.matches('main select, main textarea, main input[type=number]')) return; } // 選單或輸入框開著時不重繪，否則會被關掉
    const skNew = UI.skNew();
    $('tabs').innerHTML = UI.tabs.map(([k, n]) => `<button class="${k === UI.tab ? 'on' : ''}${k === 'dao' && skNew ? ' dot' : ''}" data-a="tab" data-x="${k}" aria-label="${n}"><i aria-hidden="true">${UI.kanji[k] || n[0]}</i><span>${n}</span></button>`).join('');
    $('panel').innerHTML = UI.P[UI.tab]();
    UI.bar();
  },
  /* ---------- 戰鬥覆蓋按鈕 ---------- */
  battleUI(on, kind) {
    document.body.classList.toggle('fight', !!on && !!kind && kind !== 'rt'); // 秘境掛機維持一般版面，只有首領、天劫等才放大戰鬥畫面
    if (!on) { for (const k of ['ovB', 'ovR', 'hud', 'foeHud', 'tblog']) $(k)._set = ''; /* 用 _set 清空，快取才會同步，重進時按鈕才會再出現 */ UI.render(); setTimeout(() => Bat.resize && Bat.resize(), 50); return; }
    UI.ovKind = kind || 'rt'; UI.ovTick(); UI.render(); if (!UI.quiet && kind && kind !== 'rt' && ($('stage').getBoundingClientRect().top < 0 || innerWidth < 1000)) $('stage').scrollIntoView({ block: 'start', behavior: 'smooth' }); setTimeout(() => Bat.resize && Bat.resize(), 50);
  },
  hb(lab, v, m, cls, sh) { return `<div class="hb"><span>${lab}</span><div class="prog ${cls}"><i style="width:${U.cl(v / m * 100, 0, 100)}%"></i>${sh ? `<span class="sh" style="width:${U.cl(sh / m * 100, 0, 100)}%"></span>` : ''}</div><span>${U.f(v)}/${U.f(m)}</span></div>`; },
  ovTick() {
    const B = Bat.B, ob = $('ovB'); if (!B || B.over) return;
    const say = B.say && B.t - B.say.t < 3 ? `<div class="say">${U.esc(B.say.txt)}</div>` : '';
    if (B.bn && B.bn.id !== UI.bnId) { UI.bnId = B.bn.id; const e = $('banner'); e.textContent = B.bn.txt; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
    if (B.kind === 'rt') {
      const h = B.h, R = D.REG[B.r], alive = B.foes.filter(f => !f.dead).length, cb = B.combo >= 2 && B.t - B.lastK < 3;
      $('hud')._set = `<div class="chipr"><span class="chip lt">${R.n}・第 ${B.d} 層</span></div>` +
        UI.hb('氣血', h.hp, h.max, 'hp', h.sh) + (cb ? `<div class="chipr"><span class="chip cb">連斬 ×${B.combo}</span></div>` : '') + say;
      $('foeHud')._set = '';
      $('ovR')._set = '';
      const heal = Inv.n('p_heal') + Inv.n('p_heal2');
      ob._set = `<button class="pill" disabled title="氣血低於設定時自動服用">回春丹 ×${heal}</button>` + D.SK.filter(k => k.id !== 'sword' && (S.sk[k.id] || 0) > 0 && S.st >= k.req && (k.id !== 'art' || S.eq >= 0)).map(k => { const p = U.cl((h.cd[k.id] || 0) / k.cd * 100, 0, 100); return `<button class="sk${UI.skBg(k.id)}" data-a="cast" data-x="${k.id}" aria-label="${k.n}"><span class="cd" style="--p:${p}%"></span><span>${k.n.length > 3 ? k.n.slice(0, 2) + '<br>' + k.n.slice(2) : k.n}</span></button>`; }).join('');
    } else if (B.kind === 'tb') {
      const h = B.h, f = B.f;
      $('hud')._set = `<div class="chipr"><span class="chip lt">${U.esc(S.name)}・${D.ST[S.st].n}</span><span class="chip">第 ${B.turn} 回合</span></div>` + UI.hb('氣血', h.hp, h.max, 'hp', h.sh);
      $('foeHud')._set = `<div style="text-align:right;margin-bottom:3px">${U.esc(B.o.name)}</div><div class="prog hp"><i style="width:${U.cl(f.hp / f.max * 100, 0, 100)}%;background:linear-gradient(90deg,#5a3a8a,#8a5ab8)"></i></div><div style="text-align:right;font-size:12px">${U.f(f.hp)}/${U.f(f.max)}</div>`;
      $('ovR')._set = '';
      ob._set = Bat.tbActs().map(a => `<button class="sk${UI.skBg(a.id)}" data-a="tb" data-x="${a.id}" ${a.cd > 0 || B.busy || B.auto ? 'disabled' : ''}><span class="cd" style="--p:0%"></span><span>${a.n.length > 3 ? a.n.slice(0, 2) + '<br>' + a.n.slice(2) : a.n}${a.cd > 0 && a.cd < 90 ? '<br>' + a.cd : ''}</span></button>`).join('') + `<button class="pill ${B.auto ? 'on' : 'gold'}" data-a="tbauto">${B.auto ? '■ 自動中' : '▶ 自動'}</button>`;
      $('tblog')._set = B.lines.slice(0, 3).map(l => `<div>${U.esc(l)}</div>`).join('');
    } else { ob._set = ''; $('hud')._set = ''; $('foeHud')._set = ''; $('ovR')._set = ''; }
  },
  tbRefresh() { UI.ovTick(); },
  /* ---------- 動作 ---------- */
  act(a, x, el) {
    const n = Number(x);
    switch (a) {
      case 'tab': UI.tab = x; { const m = document.querySelector('main'); if (m.getBoundingClientRect().top < 0) scrollTo({ top: scrollY + m.getBoundingClientRect().top - 8 }); } break;
      case 'where': { const w = Sys.where(x); UI.modal(`<h3>${UI.ic(x)} 取得方式</h3><p class="mute">目前持有 ${Inv.n(x)}</p>` + (w.length ? '<div class="kv">' + w.map(([a, b, ok]) => `<span>${a}</span><span>${b}${ok ? '' : '<span class="mute">（尚未開放）</span>'}</span>`).join('') + '</div>' : '<p class="mute">目前沒有固定取得途徑。</p>')); break; }
      case 'help': { const p = $('pop'), r = el.getBoundingClientRect(); p.textContent = D.HELP[x]; p.style.display = 'block'; p.style.left = Math.max(8, Math.min(innerWidth - 330, r.left - 150)) + 'px'; p.style.top = (r.bottom + 6) + 'px'; return; }
      case 'close': UI.close(); break;
      case 'view': S.opt.view = x === 'tp' || x === 'fp' ? x : S.opt.view === 'fp' ? 'tp' : 'fp'; UI.bar(); return;
      case 'minor': Sys.tryMinor(); break;
      case 'pills': UI.sel.pills = n; S.opt.majorPills = n; break;
      case 'major': Sys.tryMajor(n); break;
      case 'eat': Sys.eat(x); break;
      case 'eatN': Sys.eatQi(x, UI.numOf('qi', 5)); break;
      case 'eatMax': Sys.eatQi(x, 999); break;
      case 'detox': Sys.detox(n); break;
      case 'goPill': UI.sub.craft = '丹'; UI.tab = 'craft'; break;
      case 'formUp': Sys.formUp(x); break;
      case 'psub': UI.sub.pet = x; break;
      case 'relAllAsk': { const L = Sys.petExtra(x); if (!L.length) break; UI.modal(`<h3>放生 ${L.length} 隻靈獸？</h3><p>${L.map(p => D.BEAST[p.sp].n + '（' + D.BLOOD[p.bl] + '・' + p.lv + ' 級）').join('、')}</p><p>每種最強的一隻、出戰與派遣中的都會保留。放生可換回精血與妖丹。</p><p class="bad">放生後無法找回。</p><div class="row">${UI.btn('relAll', x, '確定放生', 'gold')}</div>`); break; }
      case 'relAll': UI.close(); Sys.releaseAll(x); Save.write(); break;
      case 'devAllAsk': { const L = Sys.petExtra(x), e = S.pets.find(q => q.id === S.petOn); if (!L.length || !e) break; const t = { ...e }; for (const f of L) Sys.petXp(t, Sys.devourVal(f)); UI.modal(`<h3>吞噬 ${L.length} 隻靈獸？</h3><p>${L.map(p => D.BEAST[p.sp].n + '（' + D.BLOOD[p.bl] + '・' + p.lv + ' 級）').join('、')}</p><p>出戰的${D.BEAST[e.sp].n}：${e.lv} 級 → <b>${t.lv} 級</b>。同種靈獸另有機率提升血脈。每種最強的一隻、出戰與派遣中的都會保留。</p><p class="bad">被吞噬的靈獸就消失了。</p><div class="row">${UI.btn('devAll', x, '確定吞噬', 'gold')}</div>`); break; }
      case 'devAll': UI.close(); Sys.devourAll(x); Save.write(); break;
      case 'wash': Sys.washAccept(n === 1); break;
      case 'main': S.main = x; log('改以' + D.TECH.find(t => t.id === x).n + '為主修。'); break;
      case 'tech': Sys.techTry(x, () => UI.render()); break;
      case 'body': Sys.bodyTry(); break;
      case 'soul': { const cur = S.soul.id && D.SOUL.find(v => v.id === S.soul.id), nx = D.SOUL.find(v => v.id === x);
        if (cur && S.soul.lv > 0 && S.soul.id !== x) { UI.modal(`<h3>確定散功改修？</h3><p>散去「${cur.n}」第 ${S.soul.lv} 重的全部觀想進度，改修「${nx.n}」，將從第 0 重重新開始。</p><p class="bad">此舉無法復原。</p><div class="row">${UI.btn('soulOk', x, '確定散功改修', 'gold')}</div>`); break; }
        Sys.soulPick(x); break; }
      case 'soulOk': UI.close(); Sys.soulPick(x); Save.write(); break;
      case 'sk': Sys.skUp(x); break;
      case 'enter': S.hunt = { r: n, d: 0 }; Bat.startRT(n); break;
      case 'boss': Bat.boss(n); break;
      case 'cast': if (Bat.B && Bat.B.kind === 'rt') Bat.cast(Bat.B, x, true); return;
      case 'optq': S.opt[x] = !S.opt[x]; UI.ovTick(); return;
      case 'tb': Bat.tbDo(x); UI.ovTick(); return;
      case 'tbauto': if (Bat.B) { Bat.B.auto = S.opt.tbAuto = !Bat.B.auto; if (Bat.B.auto && !Bat.B.busy) Bat.tbAuto(); } UI.ovTick(); return;
      case 'caveUp': Sys.caveUp(); break;
      case 'veinUp': Sys.veinUp(); break;
      case 'gather': Sys.placeGather(); break;
      case 'harvest': Sys.harvest(n); break;
      case 'recruit': Sys.recruit(); break;
      case 'sub': UI.sub.craft = x; break;
      case 'dsub': UI.sub.dao = x; window.scrollTo(0, Math.min(scrollY, $('panel').getBoundingClientRect().top + scrollY - 60)); break;
      case 'craft': Sys.craft(n, 1); break;
      case 'craft5': Sys.craft(n, 5); break;
      case 'equip': Sys.equip(n); break;
      case 'feedSpN': { const [k0, c, m] = x.split(':'), g = S.gear[S.eq], sp0 = g && g.sp, k = Sys.feedSpiritN(c, m === 'all' ? 1e6 : UI.numOf('f' + k0, 10)); if (k) UI.toast('溫養了 ' + k + ' 顆' + D.IT[c].n + (g.sp > sp0 ? '，器靈升至 ' + g.sp + ' 層' : '')); break; }
      case 'smeltAsk': { const g = S.gear[n], m = S.gear[S.eq]; if (!g || !m) break; UI.modal(`<h3>熔入本命？</h3><p>將「${D.ART[g.id].n}」（器靈 ${g.sp} 層）熔入本命法寶「${D.ART[m.id].n}」，器靈經驗 +${U.f(Sys.smeltVal(n))}。</p><p class="bad">熔煉後這件法寶就消失了。</p><div class="row">${UI.btn('smelt', n, '確定熔煉', 'gold')}</div>`); break; }
      case 'salvAsk': { const g = S.gear[n]; if (!g) break; const mm = Sys.salvageMats(n); UI.modal(`<h3>分解法寶？</h3><p>分解「${D.ART[g.id].n}」（器靈 ${g.sp} 層），可取回：</p><div class="row">${Object.entries(mm).map(([k, v]) => UI.ic(k, v)).join(' ') || '些許殘料'}</div><p class="bad">分解後這件法寶就消失了，器靈也一併散去。</p><div class="row">${UI.btn('salvage', n, '確定分解', 'gold')}</div>`); break; }
      case 'smelt': UI.close(); Sys.smelt(n); Save.write(); break;
      case 'salvage': UI.close(); Sys.salvage(n); Save.write(); break;
      case 'petOn': S.petOn = n; break;
      case 'petFeedN': { const [pid, c, m] = x.split(':'), p = S.pets.find(q => q.id === +pid); if (!p) break; const lv0 = p.lv, k = Sys.petFeedN(p, c, m === 'all' ? 1e6 : UI.numOf('f' + pid, 10)); if (k) UI.toast('餵了 ' + k + ' 顆' + D.IT[c].n + (p.lv > lv0 ? '，升至 ' + p.lv + ' 級' : '')); break; }
      case 'awaken': Sys.awaken(S.pets.find(p => p.id === n)); break;
      case 'releaseAsk': { const p = S.pets.find(q => q.id === n); if (!Sys.petFree(p)) break; const m = Sys.releaseMats(p); UI.modal(`<h3>放生${D.BEAST[p.sp].n}？</h3><p>${D.BLOOD[p.bl]}・${p.lv} 級。放生後可取回：</p><div class="row">${Object.entries(m).map(([k, v]) => UI.ic(k, v)).join(' ')}</div><p class="bad">放生後這隻靈獸就離開了，無法找回。</p><div class="row">${UI.btn('release', n, '確定放生', 'gold')}</div>`); break; }
      case 'release': UI.close(); Sys.release(S.pets.find(q => q.id === n)); Save.write(); break;
      case 'devourAsk': { const f = S.pets.find(q => q.id === n), e = S.pets.find(q => q.id === S.petOn); if (!e || !Sys.petFree(f)) break; const ch = Sys.devourCh(e, f), v = Sys.devourVal(f), t = { ...e }; Sys.petXp(t, v);
        UI.modal(`<h3>吞噬${D.BEAST[f.sp].n}？</h3><p>讓出戰的${D.BEAST[e.sp].n}（${e.lv} 級）吞噬${D.BEAST[f.sp].n}（${D.BLOOD[f.bl]}・${f.lv} 級）。</p><p>吞噬後 ${e.lv >= 60 ? '已達 60 級上限，修為不再增加' : e.lv + ' 級 → <b>' + t.lv + ' 級</b>'}</p><p>${ch ? '同種靈獸：<b>' + Math.round(ch * 100) + '%</b> 機率血脈提升為「' + D.BLOOD[e.bl + 1] + '」' : e.sp === f.sp ? '血脈已達頂階' : '不同種靈獸，不會提升血脈（吞同種才有機率）'}</p><p class="bad">被吞噬的靈獸就消失了。</p><div class="row">${UI.btn('devour', n, '確定吞噬', 'gold')}</div>`); break; }
      case 'devour': UI.close(); Sys.devour(S.pets.find(q => q.id === n)); Save.write(); break;
      case 'disp': { const [pid, h] = x.split(':').map(Number); const sel = document.querySelector(`select[data-a=dispR][data-x="${pid}"]`); Sys.dispatch(S.pets.find(p => p.id === pid), h, sel ? +sel.value : 0); break; }
      case 'hatch': if (S.pets.length < 30 && Inv.take({ egg: 1 })) { const k = U.pick(Object.keys(D.BEAST)); Sys.newPet(k, 0); log('靈獸卵破殼，得' + D.BEAST[k].n + '！', 'up'); } break;
      case 'task': Sys.taskDone(n); break;
      case 'promote': Sys.promote(); break;
      case 'sbuy': Sys.sectBuy(n); break;
      case 'tour': Bat.tour(); break;
      case 'buy': Sys.buy(x, 1); break;
      case 'buy10': Sys.buy(x, 10); break;
      case 'sell': Sys.sell(x, el.closest('.bag') ? 1 : 1); break;
      case 'bid': Sys.bid(n); break;
      case 'item': UI.sel.item = x; break;
      case 'export': { const t = Save.exp(); UI.modal(`<h3>匯出存檔</h3><p class="mute">複製以下文字妥善保存。</p><textarea id="expt" rows="6" style="width:100%" readonly>${t}</textarea><div class="row">${UI.btn('copy', '', '複製')}</div>`); return; }
      case 'copy': { const t = $('expt'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => UI.toast('已複製'), () => UI.toast('請手動全選複製')); return; }
      case 'import': UI.modal(`<h3>匯入存檔</h3><p class="mute">貼上以 XM1. 開頭的存檔文字。目前進度會先備份。</p><textarea id="impt" rows="6" style="width:100%"></textarea><div class="row">${UI.btn('doImport', '', '匯入', 'gold')}</div>`); return;
      case 'doImport': try { Save.backup(); Save.imp($('impt').value); UI.close(); UI.toast('匯入成功'); } catch (e) { UI.toast('匯入失敗：' + e.message); } break;
      case 'restore': if (Save.restore(n)) UI.toast('已回溯至備份'); break;
      case 'wipe': UI.modal(`<h3>重新入道？</h3><p>此舉會清除目前進度（先自動備份一份）。</p>${UI.btn('doWipe', '', '確定重來', 'gold')}`); return;
      case 'doWipe': Save.backup(); S = newState(); Sys.genTasks(); Save.write(); UI.close(); break;
      case 'audit': $('audit').textContent = '推演中……'; setTimeout(() => { Sim.run(); UI.render(); }, 30); return;
    }
    UI.render();
  },
  change(a, x, el) {
    if (a === 'spCore') { UI.spCore = el.value; UI.render(); return; }
    if (a === 'num') { UI.num[x] = el.value; return; }
    if (a === 'dispR') { UI.dispR[+el.dataset.x] = +el.value; UI.render(); return; }
    if (a === 'petCore') { UI.petCore[x] = el.value; UI.render(); return; }
    if (a === 'opt') S.opt[x] = el.checked;
    else if (a === 'healAt') S.opt.healAt = +el.value;
    else if (a === 'form') S.formOn = el.value || null;
    else if (a === 'pup') S.pupOn = +el.value;
    else if (a === 'plant') { if (el.value) Sys.plant(+x, el.value); }
    else if (a === 'autoSeed') { if (!S.autoSeed) S.autoSeed = []; S.autoSeed[+x] = el.value; Sys.autoFarm(); }
    else if (a === 'job') S.dis[+x].job = el.value;
    else return;
    UI.render();
  },
  init() {
    /* 戰鬥疊層的按鈕每秒會重繪數次：按下即觸發，避免按下與放開之間按鈕被換掉而點不到 */
    let ovDown = 0;
    $('stage').addEventListener('pointerdown', e => { const b = e.target.closest('#ovB [data-a],#ovR [data-a],#ovTR [data-a]'); if (!b || b.disabled || e.button > 0) return; e.preventDefault(); ovDown = performance.now(); UI.act(b.dataset.a, b.dataset.x, b); });
    document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && b.closest('#stage') && performance.now() - ovDown < 800) return; if (b && b.tagName !== 'SELECT' && b.tagName !== 'INPUT') { const f = document.activeElement; if (f && f.type === 'number') f.blur(); UI.down = false; UI.act(b.dataset.a, b.dataset.x, b); } if (!e.target.closest('.q')) $('pop').style.display = 'none'; });
    document.addEventListener('input', e => { if (e.target.dataset.a === 'num') UI.num[e.target.dataset.x] = e.target.value; });
    document.addEventListener('change', e => { const b = e.target.closest('[data-a]'); if (b && b.tagName === 'SELECT') b.blur(); if (b) UI.change(b.dataset.a, b.dataset.x, b); });
    document.addEventListener('pointerdown', e => { if (e.target.closest('main')) UI.down = true; });
    document.addEventListener('pointerup', () => setTimeout(() => UI.down = false, 30));
    $('modal').addEventListener('click', e => { if (e.target.id === 'modal') UI.close(); });
    document.addEventListener('focusin', e => { if (e.target.matches('main select, main textarea')) UI.down = true; });
    document.addEventListener('focusout', e => { if (e.target.matches('main select, main textarea')) UI.down = false; });
  },
};

/* ===== 啟動 ===== */
{
  const start = () => {
    S = Save.load() || newState();
    Sys.mktTick(); daily();
    if (!S.sect.tasks.length) Sys.genTasks();
    let pendTxt = '', afk = null;
    { const p = S.pend; delete S.pend; if (p && p.bag) { Sys.bankBag(p.bag, 1, '秘境'); if (p.r !== undefined && !S.hunt) S.hunt = { r: p.r, d: p.d || 0, kpm: p.kpm }; } } // 舊版存檔相容
    if (S.hunt && S.opt.afk !== false) { afk = S.hunt; const sec = (G.now() - S.last) / 1000; if (sec >= 60) { const bag = Sys.afkFarm(afk, sec); Sys.bankBag(bag, 1, '掛機'); pendTxt = Sys.afkTxt(afk, bag); log(pendTxt, 'up'); } }
    const off = offline(!!afk);
    UI.init(); Bat.init($('cv'));
    UI.render();
    if (!S.nameSet) UI.askName();
    else if (off) UI.modal(`<h3>出關</h3><p>${off.txt}</p>${pendTxt ? `<p>${pendTxt}</p>` : ''}`);
    else if (pendTxt) UI.modal(`<h3>掛機</h3><p>${pendTxt}</p>`);
    else if (S.stat.play < 5) UI.modal(`<h3>放置修仙</h3><p>你是越國五里溝出身的凡人少年${U.esc(S.name)}，四靈根，資質平平，身上只有一只來歷不明的綠色小瓶。</p><p class="mute">打坐自會積累修為；修為圓滿後衝擊瓶頸。入秘境斬妖可得靈石與材料，煉丹、築府、收服靈獸。點擊任意「?」查看說明。</p>`);
    let acc = 0, last = Date.now(), sv = 0, bk = 0;
    const resume = () => { // 從背景回來／計時器停擺後補算：掛機戰利品＋離線修煉（含丹毒、心魔消退）
      const B = Bat.B, sec = (G.now() - S.last) / 1000; let at = '';
      if (S.hunt && sec >= 60 && S.opt.afk !== false) { const a = S.hunt, bag = Sys.afkFarm(a, sec); Sys.bankBag(bag, 1, '掛機'); if (B && B.kind === 'rt' && !B.over) B.kills += bag.n; at = Sys.afkTxt(a, bag); }
      const o = offline(!!S.hunt && S.opt.afk !== false); last = Date.now();
      if (o) { UI.modal(`<h3>出關</h3><p>${o.txt}</p>${at ? `<p>${at}</p>` : ''}`); Save.write(); }
    };
    setInterval(() => {
      if (document.hidden) return; // 背景時不走線上計時（手機會把計時器降速，若照常推進會把「最後在線時間」一路往後推，回來時離線時間就被吃掉）
      if ((Date.now() - S.last) / 1000 > 30) { resume(); return; } // 計時器被暫停過（休眠、凍結），改用離線結算補足
      const now = Date.now(), dt = Math.min(5, (now - last) / 1000); last = now;
      G.tick(dt); acc += dt; sv += dt; bk += dt;
      if (Bat.active()) UI.ovTick();
      if (!S.hunt && S.nameSet) S.hunt = { r: 0, d: 0 }; // 永遠在秘境斬妖：還沒選過就從彩霞山開始
      if (S.hunt && !Bat.B && !(S.hunt.wait > G.now()) && S.hunt.r <= Sys.unlockedReg()) { const h = S.hunt; UI.quiet = 1; Bat.startRT(h.r); UI.quiet = 0; if (Bat.B && Bat.B.kind === 'rt') Bat.B.d = h.d || 0; }
      if (acc >= 1) { acc = 0; UI.render(); }
      if (sv >= 10) { sv = 0; Save.write(); }
      if (bk >= 600) { bk = 0; Save.backup(); }
    }, 250);
    addEventListener('visibilitychange', () => { if (document.hidden) Save.write(); else resume(); });
    addEventListener('pagehide', () => Save.write());
    window.claude?.hot?.snapshot?.(() => S);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else setTimeout(start);
}
