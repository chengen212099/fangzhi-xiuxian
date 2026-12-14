'use strict';
/* ===== 傳記：主線篇章、人物羈絆、奇遇、因果 =====
   人物與世界觀取自《凡人修仙傳》（忘語），情節為本作改編。 */
const Story = (() => {
  const NPC = {
    ji: { n: '李化元', t: '黃楓谷結丹長老', d: '收徒極嚴，話少，護短。看人只看兩樣：肯不肯吃苦，守不守諾。', perk: '羈絆 60：宗門任務貢獻 +15%（身後亦存）' },
    heng: { n: '陳巧倩', t: '黃楓谷弟子・陳家鋪子', d: '陳家在坊市開鋪子，她算帳比修煉快，嘴上不饒人，心卻軟。', perk: '羈絆 60：坊市購物九二折（陳家鋪子供貨）' },
    ye: { n: '王蟬', t: '鬼靈門少主', d: '魔道出身，天資卓絕，傲得理所當然。正邪不兩立，卻偏偏看你順眼。', perk: '羈絆 30：每日可在傳記中與他切磋' },
  };
  /* ---------- 工具 ---------- */
  const tier = () => Math.min(8, Math.floor(S.st / 5));
  const R = {
    exp(sec) { const cap = F.req(S.st), g = Math.min(Math.max(0, cap - S.exp), F.rate() * sec); S.exp += g; S.stat.expGot += g; led('exp:奇遇', g); return g > 0 ? '修為 +' + U.f(g) : ''; },
    ls(k) { const v = Math.round(40 * 1.3 ** tier() * k); if (v >= 0) gainLs(v, '奇遇'); else if (!spendLs(-v, '奇遇')) { S.ls = 0; } return '靈石 ' + (v >= 0 ? '+' : '') + U.f(v); },
    it(id, n = 1) { Inv.add(id, n, '奇遇'); return Inv.name(id) + ' ×' + n; },
    karma(v) { S.story.karma = U.cl(S.story.karma + v, -100, 100); return '因果 ' + (v > 0 ? '+' : '') + v; },
    npc(k, v) { S.story.npc[k] = U.cl((S.story.npc[k] || 0) + v, -100, 100); return NPC[k].n + '羈絆 ' + (v > 0 ? '+' : '') + v; },
    demon(v) { S.demon = U.cl(S.demon + v, 0, 99); return '心魔 ' + (v > 0 ? '+' : '') + v; },
    inj(sec) { S.injury = Math.max(S.injury, sec); return '負傷 ' + Math.round(sec / 60) + ' 分'; },
    ins(v) { S.ins += v; return '悟道點 +' + v; },
    con(v) { S.sect.con += v; return '宗門貢獻 +' + v; },
  };
  const herb = () => 'h' + Math.min(9, 1 + tier()), ore = () => 'o' + Math.min(5, 1 + Math.floor(S.st / 9)), core = () => 'c' + Math.min(9, 1 + tier());
  const J = (...a) => a.filter(Boolean).join('　');
  const kname = () => { const k = S.story.karma; return k >= 60 ? '仁心' : k >= 20 ? '守正' : k > -20 ? '持中' : k > -60 ? '利己' : '狠絕'; };
  const duel = (name, robe, k, onEnd) => { UI.close(); const st = F.stats(); Bat.startTB({ name, hero: 1, robe, hp: st.hp * k * 1.15, atk: st.atk * k * 1.3 / (1 - st.dr * .5), scale: 1.2, onEnd }); };

  /* ---------- 主線 ---------- */
  const CH = [
    { id: 'c0', st: 0, n: '序・小瓶', p: ['你本是越國五里溝的農家少年，因緣際會進了七玄門，跟著墨大夫學醫認藥，也學了一套不起眼的口訣——長春功。', '墨大夫教你，是另有所圖。那一夜過後，你活了下來，他沒有。', '你在後山溪澗撿到一只巴掌大的綠色小瓶，瓶身刻著看不懂的紋路。夜裡月光照下，瓶口竟凝出一滴綠液。你把它滴在一株枯死的草上，天亮時，那株草開了花。', '你把小瓶貼身收好，從此沒對任何人提起。'] },
    { id: 'c1', st: 3, n: '一・升仙令', p: ['你憑一枚升仙令進了黃楓谷。驗靈根時，李化元長老看了你一眼：「四靈根，資質平平。」', '你沒有走。別人修煉一個時辰，你修三個；別人嫌苦的雜務，你一件不落。半年後李化元路過藥園，看見你照料的靈草長得比誰都好，停下來問了你的名字。'],
      ch: [{ n: '躬身謝過長老', go: () => J('李化元點了點頭，什麼也沒說，第二天卻讓人給你送來一本手抄的煉氣心得。', R.npc('ji', 15)) },
        { n: '只答名字，不多言', go: () => J('你答了「' + S.name + '」兩字，便繼續低頭做事。李化元多看了你一眼。', R.ins(20)) }] },
    { id: 'c2', st: 7, n: '二・陳家鋪子', p: ['坊市口，幾個散修圍住陳家鋪子，咬定買到的黃精草是假貨，要砸招牌。', '看鋪子的少女是同門師姐陳巧倩。她抱著帳本擋在櫃台前，臉都氣白了。'],
      ch: [{ n: '上前替她作證', go: () => J('你當眾折斷一株黃精草，斷口汁液清亮，年份十足。散修們討了個沒趣，罵罵咧咧散了。陳巧倩瞪你：「誰要你多事……多謝。」', R.karma(10), R.npc('heng', 25)) },
        { n: '買下鬧事的貨，息事寧人', need: () => S.ls >= 60, nt: '需 60 靈石', go: () => { spendLs(60, '奇遇'); return J('你掏出靈石把那批草買了。陳巧倩收錢時，悄悄多塞給你兩株：「別說出去。」', R.it('h2', 2), R.karma(5), R.npc('heng', 15)); } },
        { n: '別惹麻煩，繞路走', go: () => J('你低頭走過。身後傳來櫃台被掀翻的聲音。', R.karma(-5)) }] },
    { id: 'c3', st: 11, n: '三・血色禁地', p: ['七大派為爭築基丹的靈藥，每隔數年派弟子進血色禁地。你也在名單上。', '禁地深處，一名白衣少年一掌震退三名正道弟子，最後停在你面前。他是鬼靈門少主王蟬。', '「你身上的藥香有點意思。」他打量你，「今日不殺你。等你築了基，我們再打一場。」'],
      ch: [{ n: '「何必等。」', go: () => J('王蟬挑眉，第一次正眼看你。他沒出手，只是笑著走了。', R.npc('ye', 10), R.demon(5)) },
        { n: '抱拳退開', go: () => J('你退開了，把他那一掌的路數在心裡默了十遍。', R.ins(30)) }] },
    { id: 'c4', st: 13, n: '四・築基', p: ['你服下築基丹，閉關七日。出關那夜，懷中小瓶微微發燙，瓶身紋路亮了一瞬。', '李化元在洞府外等你，丟進來一只瓷瓶：「心神不穩就服一顆。往後，你便是我門下弟子。」'], go: () => J(R.it('p_calm', 2), R.npc('ji', 10)) },
    { id: 'c5', st: 15, n: '五・魔影', p: ['黃楓谷的靈礦遭襲。來人身著黑袍，是魔道六宗的探子，翻遍了礦洞，像在找某樣東西。', '幾個煉氣期的小弟子被困在塌了半邊的坑道裡，礦脈深處的靈礦卻無人看守。'],
      ch: [{ n: '冒險救人', go: () => J('你把三個孩子背了出來，自己被落石砸中肩頭。李化元趕到時只說了一句：「下次先顧好自己。」', R.karma(15), R.npc('ji', 20), R.inj(1800), R.con(40)) },
        { n: '趁亂取礦', go: () => J('你揣走一袋靈礦。坑道在身後轟然坍塌，裡面的呼救聲停了。', R.karma(-20), R.it(ore(), 4), R.demon(15)) }] },
    { id: 'c6', st: 17, n: '六・藥債', p: ['陳巧倩的父親舊傷復發，需要一味高階靈草續命。陳家把鋪子裡值錢的東西都當了，還差一些。', '她站在你洞府門口，咬著嘴唇：「我不是來借錢的。我是來問你，有沒有草。」'],
      ch: [{ n: '贈她 3 株靈草', need: () => Inv.n('h3') >= 3, nt: '需 3 株天靈果', go: () => { Inv.take({ h3: 3 }); return J('陳老爺熬過了這個冬天。陳巧倩送來一只舊錦盒：「我爹說，這東西該給救命的人。」', R.karma(10), R.npc('heng', 35), R.it('p_life', 1)); } },
        { n: '給她靈石去買', need: () => S.ls >= 40 * 1.3 ** tier() * 3, nt: () => '需 ' + Math.round(40 * 1.3 ** tier() * 3) + ' 靈石', go: () => J('她收下了，寫了張借據壓在你桌上，字跡工工整整。', R.ls(-3), R.karma(5), R.npc('heng', 20)) },
        { n: '愛莫能助', go: () => J('她點點頭，轉身走了。後來你去陳家鋪子，她算帳時再沒抬頭看你。', R.npc('heng', -15)) }] },
    { id: 'c7', st: 21, n: '七・三招之約', p: ['你結成元嬰的消息傳開。某日洞府外落下一道白影，正是王蟬。', '「我說過，等你築基再打一場。」他笑，「你讓我多等了好些年。」'],
      ch: [{ n: '應戰', go: () => { duel('王蟬', '#3a2f3a', 1.05, win => { const t = win ? J('最後一招，你的法寶停在他眉心前一寸。王蟬收手大笑：「好！這一場，我記著。」', R.npc('ye', 30), R.con(80)) : J('你輸了，輸得不難看。王蟬臨走時說：「下次再來。」', R.npc('ye', 15), R.inj(1200)); UI.summary({ title: '三招之約', rows: [['結果', win ? '勝' : '敗']], items: '' }); log(t); }); return '法寶出鞘。'; } },
        { n: '「改日。」', go: () => J('王蟬看了你很久，化作白影離去。', R.npc('ye', -10), R.demon(8)) }] },
    { id: 'c8', st: 25, n: '八・師尊', p: ['魔道大軍壓境，李化元率門下弟子斷後，舊傷崩裂，壽元大損。他沒有閉關求丹，照舊每日巡視谷口，直到那天坐在山門石階上，再沒站起來。', '他留下一封信，只有一行：「修仙一途，先求活，再求道。」以及一枚舊儲物袋。'],
      go: () => { const a = S.story.npc.ji >= 40; return J(a ? '袋中是他一生的修煉手札，字字批注。' : '袋中只有幾塊靈石，和一枚刻著你名字的弟子令牌。', a ? R.ins(300) : R.ls(3), a ? (S.inherit += .02, '傳承 +2%') : '', R.demon(10)); } },
    { id: 'c9', st: 29, n: '九・掌天', p: ['煉虛那日，小瓶第一次在你神識中開口——不是話語，而是一段記憶。', '它叫掌天瓶，能聚天地靈液、催熟萬物。它的上一任主人，在大晉渡劫失敗，殘念封入瓶中，鎮住了外星海一道通往魔界的裂隙。', '魔道六宗苦苦追尋的，就是這只瓶。'],
      ch: [{ n: '繼續以瓶修行', go: () => J('你把小瓶握在掌心，綠光一閃而沒。', R.ins(200)) },
        { n: '試著捨棄小瓶', go: () => J('你把它扔進深谷。第二天醒來，它又安靜地躺在你枕邊。', R.demon(20), R.ins(80)) }] },
    { id: 'c10', st: 33, n: '十・圍山', p: ['魔道六宗傾巢而出，黃楓谷護山大陣三日後將破。谷主召集弟子死守，宗庫卻在此時無人看管。'],
      ch: [{ n: '守山', go: () => J('你在谷口站了三天三夜。陣破那刻，你身後沒有一個師弟倒下。', R.karma(20), R.con(600), R.inj(3600), R.npc('ye', 15)) },
        { n: '開宗庫，帶寶遠走', go: () => J('你帶走的靈石足夠再修三百年。黃楓谷沒有亡，但從此谷中再沒人提起你的名字。', R.karma(-35), R.ls(40), R.demon(25)) }] },
    { id: 'c11', st: 37, n: '十一・王蟬', p: ['鬼靈門門主以血咒控制了王蟬，要他奪回掌天瓶。三月後他出現在你面前，雙目血紅，手中鬼火森森。'],
      go: () => { const y = S.story.npc.ye; if (y >= 50) { S.story.flags.yeSaved = 1; return J('他的手停在你胸前。「我還欠你一場……」血咒寸寸碎裂。', R.npc('ye', 20)); } S.story.flags.yeLost = 1; return J('他不記得你了。你們交手百招，他負傷遁走，消失在外星海方向。', R.demon(15)); } },
    { id: 'c12', st: 41, n: '十二・飛升', p: ['渡劫將至，靈界的接引之光隱約可見。', '你想起五里溝的田埂，想起李化元坐在石階上的背影，想起陳家鋪子的帳本。', '一個四靈根的凡人，走到了這裡。'], go: () => R.ins(500) },
    { id: 'c13', st: D.MAXST, n: '終・凡人修仙', p: () => {
      const k = S.story.karma, f = S.story.flags, h = S.story.npc.heng;
      const a = k >= 40 ? '飛升之前，你以掌天瓶重新封住外星海的裂隙。瓶中殘念向你一拜，化作青光散去。' : k <= -40 ? '你打開了裂隙，魔界的力量湧入體內。你得到了想要的一切，卻再也找不回五里溝的那條路。' : '你帶著掌天瓶踏入接引之光。人界的事，留給人界的人去寫。';
      const b = f.yeSaved ? '王蟬替你守在裂隙另一頭，白衣如舊。' : f.yeLost ? '外星海深處偶爾有鬼火閃動，像有人在等你回頭。' : '';
      const c = h >= 60 ? '陳家鋪子後來掛了一塊新匾，題的是你的名字。' : '';
      return [a, b, c, '——傳記・完。修行仍可繼續。'].filter(Boolean); } },
  ];

  /* ---------- 奇遇 ---------- */
  const EV = [
    { id: 'e_hurt', n: '山民', p: ['山道邊躺著一個被妖獸抓傷的採藥人，血已經浸透了半邊衣衫。'],
      ch: [{ n: '以療傷丹相救', need: () => Inv.n('p_heal') > 0, nt: '需療傷丹', go: () => { Inv.take({ p_heal: 1 }); S.story.flags.herbman = 1; return J('他緩過氣，硬塞給你一把剛採的草。', R.it(herb(), 2), R.karma(6)); } },
        { n: '替他包紮，送下山', go: () => J('耽擱了半日修行，但他一路都在念叨你的好。', R.karma(4), R.exp(-0)) },
        { n: '繼續趕路', go: () => J('你走遠了。', R.karma(-3)) }] },
    { id: 'e_herbman', if: () => S.story.flags.herbman, once: 1, n: '回禮', p: ['那個採藥人又找上門來，背簍裡裝著一株你從未見過的老藥。「山裡挖的，我認不得，你認得。」'], ch: [{ n: '收下', go: () => J(R.it('h' + Math.min(9, 2 + tier()), 1), R.karma(2)) }] },
    { id: 'e_ruin', n: '殘陣', p: ['林中一處古修洞府，門口的陣法殘缺不全，仍在緩緩運轉。'],
      ch: [{ n: '以陣道破之', go: () => { const lv = S.arts['陣'] ? S.arts['陣'].lv : 1, ok = U.r() < .35 + lv * .07; return ok ? J('陣紋應手而解，洞中留有前人遺物。', R.it(core(), 2), R.ls(2), R.ins(20)) : J('陣法反噬，你被震出洞外。', R.inj(1500)); } },
        { n: '記下陣紋離去', go: () => J('回去後揣摩了一夜。', R.ins(35)) }] },
    { id: 'e_gamble', n: '賭石', p: ['坊市角落，散修攤主吆喝：「一塊原石，賭運氣！開出什麼都歸你。」'],
      ch: [{ n: '賭一塊', need: () => S.ls >= 40 * 1.3 ** tier(), nt: () => '需 ' + Math.round(40 * 1.3 ** tier()) + ' 靈石', go: () => { const t = R.ls(-1); return U.r() < .4 ? J('石皮剝落，裡面是成色極好的靈礦。', t, R.it(ore(), 3)) : J('一刀下去，白花花的廢石。', t); } },
        { n: '看看就好', go: () => '你看別人開了三塊廢石，心滿意足地走了。' }] },
    { id: 'e_cub', n: '獵網', p: ['一隻妖獸幼崽被困在獵網裡，見你走近，齜牙低吼。母獸的屍體就在不遠處。'],
      ch: [{ n: '剪開網放生', go: () => { const t = J('它跑出幾步，回頭看了你一眼。', R.karma(8)); if (U.r() < .15 && S.pets.length < 30) { Sys.newPet(U.pick(D.REG[Math.min(Sys.unlockedReg(), tier())].beasts), Math.min(Sys.unlockedReg(), tier())); return t + '　數日後，它跟著你回了洞府。（得靈獸）'; } return t; } },
        { n: '取其內丹', go: () => J('你動手很快。', R.it(core(), 1), R.karma(-8), R.demon(4)) }] },
    { id: 'e_black', n: '黑市', p: ['一名蒙面修士壓低聲音：「上好的金髓丸，宗門裡買不到。價錢好說。」'],
      ch: [{ n: '買一顆', need: () => S.ls >= 40 * 1.3 ** tier() * 2, nt: () => '需 ' + Math.round(80 * 1.3 ** tier()) + ' 靈石', go: () => { S.tox = Math.min(100, (S.tox || 0) + 8); return J('丹色有點發暗。', R.ls(-2), R.it('p_qi2', 1), '丹毒 +8'); } },
        { n: '報知宗門執法堂', go: () => J('執法堂順藤摸瓜，端了一個私煉毒丹的窩點。', R.con(25), R.karma(5)) }] },
    { id: 'e_star', n: '星垂', p: ['夜半，星河低垂，彷彿伸手可摘。'],
      ch: [{ n: '徹夜參悟', go: () => J('天亮時你若有所得，又若有所失。', R.exp(260), R.demon(4)) },
        { n: '只是看看', go: () => J('看著看著就睡著了，醒來神清氣爽。', R.demon(-6)) }] },
    { id: 'e_qin', n: '雨夜琴', p: ['山腰竹林傳來琴聲，彈琴的人始終沒有現身。'], ch: [{ n: '靜坐聽完', go: () => J('一曲終了，胸中鬱結散去大半。', R.demon(-12)) }] },
    { id: 'e_friend', n: '舊識', p: ['當年七玄門一起學藝的師兄弟找來，滿臉愧色：「家裡出了事，能不能借我些靈石？」'],
      ch: [{ n: '借給他', need: () => S.ls >= 40 * 1.3 ** tier() * 1.5, nt: () => '需 ' + Math.round(60 * 1.3 ** tier()) + ' 靈石', go: () => { S.story.flags.debt = 1; return J('他千恩萬謝地走了。', R.ls(-1.5), R.karma(6)); } },
        { n: '婉拒', go: () => '他點點頭，沒再開口。' }] },
    { id: 'e_debt', if: () => S.story.flags.debt, once: 1, n: '還債', p: ['那位舊識回來了，衣著體面了許多，堅持要加倍奉還。'], ch: [{ n: '收下', go: () => J('「當年若不是你……」他沒說完。', R.ls(3), R.karma(3)) }] },
    { id: 'e_letter', n: '託付', p: ['內門一位師姐託你把一封信送到三百里外的分舵，說是急事。'],
      ch: [{ n: '跑一趟', go: () => J('信送到了。分舵主事回贈你一份薄禮。', R.con(20), R.ls(1), R.npc('ji', 3)) },
        { n: '推說閉關', go: () => '師姐另找了人。' }] },
    { id: 'e_robber', n: '攔路', p: ['山道上跳出幾個蒙面劫修：「留下儲物袋，饒你不死。」'],
      ch: [{ n: '拔劍', go: () => { const ok = U.r() < .7; return ok ? J('三招之內，他們跑得比來時快。地上落下一個錢袋。', R.ls(2), R.karma(2)) : J('對方人多，你帶傷脫身。', R.inj(1800)); } },
        { n: '燃土遁符', need: () => Inv.n('t_escape') > 0, nt: '需土遁符', go: () => { Inv.take({ t_escape: 1 }); return '你沉入地下，一瞬間已在十里之外。'; } },
        { n: '交出買路財', go: () => J('破財消災。', R.ls(-1)) }] },
    { id: 'e_heng', if: () => S.story.npc.heng >= 30, n: '藥囊', p: ['陳巧倩托人送來一個布包，裡面是幾顆丹藥，還有一張紙條：「上次的帳還沒結。」'], ch: [{ n: '收下', go: () => J(R.it('p_heal', 2), U.r() < .3 ? R.it('p_calm', 1) : '', R.npc('heng', 3)) }] },
    { id: 'e_ye', if: () => S.story.npc.ye >= 10, n: '同醉', p: ['王蟬提著兩罈酒出現在你洞府門口，一言不發地坐下。'],
      ch: [{ n: '陪他喝', go: () => J('他說起少主的苦：鬼靈門上下都等著他接位，沒人問他想不想。', R.npc('ye', 8), R.demon(-5)) },
        { n: '說要修煉', go: () => J('他把酒留下就走了。', R.npc('ye', -3), R.exp(120)) }] },
    { id: 'e_spy', if: () => S.st >= 15, n: '魔道探子', p: ['你在坊市撞見一名黑袍修士，正在打聽「一只綠色小瓶」的下落。'],
      ch: [{ n: '尾隨擒下', go: () => { const ok = U.r() < .6; return ok ? J('你從他身上搜出一張魔道六宗的密令。', R.con(40), R.karma(4), R.ls(1)) : J('他放出一團黑煙遁走，你被燎傷了手臂。', R.inj(1200)); } },
        { n: '避開他', go: () => '你把小瓶往懷裡又塞深了些。' }] },
    { id: 'e_old', n: '老漁', p: ['溪邊一個老漁翁獨自下棋，見你經過，招手：「後生，陪我一局。」'],
      ch: [{ n: '對弈', go: () => U.r() < .5 ? J('你輸了，他卻說你「棋路很怪，怪得好」。', R.ins(40)) : J('你贏了。他哈哈大笑，把魚簍裡一枚亮晶晶的東西扔給你。', R.it(core(), 1), R.ins(15)) },
        { n: '婉拒', go: () => '老漁翁也不在意，自己跟自己下。' }] },
    { id: 'e_bug', if: () => S.plots.length > 0, n: '蟲災', p: ['藥田裡一夜之間爬滿了噬靈蟲，再不處理，整季的收成都要完。'],
      ch: [{ n: '徹夜捉蟲', go: () => J('天亮時你腰都直不起來，但藥田保住了。', R.it(herb(), 2), R.exp(-0)) },
        { n: '放把火燒了', go: () => J('蟲死光了，藥田也焦了一角。', R.it(herb(), 1)) }] },
    { id: 'e_tree', n: '雷擊木', p: ['昨夜天雷劈中山頂古松，焦木中隱隱有雷光流動。'],
      ch: [{ n: '冒險取木', go: () => U.r() < .65 ? J('你取下一截完好的雷擊木芯。', R.it(ore(), 2), R.it('t_thunder', 1)) : J('殘雷入體，你半邊身子麻了一整天。', R.inj(900)) },
        { n: '敬而遠之', go: () => '天雷之物，不碰也罷。' }] },
  ];

  /* ---------- 流程 ---------- */
  const st = () => S.story;
  const S0 = () => ({ done: {}, npc: { ji: 0, heng: 0, ye: 0 }, karma: 0, q: [], evT: 0, evN: 1500, flags: {}, spar: '', seen: 0 });
  const find = it => (it.t === 'ch' ? CH : EV).find(e => e.id === it.id);
  const api = {
    CH, EV, NPC, kname,
    ensure() { if (S.name === '沈硯') S.name = '韓立'; if (!S.story) S.story = S0(); const s = S.story, n = S0(); for (const k in n) if (s[k] === undefined) s[k] = n[k]; },
    tick(dt) {
      if (G.sim) return; api.ensure(); const s = st();
      const nw = [];
      for (const c of CH) if (S.st >= c.st && (!c.if || c.if()) && !s.done[c.id] && !s.q.some(q => q.id === c.id)) { let i = s.q.findIndex(q => q.t === 'ev'); if (i < 0) i = s.q.length; s.q.splice(i, 0, { t: 'ch', id: c.id }); nw.push(c.n); }
      if (nw.length) UI.toast(nw.length > 1 ? '傳記新篇 ×' + nw.length + '，點右上「卷」閱讀' : '傳記新篇：' + nw[0]);
      if (Bat.fighting()) return;
      s.evT += dt;
      if (s.evT >= s.evN && s.q.filter(q => q.t === 'ev').length < 3) {
        s.evT = 0; s.evN = 1200 + U.r() * 1500;
        const pool = EV.filter(e => (!e.if || e.if()) && !(e.once && s.done[e.id]) && !s.q.some(q => q.id === e.id));
        if (pool.length) { const e = U.pick(pool); s.q.push({ t: 'ev', id: e.id }); UI.toast('奇遇：' + e.n); }
      }
    },
    offline(dt) { api.ensure(); st().evT += Math.min(dt, 12 * 3600) * .5; },
    open(i = 0) {
      const s = st(), it = s.q[i]; if (!it) return; const e = find(it); if (!e) { s.q.splice(i, 1); return; }
      const p = typeof e.p === 'function' ? e.p() : e.p;
      const chs = (e.ch || []).map((c, ci) => { const ok = !c.need || c.need(); return `<button class="${ci ? 'ghost' : 'gold'}" data-a="story" data-x="${i}:${ci}"${ok ? '' : ' disabled'}>${U.esc(c.n)}${ok || !c.nt ? '' : '（' + U.esc(typeof c.nt === 'function' ? c.nt() : c.nt) + '）'}</button>`; }).join('');
      UI.modal(`<div class="mute" style="letter-spacing:.2em">${it.t === 'ch' ? '傳記' : '奇遇'}</div><h3 style="font-family:'LXGW WenKai TC',serif;font-size:26px;margin:4px 0 10px">${U.esc(e.n)}</h3>${p.map(x => `<p style="line-height:1.9">${U.esc(x)}</p>`).join('')}<div class="row" style="flex-wrap:wrap;gap:8px;margin-top:12px">${chs || `<button class="gold" data-a="story" data-x="${i}:-1">${it.t === 'ch' && e.id === 'c13' ? '合上傳記' : '續讀'}</button>`}</div>`);
    },
    choose(i, ci) {
      const s = st(), it = s.q[i]; if (!it) return; const e = find(it); if (!e) return;
      let out = '';
      if (ci >= 0) { const c = e.ch[ci]; if (c.need && !c.need()) return UI.toast((typeof c.nt === 'function' ? c.nt() : c.nt) || '條件不足'); s.q.splice(i, 1); s.done[e.id] = ci + 1; out = c.go(); }
      else { s.q.splice(i, 1); s.done[e.id] = 1; out = e.go ? e.go() : ''; }
      if (it.t === 'ch') S.stat.chapters = Object.keys(s.done).filter(k => k[0] === 'c').length;
      log((it.t === 'ch' ? '【' + e.n + '】' : '奇遇・' + e.n + '：') + (out || '').slice(0, 80));
      if (Bat.fighting()) return UI.close();
      UI.modal(`<h3>${U.esc(e.n)}</h3><p style="line-height:1.9">${U.esc(out || '……')}</p>${s.q.length ? `<div class="row"><button class="gold" data-a="storyOpen">下一則（${s.q.length}）</button></div>` : ''}`);
      Save.write();
    },
    spar() {
      const d = U.day(G.now()); if (st().spar === d) return UI.toast('今日已切磋');
      if (Bat.fighting()) return UI.toast('戰鬥中');
      st().spar = d;
      duel('王蟬（切磋）', '#3a2f3a', 1, win => { const r = win ? J(R.con(15), R.exp(90), R.npc('ye', 2)) : J(R.exp(40), R.npc('ye', 1)); UI.summary({ title: '與王蟬切磋', rows: [['結果', win ? '勝' : '敗'], ['所得', r]] }); });
    },
    panel() {
      api.ensure(); const s = st(), k = s.karma;
      const q = s.q.map((it, i) => { const e = find(it); return e ? `<button class="${it.t === 'ch' ? 'gold' : ''} sm" data-a="storyOpen" data-x="${i}">${it.t === 'ch' ? '篇章' : '奇遇'}・${U.esc(e.n)}</button>` : ''; }).join(' ');
      const npcs = Object.entries(NPC).map(([id, n]) => { const v = s.npc[id] || 0, gone = id === 'ji' && s.done.c8, met = { ji: 'c1', heng: 'c2', ye: 'c3' }[id];
        if (!s.done[met]) return `<div class="card" style="opacity:.5"><b>？？？</b><span class="mute">尚未結識</span></div>`;
        return `<div class="card"><b>${n.n}</b> <span class="mute">${gone ? '已故' : n.t}</span><div class="mute" style="font-size:13px">${n.d}</div><div class="bar" style="height:6px;background:#d8ccb2;border-radius:3px;margin:6px 0;position:relative"><i style="position:absolute;left:50%;top:0;bottom:0;width:${Math.abs(v) / 2}%;${v < 0 ? 'transform:translateX(-100%);background:#8c3a2a' : 'background:#c8743a'};border-radius:3px"></i></div><span class="mute" style="font-size:12px">羈絆 ${v}　${n.perk}</span>${id === 'ye' && v >= 30 && !s.flags.yeLost ? '<div>' + UI.btn('spar', '', s.spar === U.day(G.now()) ? '今日已切磋' : '切磋', 'sm', s.spar === U.day(G.now())) + '</div>' : ''}</div>`; }).join('');
      const chs = CH.map(c => s.done[c.id] ? `<button class="ghost sm" data-a="reread" data-x="${c.id}">${c.n}</button>` : S.st >= c.st && (!c.if || c.if()) ? `<span class="it">${c.n}（待讀）</span>` : `<span class="it" style="opacity:.45">${c.hint || D.ST[c.st].n}・？</span>`).join(' ');
      return `<h2>待決 ${UI.q('story')}</h2><div class="row" style="flex-wrap:wrap">${q || '<span class="mute">暫無。打坐時偶有奇遇，境界提升時展開新篇。</span>'}</div>
      <h2>因果</h2><div class="card"><b>${kname()}</b> <span class="mute">${k > 0 ? '+' : ''}${k}</span><div class="bar" style="height:6px;background:linear-gradient(90deg,#3a2a2a,#d8ccb2 50%,#e0c27a);border-radius:3px;margin:6px 0;position:relative"><i style="position:absolute;top:-3px;width:3px;height:12px;background:#222;left:${50 + k / 2}%"></i></div><span class="mute" style="font-size:12px">抉擇累積因果，影響部分奇遇與結局。</span></div>
      <h2>人物</h2><div class="grid">${npcs}</div>
      <h2>篇章 <span class="mute">${CH.filter(c => s.done[c.id]).length}/${CH.length}</span></h2><div class="row" style="flex-wrap:wrap;gap:6px">${chs}</div>`;
    },
    reread(id) { const c = CH.find(x => x.id === id); if (!c) return; const p = typeof c.p === 'function' ? c.p() : c.p; UI.modal(`<h3 style="font-family:'LXGW WenKai TC',serif;font-size:26px">${U.esc(c.n)}</h3>${p.map(x => `<p style="line-height:1.9">${U.esc(x)}</p>`).join('')}`); },
  };
  return api;
})();

/* ---------- 接入 ---------- */
D.HELP.story = '傳記記錄你的一生。境界到達特定層次會展開主線篇章；打坐時約每二三十分鐘有一則奇遇（離線也會累積，最多同時擱置三則）。抉擇會改變因果與人物羈絆，羈絆達標可得長期好處，因果影響部分奇遇與最終結局。篇章不會過期，可隨時回來決定。';
D.ACH.push(['初入傳記', '讀完序章', () => S.story && S.story.done.c0], ['半部傳記', '完成七篇主線', () => S.story && Object.keys(S.story.done).filter(k => k[0] === 'c').length >= 7], ['凡人飛升', '讀至終章', () => S.story && S.story.done.c13]);
UI.tabs.splice(UI.tabs.findIndex(t => t[0] === 'road'), 0, ['story', '傳記']);
UI.P.story = () => Story.panel();
{
  const act = UI.act;
  UI.act = function (a, x, el) {
    if (a === 'story') { const [i, c] = String(x).split(':').map(Number); Story.choose(i, c); UI.render(); return; }
    if (a === 'storyOpen') { Story.open(Number(x) || 0); return; }
    if (a === 'reread') { Story.reread(x); return; }
    if (a === 'spar') { Story.spar(); UI.render(); return; }
    return act.call(UI, a, x, el);
  };
  const tick = G.tick; G.tick = function (dt) { tick(dt); Story.tick(dt); const b = document.getElementById('sbtn'), n = S.story ? S.story.q.length : 0; if (b) { b.style.display = n && !Bat.active() ? '' : 'none'; b.textContent = '卷 ' + n; } };
  const off = offline; offline = function (...a) { const t0 = S.last, r = off(...a); if (r && !G.sim) Story.offline((G.now() - t0) / 1000); return r; };
  const price = Sys.price; Sys.price = function (id, sell) { const p = price.call(Sys, id, sell); return !sell && S.story && S.story.npc.heng >= 60 ? Math.max(1, Math.round(p * .92)) : p; };
  const td = Sys.taskDone; Sys.taskDone = function (i) { const c0 = S.sect.con; td.call(Sys, i); const g = S.sect.con - c0; if (g > 0 && S.story && S.story.npc.ji >= 60) { S.sect.con += Math.round(g * .15); } };
}
