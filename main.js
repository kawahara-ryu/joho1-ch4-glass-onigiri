/**
 * ガラスのおにぎり探検隊 〜1ズレ即死の境界値ダンジョン〜 (main.js)
 * template: fc-classic / 完全オリジナル名称・自作ドット絵構成
 */
const sound = new LegoSoundEngine();
let trapIdx = 0, missCnt = 0;
let currentState = 'normal'; // 'normal' | 'miss' | 'pass'
const clearedStages = { 1: false, 2: false, 3: false };
const s2Ok = { 1: false, 2: false };

const TRAPS = [
    {
        title: '⚠️ 罠1/3：配列左シフトの上限ミス',
        bugCode: 'i を 0 から n - 1 まで繰り返す:\n  L[i] = L[i + 1]   // ← 最後が L[n] 参照!',
        fixCode: 'i を 0 から n - 2 まで繰り返す:\n  L[i] = L[i + 1]   // ← 最後が L[n-2] = L[n-1]!',
        hint: '要素数 n の添字は 0 〜 n-1。i+1 を使うので上限は 1 つ手前の n - 2 むす！',
        opts: ['上限を n - 2 にする', '上限を n + 1 にする', 'L[i] = L[i - 1] にする'],
        ans: 0, fixed: false, cleared: false
    },
    {
        title: '⚠️ 罠2/3：最小値探索の同着比較ミス',
        bugCode: 'もし A[i] <= minVal ならば:\n  minVal = A[i] ; idx = i   // ← 同着で後方に上書き!',
        fixCode: 'もし A[i] < minVal ならば:\n  minVal = A[i] ; idx = i   // ← 最小番号を維持!',
        hint: '同じ値が並んだ時に最初の（最小の）番号を残すならイコール無しの < むす！',
        opts: ['比較記号を < にする', '比較記号を == にする', '比較記号を >= にする'],
        ans: 0, fixed: false, cleared: false
    },
    {
        title: '⚠️ 罠3/3：二分探索の左端更新ミス',
        bugCode: 'もし A[chuo] < target ならば:\n  hidari = chuo   // ← chuo が残り無限ループ!',
        fixCode: 'もし A[chuo] < target ならば:\n  hidari = chuo + 1   // ← 範囲が確実に縮む!',
        hint: 'chuo 自体はもう調べ終わって一致しなかったので +1 して除外するむす！',
        opts: ['hidari = chuo + 1 にする', 'migi = chuo + 1 にする', 'hidari = chuo - 1 にする'],
        ans: 0, fixed: false, cleared: false
    },
];

function showScreen(id) { document.querySelectorAll('.screen').forEach(s => s.classList.remove('active')); document.getElementById(id)?.classList.add('active'); }
function toggleAudio() { const btn = document.getElementById('btn-audio'); if (sound && btn) sound.toggleMute(btn, 'main'); }
function startApp() { sound.playClick(); showScreen('screen-play'); switchStage(1); }
function startAtStage(n) { sound.playClick(); showScreen('screen-play'); switchStage(n); }
function restartApp() { sound.playClick(); showScreen('screen-title'); }

function switchStage(num) {
    sound.playClick();
    document.querySelectorAll('.st-tab').forEach(t => t.classList.toggle('active', Number(t.dataset.st) === num));
    document.querySelectorAll('.stage-pane').forEach(p => p.classList.remove('active'));
    document.getElementById(`stage-${num}`)?.classList.add('active');
    if (num === 1) renderTrap();
}

function updateHud() {
    const cCnt = TRAPS.filter(t => t.cleared).length;
    document.getElementById('go-miss') && (document.getElementById('go-miss').textContent = String(missCnt));
    document.getElementById('go-cleared') && (document.getElementById('go-cleared').textContent = `${cCnt} / 3`);
    document.getElementById('go-hp') && (document.getElementById('go-hp').textContent = currentState === 'miss' ? '0 / 1' : '1 / 1');
    document.getElementById('clear-traps') && (document.getElementById('clear-traps').textContent = `${cCnt}/3`);
    document.getElementById('clear-miss') && (document.getElementById('clear-miss').textContent = `${missCnt}回`);
    const b1 = document.getElementById('badge-s1');
    if (b1) { b1.textContent = `突破 ${cCnt}/3`; if (cCnt === 3) { b1.classList.add('ok'); clearedStages[1] = true; } }
    for (let i = 1; i <= 3; i++) document.querySelector(`.st-tab[data-st="${i}"]`)?.classList.toggle('done', clearedStages[i]);
}

function drawTitle() {
    const cv = document.getElementById('go-title-cv'); if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0C0704'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#78350F'; ctx.fillRect(0, 108, 220, 42); ctx.fillRect(290, 108, 230, 42);
    ctx.fillStyle = '#EF4444'; ctx.font = 'bold 12px Consolas'; ctx.fillText('1ズレ穴(n)', 225, 134);
    if (window.LegoPixelWorld) window.LegoPixelWorld.drawSprite(ctx, 'onigiri', 140, 62, 2.8, 0, { mood: 'kyomu' });
    ctx.fillStyle = '#F59E0B'; ctx.font = 'bold 14px Consolas'; ctx.fillText('HP 1/1  BOUNDARY ALERT!', 270, 56);
}

function drawCave(state) {
    const cv = document.getElementById('cave-cv'); if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0C0704'; ctx.fillRect(0, 0, cv.width, cv.height);
    // 左の足場・穴・右の足場
    ctx.fillStyle = '#78350F'; ctx.fillRect(0, 118, 210, 47); ctx.fillRect(300, 118, 240, 47);
    ctx.fillStyle = '#EF4444'; ctx.fillRect(210, 152, 90, 13);
    ctx.fillStyle = '#FEF08A'; ctx.font = 'bold 11px Consolas';
    ctx.fillText('SAFE(n-2)', 50, 142); ctx.fillText('GOAL!', 430, 142);
    ctx.fillStyle = '#FCA5A5'; ctx.fillText('OUT!', 240, 146);
    if (window.LegoPixelWorld) {
        if (state === 'miss') {
            window.LegoPixelWorld.drawSprite(ctx, 'onigiri', 232, 102, 2.6, 0, { mood: 'sleep' });
            ctx.fillStyle = 'rgba(127,29,29,0.88)'; ctx.fillRect(140, 26, 260, 40);
            ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 2.5; ctx.strokeRect(140, 26, 260, 40);
            ctx.fillStyle = '#FEE2E2'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('💀 1ズレ即ミス落下！', 270, 52); ctx.textAlign = 'left';
        } else if (state === 'pass') {
            window.LegoPixelWorld.drawSprite(ctx, 'onigiri', 410, 74, 2.6, 0, { mood: 'doya' });
            ctx.fillStyle = 'rgba(6,78,59,0.9)'; ctx.fillRect(150, 26, 240, 40);
            ctx.strokeStyle = '#10B981'; ctx.lineWidth = 2.5; ctx.strokeRect(150, 26, 240, 40);
            ctx.fillStyle = '#DCFCE7'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('✅ 境界チェック突破！', 270, 52); ctx.textAlign = 'left';
        } else {
            window.LegoPixelWorld.drawSprite(ctx, 'onigiri', 96, 74, 2.6, 0, { mood: 'normal' });
        }
    }
}

function renderTrap() {
    const t = TRAPS[trapIdx];
    document.getElementById('trap-title') && (document.getElementById('trap-title').textContent = t.title);
    document.getElementById('trap-code') && (document.getElementById('trap-code').textContent = t.fixed ? t.fixCode : t.bugCode);
    currentState = t.cleared ? 'pass' : 'normal';
    drawCave(currentState);
    updateHud();
}

function inspectTrap() {
    sound.playClick();
    document.getElementById('s1-msg') && (document.getElementById('s1-msg').textContent = `🔍 ヒント：${TRAPS[trapIdx].hint}`);
}

function openFixTrap() {
    sound.playClick();
    const t = TRAPS[trapIdx];
    const box = document.getElementById('trap-fix-box'); if (!box) return;
    box.style.display = 'block';
    box.innerHTML = `<div><strong>🔧 正しい境界修正を選ぼう：</strong></div>
        <div class="opts-row">${t.opts.map((o, i) => `<button type="button" class="opt-btn" onclick="applyTrapFix(${i}, this)">${o}</button>`).join('')}</div>`;
}

function applyTrapFix(i, btn) {
    const t = TRAPS[trapIdx];
    if (i === t.ans) {
        t.fixed = true; sound.playSuccess(); btn.classList.add('correct');
        document.getElementById('trap-code') && (document.getElementById('trap-code').textContent = t.fixCode);
        document.getElementById('s1-msg') && (document.getElementById('s1-msg').textContent = '🔧 修正完了！「⚡ テスト実行」で安全突破を確認むす！');
    } else {
        sound.playAlert(); btn.classList.add('wrong');
        document.getElementById('s1-msg') && (document.getElementById('s1-msg').textContent = '❌ それは別のバグを生むむす！ヒントも見てね！');
    }
}

function runTrapTest() {
    const t = TRAPS[trapIdx];
    if (t.fixed) {
        t.cleared = true; currentState = 'pass'; sound.playSuccess();
        drawCave('pass');
        document.getElementById('s1-msg') && (document.getElementById('s1-msg').textContent = '✅ 1ズレ無しで安全突破！「▶ つぎの罠へ」進めるむす！');
    } else {
        missCnt++; currentState = 'miss'; sound.playAlert();
        drawCave('miss');
        document.getElementById('s1-msg') && (document.getElementById('s1-msg').textContent = '💀 1ズレ即ミス落下！「🔧 境界をなおす」でバグを直して再実行むす！');
    }
    updateHud();
}

function nextTrap() {
    trapIdx = (trapIdx + 1) % TRAPS.length;
    const box = document.getElementById('trap-fix-box'); if (box) box.style.display = 'none';
    sound.playClick();
    renderTrap();
}

function renderS2() {
    const w = document.getElementById('s2-checks'); if (!w) return;
    w.innerHTML = `
        <div class="chk-card ${s2Ok[1] ? 'ok' : ''}"><strong>問1：</strong>要素数5の配列（<code>L = [10,20,30,40,50]</code>）で <code>L[5]</code> を参照するとどうなる？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS2(1,true,this)">配列外参照エラー（添字は0〜4）</button><button type="button" class="opt-btn" onclick="chkS2(1,false,this)">50が返る</button></div></div>
        <div class="chk-card ${s2Ok[2] ? 'ok' : ''}"><strong>問2：</strong>8bit符号なし整数（0〜255）で <code>255 + 1</code> を計算した時に起きる誤差・異常は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS2(2,true,this)">桁あふれ（オーバーフロー）</button><button type="button" class="opt-btn" onclick="chkS2(2,false,this)">丸め誤差</button></div></div>`;
}
function chkS2(id, ok, btn) {
    btn.classList.add(ok ? 'correct' : 'wrong');
    if (ok) { sound.playSuccess(); s2Ok[id] = true; if (s2Ok[1] && s2Ok[2]) { clearedStages[2] = true; const b = document.getElementById('badge-s2'); if (b) { b.textContent = 'クリア済 ✓'; b.classList.add('ok'); } } updateHud(); }
    else sound.playAlert();
}

const toraModal = LegoUI.createToraModal({
    modalId: 'modal-tora', title: '📘 虎の巻：境界値バグ3大鉄則', soundEngine: sound,
    tabs: [
        { label: '1. 左シフト', html: '<p><code>L[i] = L[i+1]</code> のループ上限は <code>n - 2</code>。<code>n - 1</code> だと <code>L[n]</code> を参照して即エラー！</p>' },
        { label: '2. 同着と±1', html: '<p>最小番号残し= <code>&lt;</code>（<code>&lt;=</code>は上書き）。二分探索は <code>chuo + 1</code> / <code>chuo - 1</code>。</p>' },
        { label: '3. 境界値テスト', html: '<p>合格ラインが <code>60点以上</code> なら、境界前後の <strong>59・60・61</strong> を必ずテストする！</p>' },
    ]
});

const quizDataRaw = [
    {
        title: 'Q1. 配列左シフトのループ上限',
        conceptCard: {"img": "./card_binary_loop.jpg", "title": "🔁 1コマ図解：境界 +1 / -1 の1ズレが無限ループを生む！", "caption": "範囲更新で chuo を外し忘れると、おにぎりと同じく一生同じ場所を回り続けるよ！"},
        text: '要素数 <code>n</code> の配列を左へ1つ詰める <code>L[i] = L[i+1]</code> の正しいループ上限はどれか。',
        guideHint: '最後の代入「L[末尾-1] ← L[末尾]」のとき、右辺 L[i+1] がちょうど L[n-1] になる i の値を逆算しよう！',
        svg: `<div class="mock-vis-wrap">
            <div class="mock-vis-cap">📋 プログラム1 ＆ 図1：配列メモリ左シフト図（例：要素数 n = 5）</div>
            <div class="mock-dncl" style="margin-bottom:8px;">
                <div class="mock-dncl-head">プログラム1（DNCL・全4行）</div>
                <pre class="mock-dncl-body"><span class="mock-ln">01</span>n ← 要素数(L)  <span class="cmt"># 例: n = 5 のとき有効添字は 0〜4</span>
<span class="mock-ln">02</span><span class="kw">for</span> i ← <span class="num">0</span> <span class="kw">to</span> <span class="blank" data-reveal="n - 2">［ ？ ］</span>:
<span class="mock-ln">03</span>  L[i] ← L[i + <span class="num">1</span>]
<span class="mock-ln">04</span>L[n - <span class="num">1</span>] ← <span class="num">0</span>  <span class="cmt"># 末尾の空き枠を 0 で埋める</span></pre>
            </div>
            <div class="mock-vis-svg-box">
                <svg viewBox="0 0 560 128" role="img" aria-label="配列左シフトのメモリ配置と配列外エラー図">
                    <rect x="0" y="0" width="560" height="128" rx="6" fill="#0B152B"/>
                    <text x="20" y="20" fill="#7DD3FC" font-size="11" font-weight="bold">配列 L（添字 0〜n-1）　右辺 L[i + 1] が末尾 L[n-1] を超えてはいけない！</text>
                    <g font-family="Consolas, monospace" font-weight="bold" text-anchor="middle">
                        <rect x="20" y="34" width="76" height="44" rx="6" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/>
                        <text x="58" y="53" fill="#7DD3FC" font-size="10">L[0]</text>
                        <text x="58" y="70" fill="#FFFFFF" font-size="12">101</text>

                        <rect x="108" y="34" width="76" height="44" rx="6" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/>
                        <text x="146" y="53" fill="#7DD3FC" font-size="10">L[1]</text>
                        <text x="146" y="70" fill="#FFFFFF" font-size="12">102</text>

                        <rect x="196" y="34" width="76" height="44" rx="6" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/>
                        <text x="234" y="53" fill="#7DD3FC" font-size="10">L[2]</text>
                        <text x="234" y="70" fill="#FFFFFF" font-size="12">103</text>

                        <rect x="284" y="34" width="76" height="44" rx="6" fill="#1E293B" stroke="#34D399" stroke-width="1.6"/>
                        <text x="322" y="53" fill="#86EFAC" font-size="10">L[3]</text>
                        <text x="322" y="70" fill="#FFFFFF" font-size="12">104</text>

                        <rect x="372" y="34" width="76" height="44" rx="6" fill="#1E293B" stroke="#FACC15" stroke-width="1.8"/>
                        <text x="410" y="53" fill="#FEF08A" font-size="10">L[4]</text>
                        <text x="410" y="70" fill="#FFFFFF" font-size="12">105</text>

                        <rect x="462" y="34" width="80" height="44" rx="6" fill="rgba(239,68,68,0.18)" stroke="#EF4444" stroke-width="1.8" stroke-dasharray="5 3"/>
                        <text x="502" y="53" fill="#FCA5A5" font-size="10">L[5]</text>
                        <text x="502" y="70" fill="#FDA4AF" font-size="10">配列外ERR!</text>
                    </g>
                    <g fill="#FACC15" font-size="13" font-weight="bold" text-anchor="middle">
                        <text x="102" y="61">←</text><text x="190" y="61">←</text><text x="278" y="61">←</text><text x="366" y="61">←</text>
                    </g>
                    <text x="455" y="61" fill="#EF4444" font-size="13" font-weight="bold" text-anchor="middle">×</text>
                    <text x="280" y="106" fill="#CBD5E1" font-size="10.8" text-anchor="middle">L[0]←L[1]、L[1]←L[2]、…、最後の有効な代入は <tspan fill="#FEF08A" font-weight="bold">L[ ? ] ← L[n-1]</tspan>（これ以上はL[n]参照でエラー！）</text>
                </svg>
            </div>
        </div>`,
        opts: ['ループ上限は n - 1 まで', 'ループ上限は n - 2 まで', 'ループ上限は n まで回すよ', 'ループ上限は n + 1 まで'],
        ans: 1, exp: 'i+1 が最後の要素 n-1 になるよう、i の上限は n - 2 です。',
        elimReasons: {
            'ループ上限は n - 1 まで': 'i = n-1 のとき L[n] を参照して配列外エラーになります。',
            'ループ上限は n まで回すよ': 'L[n] や L[n+1] を参照してしまい完全に範囲外です。',
            'ループ上限は n + 1 まで': '配列の末尾を大きく飛び越えて参照エラーになります。'
        }
    },
    {
        title: 'Q2. 同着最小番号を残す比較記号（2025本試験型）',
        text: '図の配列 <code>[5, 3, 3]</code> で最小値かつ<strong>最小番号(1番)</strong>を選ぶ条件はどれか。',
        guideHint: 'i = 2 で「A[2]=3 と A[min_idx]=3」を比べたとき、min_idx を 1 のまま残したい（更新したくない）よ！3 と 3 が偽になる記号はどれかな？',
        svg: `<div class="mock-vis-wrap">
            <div class="mock-vis-cap">📋 プログラム2 ＆ 表2：同着値が出たときの更新判定</div>
            <div class="mock-vis-dual">
                <div class="mock-dncl">
                    <div class="mock-dncl-head">プログラム2（最小値添字探索）</div>
                    <pre class="mock-dncl-body"><span class="mock-ln">01</span>A ← [<span class="num">5</span>, <span class="num">3</span>, <span class="num">3</span>]
<span class="mock-ln">02</span>min_idx ← <span class="num">0</span>  <span class="cmt"># 暫定最小の番号</span>
<span class="mock-ln">03</span><span class="kw">for</span> i ← <span class="num">1</span> <span class="kw">to</span> <span class="num">2</span>:
<span class="mock-ln">04</span>  <span class="kw">もし</span> A[i] <span class="blank" data-reveal="&lt;">［ ？ ］</span> A[min_idx] <span class="kw">ならば</span>:
<span class="mock-ln">05</span>    min_idx ← i</pre>
                </div>
                <div class="mock-tbl-box">
                    <div class="mock-tbl-head">表2：配列 A と希望する動き</div>
                    <table class="mock-tbl">
                        <thead><tr><th>i</th><th>A[i]</th><th>暫定値</th><th>希望する動作</th></tr></thead>
                        <tbody>
                            <tr><td>0</td><td>5</td><td>5 (0番)</td><td>初期セット</td></tr>
                            <tr><td>1</td><td>3</td><td>5 (0番)</td><td class="ok-mark">更新する (→1番)</td></tr>
                            <tr><td>2</td><td>3</td><td>3 (1番)</td><td class="ng-mark">更新しない (1番維持)</td></tr>
                        </tbody>
                    </table>
                    <div class="mock-vis-note">配列メモ：<code>A[0]=5</code> ／ <strong style="color:#86EFAC;">A[1]=3（残したい）</strong> ／ <code>A[2]=3</code></div>
                </div>
            </div>
        </div>`,
        opts: ['<= で同着でも上書き更新', '< で小さい時だけ更新する', '== で等しい時だけ更新する', '!= で異なる時だけ更新する'],
        ans: 1, exp: '厳密な < を使うことで、同着(3==3)の2番で上書きされず最小番号1番が残ります。',
        elimReasons: {
            '<= で同着でも上書き更新': '後ろの同着番号2に上書きされてしまい最小番号になりません。',
            '== で等しい時だけ更新する': 'より小さい値が見つかった時に更新できず誤りです。',
            '!= で異なる時だけ更新する': '大小関係を無視して更新してしまうので最小値が求まりません。'
        }
    },
    {
        title: 'Q3. 二分探索の無限ループ防止',
        text: '昇順配列で <code>A[chuo] &lt; target</code> のとき、正しい左端 <code>hidari</code> の更新はどれか。',
        guideHint: '中央 chuo 自身はすでに「target より小さい（不一致）」と確認済みだよ！次の範囲に chuo を残したままだとどうなるかな？',
        svg: `<div class="mock-vis-wrap">
            <div class="mock-vis-cap">📋 プログラム3 ＆ 図3：昇順配列の二分探索絞り込み</div>
            <div class="mock-dncl" style="margin-bottom:8px;">
                <div class="mock-dncl-head">プログラム3（二分探索の一部）</div>
                <pre class="mock-dncl-body"><span class="mock-ln">01</span>chuo ← (hidari + migi) ÷ <span class="num">2</span>  <span class="cmt"># 小数点以下切捨て</span>
<span class="mock-ln">02</span><span class="kw">もし</span> A[chuo] == target <span class="kw">ならば</span>: 見つかった！
<span class="mock-ln">03</span><span class="kw">そうでなくもし</span> A[chuo] &lt; target <span class="kw">ならば</span>:
<span class="mock-ln">04</span>  <span class="blank" data-reveal="hidari = chuo + 1">［ ？ ］</span>  <span class="cmt"># 右半分だけを探したい</span></pre>
            </div>
            <div class="mock-vis-svg-box">
                <svg viewBox="0 0 560 132" role="img" aria-label="二分探索で中央の右半分へ絞り込む図">
                    <rect x="0" y="0" width="560" height="132" rx="6" fill="#0B152B"/>
                    <text x="20" y="20" fill="#7DD3FC" font-size="11" font-weight="bold">昇順配列 A（添字 0〜7）　今 A[chuo] &lt; target が判明！</text>
                    <g font-family="Consolas, monospace" text-anchor="middle" font-weight="bold">
                        <rect x="24" y="36" width="58" height="38" rx="5" fill="#1E293B" stroke="#475569" opacity="0.5"/>
                        <text x="53" y="52" fill="#94A3B8" font-size="9.5">[0]</text><text x="53" y="67" fill="#94A3B8" font-size="11">12</text>
                        <rect x="88" y="36" width="58" height="38" rx="5" fill="#1E293B" stroke="#475569" opacity="0.5"/>
                        <text x="117" y="52" fill="#94A3B8" font-size="9.5">[1]</text><text x="117" y="67" fill="#94A3B8" font-size="11">24</text>
                        <rect x="152" y="36" width="58" height="38" rx="5" fill="#1E293B" stroke="#475569" opacity="0.5"/>
                        <text x="181" y="52" fill="#94A3B8" font-size="9.5">[2]</text><text x="181" y="67" fill="#94A3B8" font-size="11">38</text>
                        <rect x="216" y="36" width="60" height="38" rx="5" fill="#7F1D1D" stroke="#F87171" stroke-width="2"/>
                        <text x="246" y="52" fill="#FCA5A5" font-size="9">chuo(済)</text><text x="246" y="67" fill="#FFFFFF" font-size="11">45</text>
                        <rect x="282" y="36" width="58" height="38" rx="5" fill="#064E3B" stroke="#34D399" stroke-width="2"/>
                        <text x="311" y="52" fill="#86EFAC" font-size="9.5">[4]</text><text x="311" y="67" fill="#FFFFFF" font-size="11">59</text>
                        <rect x="346" y="36" width="58" height="38" rx="5" fill="#064E3B" stroke="#34D399" stroke-width="1.6"/>
                        <text x="375" y="52" fill="#86EFAC" font-size="9.5">[5]</text><text x="375" y="67" fill="#FFFFFF" font-size="11">68</text>
                        <rect x="410" y="36" width="58" height="38" rx="5" fill="#064E3B" stroke="#34D399" stroke-width="1.6"/>
                        <text x="439" y="52" fill="#86EFAC" font-size="9.5">[6]</text><text x="439" y="67" fill="#FFFFFF" font-size="11">72</text>
                        <rect x="474" y="36" width="62" height="38" rx="5" fill="#064E3B" stroke="#34D399" stroke-width="1.6"/>
                        <text x="505" y="52" fill="#86EFAC" font-size="9">migi[7]</text><text x="505" y="67" fill="#FFFFFF" font-size="11">89</text>
                    </g>
                    <line x1="24" y1="88" x2="276" y2="88" stroke="#64748B" stroke-width="2" stroke-dasharray="4 3"/>
                    <text x="150" y="106" fill="#FCA5A5" font-size="10.2" text-anchor="middle">× 探索不要（chuo も不一致で確認済）</text>
                    <line x1="282" y1="88" x2="536" y2="88" stroke="#34D399" stroke-width="3"/>
                    <text x="409" y="106" fill="#86EFAC" font-size="10.5" font-weight="bold" text-anchor="middle">○ 次の探索範囲（左端をどこに動かす？）</text>
                </svg>
            </div>
        </div>`,
        opts: ['hidari = chuo とする', 'hidari = chuo + 1', 'hidari = chuo - 1', 'migi = chuo + 1 に'],
        ans: 1, exp: 'chuo は不一致と確認済みのため +1 して探索範囲を確実に縮めます。',
        elimReasons: {
            'hidari = chuo とする': 'chuoが範囲に残り続けるため無限ループの罠に陥ります。',
            'hidari = chuo - 1': '探索範囲を縮めず左へ広げてしまうため誤りです。',
            'migi = chuo + 1 に': '右端ではなく左端を動かす場面なので対象変数が逆です。'
        }
    },
    {
        title: 'Q4. 配列外参照（0始まり添字）',
        text: '図のように 0 から数える長さ 5 の配列で、エラーが起きる参照式はどれか。',
        guideHint: '0番から数え始めると、5個目の要素の添字は何番で終わるかな？図4の有効範囲と赤枠を見比べよう！',
        svg: `<div class="mock-vis-wrap">
            <div class="mock-vis-cap">📊 図4：長さ5・0始まり配列 A のメモリ配置図</div>
            <div class="mock-vis-svg-box" style="margin-bottom:8px;">
                <svg viewBox="0 0 560 120" role="img" aria-label="長さ5の0始まり配列メモリ配置図">
                    <rect x="0" y="0" width="560" height="120" rx="6" fill="#0B152B"/>
                    <g font-family="Consolas, monospace" font-weight="bold" text-anchor="middle">
                        <rect x="16" y="28" width="68" height="48" rx="6" fill="rgba(239,68,68,0.16)" stroke="#EF4444" stroke-dasharray="4 3"/>
                        <text x="50" y="49" fill="#FCA5A5" font-size="10">A[-1]</text>
                        <text x="50" y="65" fill="#FDA4AF" font-size="9.5">範囲外</text>

                        <rect x="92" y="28" width="70" height="48" rx="6" fill="#1E293B" stroke="#38BDF8" stroke-width="1.8"/>
                        <text x="127" y="48" fill="#7DD3FC" font-size="10.5">A[0]</text>
                        <text x="127" y="67" fill="#FFFFFF" font-size="13">10</text>

                        <rect x="169" y="28" width="70" height="48" rx="6" fill="#1E293B" stroke="#38BDF8" stroke-width="1.8"/>
                        <text x="204" y="48" fill="#7DD3FC" font-size="10.5">A[1]</text>
                        <text x="204" y="67" fill="#FFFFFF" font-size="13">20</text>

                        <rect x="246" y="28" width="70" height="48" rx="6" fill="#1E293B" stroke="#38BDF8" stroke-width="1.8"/>
                        <text x="281" y="48" fill="#7DD3FC" font-size="10.5">A[2]</text>
                        <text x="281" y="67" fill="#FFFFFF" font-size="13">30</text>

                        <rect x="323" y="28" width="70" height="48" rx="6" fill="#1E293B" stroke="#38BDF8" stroke-width="1.8"/>
                        <text x="358" y="48" fill="#7DD3FC" font-size="10.5">A[3]</text>
                        <text x="358" y="67" fill="#FFFFFF" font-size="13">40</text>

                        <rect x="400" y="28" width="70" height="48" rx="6" fill="#1E293B" stroke="#34D399" stroke-width="1.8"/>
                        <text x="435" y="48" fill="#86EFAC" font-size="10.5">A[4]</text>
                        <text x="435" y="67" fill="#FFFFFF" font-size="13">50</text>

                        <rect x="478" y="28" width="68" height="48" rx="6" fill="rgba(239,68,68,0.16)" stroke="#EF4444" stroke-dasharray="4 3"/>
                        <text x="512" y="49" fill="#FCA5A5" font-size="10">A[5]</text>
                        <text x="512" y="65" fill="#FDA4AF" font-size="9.5">範囲外</text>
                    </g>
                    <line x1="92" y1="88" x2="470" y2="88" stroke="#34D399" stroke-width="2.5"/>
                    <text x="281" y="106" fill="#86EFAC" font-size="11" font-weight="bold" text-anchor="middle">有効な添字範囲：0 〜 4（全部で5個）</text>
                </svg>
            </div>
            <table class="mock-tbl">
                <thead><tr><th>配列名</th><th>要素数（長さ）</th><th>先頭添字</th><th>末尾添字</th></tr></thead>
                <tbody><tr><td><code>A</code></td><td>5</td><td>0</td><td>4（長さ - 1）</td></tr></tbody>
            </table>
        </div>`,
        opts: ['先頭要素の A[0] を参照', '添字が5の A[5] を参照', '中間要素の A[2] を参照', '末尾要素の A[4] を参照'],
        ans: 1, exp: '長さ5の配列の有効添字は 0〜4 のため、A[5] は配列外参照エラーです。',
        elimReasons: {
            '先頭要素の A[0] を参照': '0始まりなので A[0]=10 は正常に参照できます。',
            '中間要素の A[2] を参照': '0〜4の範囲内（30）なので正常です。',
            '末尾要素の A[4] を参照': '5番目の要素(50)が添字4なので正常です。'
        }
    },
    {
        title: 'Q5. 8bit符号なし整数の桁あふれ',
        text: '図の 8bit 符号なし整数 <code>11111111 (255)</code> に <code>+1</code> した時に起きる現象はどれか。',
        guideHint: '整数を決められたビット数（8マス）で足し算して、9マス目にはみ出る現象の名前を思い出そう！小数同士の誤差と混同しないように！',
        svg: `<div class="mock-vis-wrap">
            <div class="mock-vis-cap">📊 図5：8bitレジスタの2進数筆算と 9bit目のはみ出し</div>
            <div class="mock-vis-svg-box">
                <svg viewBox="0 0 560 154" role="img" aria-label="8bit整数11111111に1を足して9bit目へあふれる図">
                    <rect x="0" y="0" width="560" height="154" rx="6" fill="#0B152B"/>
                    <g font-family="Consolas, monospace" text-anchor="middle" font-weight="bold">
                        <text x="58" y="20" fill="#FCA5A5" font-size="9.5">9bit目</text>
                        <text x="114" y="20" fill="#7DD3FC" font-size="9.5">128</text>
                        <text x="164" y="20" fill="#7DD3FC" font-size="9.5">64</text>
                        <text x="214" y="20" fill="#7DD3FC" font-size="9.5">32</text>
                        <text x="264" y="20" fill="#7DD3FC" font-size="9.5">16</text>
                        <text x="314" y="20" fill="#7DD3FC" font-size="9.5">8</text>
                        <text x="364" y="20" fill="#7DD3FC" font-size="9.5">4</text>
                        <text x="414" y="20" fill="#7DD3FC" font-size="9.5">2</text>
                        <text x="464" y="20" fill="#7DD3FC" font-size="9.5">1</text>

                        <text x="58" y="45" fill="#94A3B8" font-size="11"> </text>
                        <rect x="92" y="28" width="44" height="26" rx="4" fill="#1E293B" stroke="#475569"/>
                        <text x="114" y="46" fill="#FEF08A" font-size="13">1</text>
                        <rect x="142" y="28" width="44" height="26" rx="4" fill="#1E293B" stroke="#475569"/>
                        <text x="164" y="46" fill="#FEF08A" font-size="13">1</text>
                        <rect x="192" y="28" width="44" height="26" rx="4" fill="#1E293B" stroke="#475569"/>
                        <text x="214" y="46" fill="#FEF08A" font-size="13">1</text>
                        <rect x="242" y="28" width="44" height="26" rx="4" fill="#1E293B" stroke="#475569"/>
                        <text x="264" y="46" fill="#FEF08A" font-size="13">1</text>
                        <rect x="292" y="28" width="44" height="26" rx="4" fill="#1E293B" stroke="#475569"/>
                        <text x="314" y="46" fill="#FEF08A" font-size="13">1</text>
                        <rect x="342" y="28" width="44" height="26" rx="4" fill="#1E293B" stroke="#475569"/>
                        <text x="364" y="46" fill="#FEF08A" font-size="13">1</text>
                        <rect x="392" y="28" width="44" height="26" rx="4" fill="#1E293B" stroke="#475569"/>
                        <text x="414" y="46" fill="#FEF08A" font-size="13">1</text>
                        <rect x="442" y="28" width="44" height="26" rx="4" fill="#1E293B" stroke="#475569"/>
                        <text x="464" y="46" fill="#FEF08A" font-size="13">1</text>
                        <text x="520" y="46" fill="#CBD5E1" font-size="11">(255)</text>

                        <text x="24" y="77" fill="#38BDF8" font-size="15">+</text>
                        <text x="114" y="77" fill="#94A3B8" font-size="13">0</text>
                        <text x="164" y="77" fill="#94A3B8" font-size="13">0</text>
                        <text x="214" y="77" fill="#94A3B8" font-size="13">0</text>
                        <text x="264" y="77" fill="#94A3B8" font-size="13">0</text>
                        <text x="314" y="77" fill="#94A3B8" font-size="13">0</text>
                        <text x="364" y="77" fill="#94A3B8" font-size="13">0</text>
                        <text x="414" y="77" fill="#94A3B8" font-size="13">0</text>
                        <text x="464" y="77" fill="#86EFAC" font-size="13">1</text>
                        <text x="520" y="77" fill="#CBD5E1" font-size="11">(+1)</text>

                        <line x1="18" y1="88" x2="546" y2="88" stroke="#94A3B8" stroke-width="2"/>

                        <rect x="34" y="96" width="48" height="28" rx="4" fill="rgba(239,68,68,0.28)" stroke="#EF4444" stroke-width="2" stroke-dasharray="4 2"/>
                        <text x="58" y="115" fill="#FCA5A5" font-size="14">1</text>
                        <rect x="92" y="96" width="394" height="28" rx="4" fill="rgba(56,189,248,0.12)" stroke="#38BDF8" stroke-width="1.5"/>
                        <text x="114" y="115" fill="#E0F2FE" font-size="13.5">0</text>
                        <text x="164" y="115" fill="#E0F2FE" font-size="13.5">0</text>
                        <text x="214" y="115" fill="#E0F2FE" font-size="13.5">0</text>
                        <text x="264" y="115" fill="#E0F2FE" font-size="13.5">0</text>
                        <text x="314" y="115" fill="#E0F2FE" font-size="13.5">0</text>
                        <text x="364" y="115" fill="#E0F2FE" font-size="13.5">0</text>
                        <text x="414" y="115" fill="#E0F2FE" font-size="13.5">0</text>
                        <text x="464" y="115" fill="#E0F2FE" font-size="13.5">0</text>
                        <text x="520" y="115" fill="#FCA5A5" font-size="11">(格納=0!)</text>
                    </g>
                    <text x="280" y="143" fill="#FEF08A" font-size="11" font-weight="bold" text-anchor="middle">⚠ 8bitの箱に入りきらず、最上位の「1」が外側へはみ出した！（最大値 255 を超過）</text>
                </svg>
            </div>
        </div>`,
        opts: ['桁落ち誤差が発生するよ', 'オーバーフローが発生する', '丸め誤差だけが発生するよ', '情報落ちだけが発生するよ'],
        ans: 1, exp: '表現できるビット幅の上限を超えて桁がはみ出す現象をオーバーフロー（桁あふれ）といいます。',
        elimReasons: {
            '桁落ち誤差が発生するよ': '桁落ちは近い小数同士の引き算で有効桁が減る誤差です。',
            '丸め誤差だけが発生するよ': '丸め誤差は無限小数を途中で切り捨て/四捨五入する誤差です。',
            '情報落ちだけが発生するよ': '情報落ちは極端に大小の違う浮動小数の足し算で起きます。'
        }
    },
    {
        title: 'Q6. 境界値テストの設計',
        text: '「60点以上なら合格」と判定するプログラムのテスト値（境界値分析）として最適な組はどれか。',
        guideHint: 'もしプログラムの「>=」をうっかり「>」と書き間違えたら、何点を入れたときだけ判定がズレるかな？その前後3点を狙おう！',
        svg: `<div class="mock-vis-wrap">
            <div class="mock-vis-cap">📊 図6：合格判定ライン（60点以上）の数直線とテスト視点</div>
            <div class="mock-vis-svg-box" style="margin-bottom:8px;">
                <svg viewBox="0 0 560 132" role="img" aria-label="60点以上の合格境界数直線と境界値テスト範囲">
                    <rect x="0" y="0" width="560" height="132" rx="6" fill="#0B152B"/>
                    <rect x="30" y="40" width="290" height="28" rx="4" fill="rgba(239,68,68,0.18)" stroke="#EF4444" stroke-dasharray="4 3"/>
                    <text x="175" y="59" fill="#FCA5A5" font-size="11.5" font-weight="bold" text-anchor="middle">不合格ゾーン（0 〜 59点）</text>
                    <rect x="320" y="40" width="210" height="28" rx="4" fill="rgba(16,185,129,0.22)" stroke="#34D399" stroke-width="1.8"/>
                    <text x="425" y="59" fill="#A7F3D0" font-size="11.5" font-weight="bold" text-anchor="middle">合格ゾーン（60 〜 100点）</text>
                    <line x1="30" y1="86" x2="530" y2="86" stroke="#94A3B8" stroke-width="2.5"/>
                    <line x1="320" y1="24" x2="320" y2="100" stroke="#FACC15" stroke-width="3" stroke-dasharray="5 3"/>
                    <circle cx="320" cy="86" r="7" fill="#FACC15" stroke="#0B152B" stroke-width="2"/>
                    <rect x="276" y="10" width="88" height="22" rx="11" fill="#78350F" stroke="#FACC15" stroke-width="1.5"/>
                    <text x="320" y="25" fill="#FEF08A" font-size="10.5" font-weight="bold" text-anchor="middle">境界：60点</text>
                    <text x="30" y="108" fill="#94A3B8" font-size="10.5" text-anchor="middle">0</text>
                    <text x="180" y="108" fill="#94A3B8" font-size="10.5" text-anchor="middle">30</text>
                    <text x="320" y="114" fill="#FEF08A" font-size="11.5" font-weight="bold" text-anchor="middle">直前・境界・直後を集中検証！</text>
                    <text x="530" y="108" fill="#94A3B8" font-size="10.5" text-anchor="middle">100</text>
                </svg>
            </div>
            <table class="mock-tbl">
                <thead><tr><th>テスト設計のねらい</th><th>検出できるバグの例</th></tr></thead>
                <tbody><tr><td><strong>境界値分析</strong></td><td><code>&gt;=</code> と <code>&gt;</code> の取り違えなど「1ズレバグ」を最小回数で発見！</td></tr></tbody>
            </table>
        </div>`,
        opts: ['0点と50点と100点を調べる', '59点・60点・61点を調べる', '10点と50点と90点を調べる', '20点と50点と80点を調べる'],
        ans: 1, exp: '1ズレバグ（>と>=の間違いなど）を最も効率よく見つけられるのは境界前後の 59・60・61 です。',
        elimReasons: {
            '0点と50点と100点を調べる': '極端な値だけでは60点付近の > / >= ミスを見落とします。',
            '10点と50点と90点を調べる': '境界から離れすぎていて1ズレバグを検出できません。',
            '20点と50点と80点を調べる': 'こちらも境界から遠く、バグ検出率が低くなります。'
        }
    },
];

let quizData = [], quizAnswers = {};
function prepareQuiz() {
    const slots = LegoUI.buildBalancedSlots(quizDataRaw.length, 4);
    quizData = quizDataRaw.map((q, idx) => {
        const ansText = q.opts[q.ans], dist = q.opts.filter((_, i) => i !== q.ans);
        const slot = slots[idx] % 4, newOpts = []; let di = 0;
        for (let s = 0; s < 4; s++) newOpts.push(s === slot ? ansText : dist[di++]);
        return { ...q, opts: newOpts, ans: slot };
    });
}
function runQuizGuide(qi) {
    const q = quizData[qi]; if (!q) return;
    const wrongs = q.opts.map((_, idx) => idx).filter(idx => idx !== q.ans).slice(0, 2);
    const lines = wrongs.map(oi => {
        const row = document.getElementById(`qrow-${qi}-${oi}`);
        if (row) { row.classList.add('elim'); row.querySelector('.quiz-elim-btn')?.classList.add('active'); }
        const optText = q.opts[oi];
        const reason = (q.elimReasons && q.elimReasons[optText]) || '図や定義と矛盾する選択肢です。';
        return `<div>✂️ <strong>${oi + 1}. ${optText}</strong> を除外：${reason}</div>`;
    });
    const box = document.getElementById(`qguide-${qi}`);
    if (box) { box.innerHTML = '<strong>💡 絞込ガイド（誤答カット＆理由むす）：</strong>' + lines.join(''); box.classList.add('show'); }
    sound.playClick();
}
function renderQuiz() {
    const wrap = document.getElementById('quiz-list'); if (!wrap) return;
    wrap.innerHTML = quizData.map((q, qi) => `<div class="quiz-card" id="qcard-${qi}">
        <div class="quiz-qtitle">${q.title}</div><div class="quiz-qtext">${q.text}</div>
        <div class="quiz-visual">${q.svg}</div>
        <div class="quiz-guide-row">
            <button type="button" class="quiz-guide-btn" data-qi="${qi}" onclick="runQuizGuide(${qi})">💡 絞込ガイド（誤答カット＆理由）</button>
            <div class="quiz-guide-box" id="qguide-${qi}"></div>
        </div>
        <div class="quiz-opts">${q.opts.map((opt, oi) => `<div class="quiz-opt-row" id="qrow-${qi}-${oi}">
            <button type="button" class="opt-btn" onclick="answerQuiz(${qi},${oi},this)">${oi + 1}. ${opt}</button>
            <button type="button" class="quiz-elim-btn" onclick="toggleElim(${qi},${oi},this)">✂️</button>
        </div>`).join('')}</div>
        <div class="quiz-exp" id="qexp-${qi}"></div></div>`).join('');
}
function toggleElim(qi, oi, btn) { document.getElementById(`qrow-${qi}-${oi}`)?.classList.toggle('elim'); btn.classList.toggle('active'); sound.playClick(); }
function answerQuiz(qi, oi, btn) {
    const q = quizData[qi], card = document.getElementById(`qcard-${qi}`); if (!card) return;
    quizAnswers[qi] = oi;
    card.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('correct', 'wrong'));
    btn.classList.add(oi === q.ans ? 'correct' : 'wrong');
    oi === q.ans ? sound.playSuccess() : sound.playAlert();
    const expEl = document.getElementById(`qexp-${qi}`);
    if (expEl) { expEl.innerHTML = `${oi === q.ans ? '✅ <strong>正解むす！</strong>' : '❌ <strong>不正解むす！</strong>'} ${q.exp}`; expEl.classList.add('show'); }
    const answered = Object.keys(quizAnswers).length;
    const correct = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    const b3 = document.getElementById('badge-s3');
    if (b3) { b3.textContent = `${correct} / 6 問`; if (answered === 6) { b3.classList.add('ok'); clearedStages[3] = true; updateHud(); } }
}
function showClear() {
    sound.playFanfare(); showScreen('screen-clear');
    const qCnt = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    document.getElementById('clear-quiz') && (document.getElementById('clear-quiz').textContent = `${qCnt}/6`);
    updateHud();
    LegoUI.mountPasscodeBox('passcode-slot', '左シフトはnマイナス2で境界値1ズレ即ミスを完全回避むす', sound, {
        badges: qCnt === 6 ? ['★', '👑'] : qCnt >= 4 ? ['★'] : [],
        badgeDefs: [{ icon: '★', label: '共テ演習4問以上', earned: qCnt >= 4 }, { icon: '👑', label: '境界値マスター', earned: qCnt === 6 }]
    });
}

drawTitle();
renderTrap();
renderS2();
prepareQuiz();
renderQuiz();
updateHud();
