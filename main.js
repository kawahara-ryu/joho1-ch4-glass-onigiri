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
        text: '要素数 <code>n</code> の配列を左へ1つ詰める <code>L[i] = L[i+1]</code> の正しいループ上限はどれか。',
        svg: '<svg viewBox="0 0 380 56" width="100%" style="max-width:380px;"><text x="190" y="32" fill="#FEF08A" font-size="12" font-family="Consolas" text-anchor="middle">L[0] ← L[1] ... L[n-2] ← L[n-1]</text></svg>',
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
        svg: '<svg viewBox="0 0 380 56" width="100%" style="max-width:380px;"><rect x="64" y="10" width="70" height="36" fill="#29180E" stroke="#F59E0B"/><text x="99" y="33" fill="#FFF" text-anchor="middle">0: 5</text><rect x="154" y="10" width="70" height="36" fill="#29180E" stroke="#10B981"/><text x="189" y="33" fill="#86EFAC" text-anchor="middle">1: 3</text><rect x="244" y="10" width="70" height="36" fill="#29180E" stroke="#F59E0B"/><text x="279" y="33" fill="#FFF" text-anchor="middle">2: 3</text></svg>',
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
        svg: '<svg viewBox="0 0 380 54" width="100%" style="max-width:380px;"><text x="190" y="31" fill="#FDE047" font-size="11" font-family="Consolas" text-anchor="middle">[済 | chuo(不一致) | ←ここから右を探す]</text></svg>',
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
        svg: '<svg viewBox="0 0 380 56" width="100%" style="max-width:380px;"><text x="190" y="32" fill="#FCA5A5" font-size="12" font-family="Consolas" text-anchor="middle">A = [10, 20, 30, 40, 50]（長さ5）</text></svg>',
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
        svg: '<svg viewBox="0 0 380 56" width="100%" style="max-width:380px;"><text x="190" y="32" fill="#FEF08A" font-size="12" font-family="Consolas" text-anchor="middle">11111111 + 1 = [1]00000000 (9bit目!)</text></svg>',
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
        svg: '<svg viewBox="0 0 380 56" width="100%" style="max-width:380px;"><line x1="40" y1="30" x2="340" y2="30" stroke="#78716C" stroke-width="2"/><line x1="190" y1="12" x2="190" y2="48" stroke="#F59E0B" stroke-width="2.5"/><text x="190" y="53" fill="#FEF08A" font-size="10" text-anchor="middle">境界 60点</text></svg>',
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
