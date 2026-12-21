/**
 * LEGO Review & Guide Plugin (lego-review.js) v1.0
 * 1行 <script src="./lego-review.js"></script> を追加するだけで以下3機能を自動マウント：
 *  A. 誤答リベンジ復習ループ ＆ 弱点タグ診断カルテ（全問撃破で「★リベンジ完全制覇」ゴールド認定）
 *  B. 🔰 ゼロからガイドモード（アクティブステージに応じた1行実況＋光リング誘導）
 *  C. ✨ クリア紙吹雪 ＆ 看板バナーのクリア済スタンプ演出
 *
 * ※ transform: scale() 脈動は不使用（box-shadowのみ）
 * ※ 合字防止CSSを先頭に必須記載
 */
(function () {
    'use strict';

    if (window.LegoReview) return;

    const CSS = `
*, *::before, *::after {
    font-variant-ligatures: none !important;
    font-feature-settings: "liga" 0, "calt" 0 !important;
}
/* 🔰 ゼロからガイドバー（通常フロー配置で他UIを隠さない） */
.lego-guide-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    background: linear-gradient(90deg, #0B193C, #172554);
    border: 2px solid #38BDF8;
    border-radius: 10px;
    padding: 7px 11px;
    margin: 0 0 10px 0;
    color: #F8FAFC;
    font-size: 0.80rem;
    line-height: 1.4;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
    font-family: 'Segoe UI', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
}
.lego-guide-bar.is-collapsed .lego-guide-text { display: none; }
.lego-guide-left { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 180px; }
.lego-guide-pill {
    background: #FACC15;
    color: #050B18;
    font-weight: 900;
    font-size: 0.72rem;
    padding: 2px 8px;
    border-radius: 999px;
    white-space: nowrap;
}
.lego-guide-text { color: #E0F2FE; font-weight: 700; }
.lego-guide-toggle {
    background: #1E293B;
    color: #FEF08A;
    border: 1.5px solid #FACC15;
    border-radius: 6px;
    padding: 3px 9px;
    font-size: 0.72rem;
    font-weight: 900;
    cursor: pointer;
    white-space: nowrap;
}
.lego-guide-toggle:hover { background: #334155; }

/* 光リング誘導（box-shadowのみ・transform: scale不使用） */
@keyframes legoGuideRing {
    0% { box-shadow: 0 0 0 0 rgba(250, 204, 21, 0.75); }
    70% { box-shadow: 0 0 0 7px rgba(250, 204, 21, 0); }
    100% { box-shadow: 0 0 0 0 rgba(250, 204, 21, 0); }
}
.lego-guide-ring {
    outline: 2px solid #FACC15 !important;
    outline-offset: 2px;
    animation: legoGuideRing 1.6s ease-out infinite;
}

/* 🔥 誤答リベンジ復習パネル */
.lego-revenge-panel {
    margin: 14px 0 8px 0;
    background: #0F172A;
    border: 2px solid #F97316;
    border-radius: 12px;
    padding: 12px 14px;
    color: #F8FAFC;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
    font-family: 'Segoe UI', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
}
.lego-revenge-panel.is-complete {
    border-color: #FACC15;
    background: linear-gradient(135deg, #1E1B4B, #422006);
}
.lego-rv-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 8px;
}
.lego-rv-title { font-size: 0.92rem; font-weight: 900; color: #FDBA74; }
.lego-revenge-panel.is-complete .lego-rv-title { color: #FEF08A; }
.lego-rv-tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 8px 0; }
.lego-rv-tag {
    background: rgba(249, 115, 22, 0.18);
    border: 1px solid #FB923C;
    color: #FED7AA;
    font-size: 0.72rem;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: 999px;
}
.lego-rv-advice {
    background: rgba(15, 23, 42, 0.7);
    border-left: 3px solid #FACC15;
    padding: 6px 10px;
    border-radius: 4px;
    font-size: 0.78rem;
    color: #FEF9C3;
    margin-bottom: 10px;
}
.lego-rv-btn {
    background: linear-gradient(135deg, #F97316, #EA580C);
    color: #FFF;
    border: 2px solid #FED7AA;
    border-radius: 8px;
    padding: 8px 16px;
    font-weight: 900;
    font-size: 0.84rem;
    cursor: pointer;
}
.lego-rv-btn:hover { filter: brightness(1.08); }
.lego-rv-card {
    margin-top: 10px;
    background: #020617;
    border: 2px solid #38BDF8;
    border-radius: 10px;
    padding: 11px 12px;
}
.lego-rv-qhead { font-size: 0.78rem; color: #38BDF8; font-weight: 900; margin-bottom: 4px; }
.lego-rv-qtext { font-size: 0.88rem; color: #F8FAFC; font-weight: 700; margin-bottom: 8px; line-height: 1.5; }
.lego-rv-opts { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 7px; }
.lego-rv-opt {
    background: #1E293B;
    color: #F8FAFC;
    border: 1.5px solid #64748B;
    border-radius: 8px;
    padding: 8px 10px;
    font-size: 0.82rem;
    font-weight: 700;
    text-align: left;
    cursor: pointer;
}
.lego-rv-opt:hover:not(:disabled) { border-color: #FACC15; background: #334155; }
.lego-rv-opt.correct { background: #14532D; border-color: #22C55E; color: #DCFCE7; }
.lego-rv-opt.wrong { background: #7F1D1D; border-color: #EF4444; color: #FEE2E2; }
.lego-rv-exp {
    margin-top: 8px;
    padding: 8px 10px;
    border-radius: 6px;
    font-size: 0.80rem;
    line-height: 1.45;
    background: #0B193C;
    border-left: 3px solid #22C55E;
    color: #E2E8F0;
}
.lego-rv-exp.miss { border-left-color: #EF4444; }

/* 🏆 ゴールド完全制覇バッジ（クリア画面用） */
.lego-gold-ribbon {
    margin: 10px auto 6px auto;
    padding: 8px 14px;
    border-radius: 10px;
    background: linear-gradient(135deg, #FEF08A, #F59E0B);
    color: #050B18;
    border: 2px solid #FFFBEB;
    font-weight: 900;
    font-size: 0.86rem;
    text-align: center;
    box-shadow: 0 4px 14px rgba(245, 158, 11, 0.45);
}

/* 看板バナー上のクリア済スタンプ */
.hero-banner-wrap { position: relative; }
.lego-clear-stamp {
    position: absolute;
    right: 10px;
    bottom: 10px;
    background: #DC2626;
    color: #FEF08A;
    border: 3px double #FEF08A;
    border-radius: 50%;
    width: 68px;
    height: 68px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-weight: 900;
    font-size: 0.68rem;
    line-height: 1.1;
    transform: rotate(-12deg);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
    pointer-events: none;
}
`;

    const TAG_RULES = [
        { tag: 'アルゴリズム/探索', re: /ソート|整列|バブル|選択|挿入|探索|二分|線形|迷路|BFS|DFS|キュー|スタック|再帰|計算量/, tip: 'トレース表で「1周ごとの変化」を紙に書くと一瞬で整理できるニャ！' },
        { tag: '境界値/配列', re: /境界|1ズレ|添字|配列|0始まり|n-2|n-1|桁あふれ|ループ|二重|インデックス/, tip: '配列は「0番〜要素数-1番」！端っこの値（最小-1 / 最小 / 最大）を必ず代入チェック！' },
        { tag: 'ネットワーク/IP', re: /HTTP|HTTPS|TLS|暗号|盗聴|改ざん|DNS|IP|TCP|UDP|ルータ|転送|DHCP|NAT|SMTP|POP|IMAP|404|500|LAN|パケット/, tip: '「名前解決=DNS / 配送=IP / 信頼分割=TCP / 暗号=HTTPS」の役割分担を押さえよう！' },
        { tag: '2進数/データ量', re: /2進|16進|RGB|bit|Byte|ビット|バイト|圧縮|補数|シフト|画素|標本|量子|符号|パリティ|ASCII|Unicode/, tip: '公式忍術バー（右下）の「♪音データ」「▣画像量」「01 2進数」で即検算しよう！' },
        { tag: '統計/箱ひげ図', re: /箱ひげ|四分位|IQR|外れ値|中央値|平均|分散|相関|残差|回帰|検定|p値|度数|クロス|ヒストグラム/, tip: '外れ値は「Q3 + 1.5×IQR」超え！相関≠因果（第三の要因）に注意！' },
        { tag: '知財/デザイン', re: /著作|特許|意匠|商標|実用新案|CC|ライセンス|UD|ユニバーサル|配色|コントラスト|著作権|PDCA|KPI/, tip: '「無方式=著作権 / 審査あり20年=特許 / デザイン25年=意匠 / 10年更新=商標」を確認！' },
    ];

    const state = {
        wrongMap: new Map(), // qKey -> { key, title, text, opts, ans, exp, tag, tip, resolved }
        revengeQueue: [],
        revengePos: 0,
        revengeActive: false,
        revengeCompleted: false,
        guideOpen: true,
        guideRingEl: null,
        confettiFired: false,
        goldApplied: false,
    };

    function getSound() {
        if (typeof sound !== 'undefined' && sound) return sound;
        if (window.sound) return window.sound;
        return null;
    }

    function escapeHtml(s) {
        return String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\x22/g, '&quot;')
            .replace(/\x27/g, '&#39;');
    }

    function detectTag(text) {
        for (const r of TAG_RULES) {
            if (r.re.test(text)) return { tag: r.tag, tip: r.tip };
        }
        return { tag: '総合/情報I', tip: '「📘 虎の巻」と「🥷 忍術公式」を見比べて、キーワードの対比を整理しよう！' };
    }

    function extractCardInfo(card, idx) {
        const titleEl = card.querySelector('.q-head, .quiz-title, h3, h4, strong');
        const title = titleEl ? titleEl.textContent.trim().slice(0, 60) : `Q${idx + 1}`;
        const textEl = card.querySelector('.q-text, .quiz-text, .q-body, p');
        const rawText = textEl ? textEl.textContent.trim() : card.textContent.trim().slice(0, 140);
        const expEl = card.querySelector('.q-exp, .quiz-exp, .exp-box');
        const exp = expEl ? expEl.textContent.trim() : '正解の定義と図表の条件をもう一度見直そう！';

        // 選択肢はグローバル quizData / quizDataRaw が取れればそれを最優先
        let opts = [];
        let ans = -1;
        let qText = rawText;
        let qExp = exp;

        const gList = Array.isArray(window.quizData) ? window.quizData
            : (typeof quizData !== 'undefined' && Array.isArray(quizData) ? quizData : null);
        const rawList = Array.isArray(window.quizDataRaw) ? window.quizDataRaw
            : (typeof quizDataRaw !== 'undefined' && Array.isArray(quizDataRaw) ? quizDataRaw : null);

        const matchItem = (list) => {
            if (!list) return null;
            return list.find(it => it && it.title && title && (title.includes(it.title.slice(0, 10)) || it.title.includes(title.slice(0, 10)))) || list[idx] || null;
        };

        const gItem = matchItem(gList);
        const rItem = matchItem(rawList);
        const src = gItem || rItem;

        if (src && Array.isArray(src.opts) && src.opts.length >= 2) {
            opts = src.opts.map(o => typeof o === 'object' ? (o.label || o.text || String(o)) : String(o));
            if (typeof src.ans === 'number') ans = src.ans;
            else if (typeof src.answer === 'number') ans = src.answer;
            else if (Array.isArray(src.opts) && typeof src.opts[0] === 'object') {
                ans = src.opts.findIndex(o => o && (o.ok || o.correct));
            }
            if (src.text) qText = String(src.text).replace(/<[^>]+>/g, '');
            if (src.exp) qExp = String(src.exp).replace(/<[^>]+>/g, '');
        } else {
            // DOMフォールバック
            const optBtns = Array.from(card.querySelectorAll('button.opt-btn, .q-opts button, .quiz-opts button'))
                .filter(b => !b.classList.contains('elim-btn') && !b.classList.contains('cut-btn') && !b.textContent.includes('✂') && !b.textContent.includes('絞込'));
            opts = optBtns.map(b => b.textContent.trim().replace(/^\d+\.\s*/, ''));
            const correctIdx = optBtns.findIndex(b => b.classList.contains('correct'));
            if (correctIdx >= 0) ans = correctIdx;
        }

        const tagInfo = detectTag(title + ' ' + qText + ' ' + opts.join(' ') + ' ' + qExp);
        return {
            key: `q-${idx}`,
            title,
            text: qText,
            opts,
            ans,
            exp: qExp,
            tag: tagInfo.tag,
            tip: tagInfo.tip,
            resolved: false
        };
    }

    function ensureStyles() {
        if (document.getElementById('lego-review-style')) return;
        const st = document.createElement('style');
        st.id = 'lego-review-style';
        st.textContent = CSS;
        document.head.appendChild(st);
    }

    /* -------- A. リベンジ復習パネル -------- */
    function getQuizCards() {
        const list = document.getElementById('quiz-list');
        if (!list) return [];
        return Array.from(list.querySelectorAll('.quiz-card, .q-card, .exam-card')).filter(el => !el.closest('#lego-revenge-panel'));
    }

    function recordWrong(card, idx) {
        if (state.revengeCompleted) state.revengeCompleted = false;
        const info = extractCardInfo(card, idx);
        const existing = state.wrongMap.get(info.key);
        if (existing) {
            existing.resolved = false;
            if (existing.ans < 0 && info.ans >= 0) {
                existing.ans = info.ans;
                existing.opts = info.opts;
            }
        } else {
            state.wrongMap.set(info.key, info);
        }
        renderRevengePanel();
    }

    function recordCorrect(card, idx) {
        const key = `q-${idx}`;
        const existing = state.wrongMap.get(key);
        if (existing && !state.revengeActive) {
            // 本体で正解を選び直した場合は候補から解消
            existing.resolved = true;
            if (Array.from(state.wrongMap.values()).every(v => v.resolved)) {
                state.revengeCompleted = true;
                applyGoldBadgeIfClear();
            }
            renderRevengePanel();
        }
    }

    function ensureRevengeContainer() {
        let panel = document.getElementById('lego-revenge-panel');
        if (panel) return panel;
        const list = document.getElementById('quiz-list');
        if (!list || !list.parentElement) return null;
        panel = document.createElement('div');
        panel.id = 'lego-revenge-panel';
        panel.className = 'lego-revenge-panel';
        panel.style.display = 'none';
        list.insertAdjacentElement('afterend', panel);
        return panel;
    }

    function renderRevengePanel() {
        const items = Array.from(state.wrongMap.values());
        if (!items.length) return;
        const panel = ensureRevengeContainer();
        if (!panel) return;
        panel.style.display = 'block';

        const pending = items.filter(x => !x.resolved);
        const tags = Array.from(new Set((pending.length ? pending : items).map(x => x.tag)));
        const firstTip = (pending[0] || items[0]).tip;

        if (pending.length === 0) {
            panel.classList.add('is-complete');
            panel.innerHTML = `
                <div class="lego-rv-head">
                    <span class="lego-rv-title">🏆 リベンジ完全制覇！誤答した全 ${items.length} 問を撃破しました！</span>
                    <span class="lego-rv-tag" style="border-color:#FACC15;color:#FEF08A;">★ ゴールド認定</span>
                </div>
                <div class="lego-rv-advice" style="margin-bottom:0;">クリア画面のあいことばに「★リベンジ完全制覇」ゴールドリボンが付与されたよ！</div>
            `;
            state.revengeActive = false;
            state.revengeCompleted = true;
            applyGoldBadgeIfClear();
            return;
        }

        panel.classList.remove('is-complete');
        const tagsHtml = tags.map(t => `<span class="lego-rv-tag">弱点: ${escapeHtml(t)}</span>`).join('');

        let quizHtml = '';
        if (state.revengeActive && state.revengeQueue[state.revengePos]) {
            const cur = state.revengeQueue[state.revengePos];
            const optsHtml = cur.opts && cur.opts.length >= 2 && cur.ans >= 0
                ? cur.opts.map((o, oi) => `<button type="button" class="lego-rv-opt" data-rv-opt="${oi}">${oi + 1}. ${escapeHtml(o)}</button>`).join('')
                : `<button type="button" class="lego-rv-opt" data-rv-self="1">✅ 本体の解説を読み直して理解した！（撃破）</button>`;
            quizHtml = `
                <div class="lego-rv-card" id="lego-rv-active-card">
                    <div class="lego-rv-qhead">🔥 リベンジ ${state.revengePos + 1} / ${state.revengeQueue.length} — ${escapeHtml(cur.title)} [${escapeHtml(cur.tag)}]</div>
                    <div class="lego-rv-qtext">${escapeHtml(cur.text)}</div>
                    <div class="lego-rv-opts">${optsHtml}</div>
                    <div id="lego-rv-exp-slot"></div>
                </div>
            `;
        }

        panel.innerHTML = `
            <div class="lego-rv-head">
                <span class="lego-rv-title">🔥 間違えた問題だけリベンジ復習（残 ${pending.length} / ${items.length} 問）</span>
                ${state.revengeActive ? '' : `<button type="button" class="lego-rv-btn" id="lego-rv-start-btn">🔥 リベンジ開始（${pending.length}問）</button>`}
            </div>
            <div class="lego-rv-tags">${tagsHtml}</div>
            <div class="lego-rv-advice">💡 弱点カルテ：${escapeHtml(firstTip)}</div>
            ${quizHtml}
        `;

        const startBtn = document.getElementById('lego-rv-start-btn');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                const s = getSound();
                if (s && s.playClick) s.playClick();
                state.revengeQueue = pending.slice().sort(() => Math.random() - 0.5);
                state.revengePos = 0;
                state.revengeActive = true;
                renderRevengePanel();
            });
        }

        panel.querySelectorAll('[data-rv-opt]').forEach(btn => {
            btn.addEventListener('click', () => handleRevengeAnswer(Number(btn.dataset.rvOpt), btn));
        });
        const selfBtn = panel.querySelector('[data-rv-self]');
        if (selfBtn) {
            selfBtn.addEventListener('click', () => handleRevengeSelfDone());
        }
    }

    function handleRevengeAnswer(choiceIdx, clickedBtn) {
        const cur = state.revengeQueue[state.revengePos];
        if (!cur) return;
        const s = getSound();
        const card = document.getElementById('lego-rv-active-card');
        if (!card) return;
        const expSlot = document.getElementById('lego-rv-exp-slot');
        const allBtns = card.querySelectorAll('[data-rv-opt]');

        if (choiceIdx === cur.ans) {
            if (s && s.playSuccess) s.playSuccess();
            clickedBtn.classList.add('correct');
            allBtns.forEach(b => b.disabled = true);
            cur.resolved = true;
            if (expSlot) {
                expSlot.innerHTML = `<div class="lego-rv-exp"><strong>🎯 リベンジ成功！</strong> ${escapeHtml(cur.exp)}</div>
                    <div style="margin-top:8px;"><button type="button" class="lego-rv-btn" id="lego-rv-next-btn">${state.revengePos + 1 < state.revengeQueue.length ? '次のリベンジへ ▶' : '🏆 結果を見る'}</button></div>`;
                document.getElementById('lego-rv-next-btn')?.addEventListener('click', () => {
                    state.revengePos++;
                    if (state.revengePos >= state.revengeQueue.length) {
                        state.revengeActive = false;
                    }
                    renderRevengePanel();
                });
            }
        } else {
            if (s && s.playAlert) s.playAlert();
            clickedBtn.classList.add('wrong');
            if (expSlot) {
                expSlot.innerHTML = `<div class="lego-rv-exp miss"><strong>まだ惜しい！</strong> ヒント：${escapeHtml(cur.tip)}</div>`;
            }
        }
    }

    function handleRevengeSelfDone() {
        const cur = state.revengeQueue[state.revengePos];
        if (!cur) return;
        const s = getSound();
        if (s && s.playSuccess) s.playSuccess();
        cur.resolved = true;
        state.revengePos++;
        if (state.revengePos >= state.revengeQueue.length) state.revengeActive = false;
        renderRevengePanel();
    }

    function applyGoldBadgeIfClear() {
        if (!state.revengeCompleted || state.goldApplied) return;
        const slot = document.getElementById('passcode-slot');
        if (!slot) return;
        if (slot.querySelector('.lego-gold-ribbon')) return;
        const ribbon = document.createElement('div');
        ribbon.className = 'lego-gold-ribbon';
        ribbon.textContent = '🏆 ★ リベンジ完全制覇ゴールド認定！誤答した問題をすべて自力で解き直しました！';
        slot.insertAdjacentElement('afterbegin', ribbon);
        state.goldApplied = true;
        const s = getSound();
        if (s && s.playStamp) s.playStamp();
    }

    function watchQuizList() {
        const list = document.getElementById('quiz-list');
        if (!list) return;

        // クリック委譲で .wrong / .correct 付与を検知
        list.addEventListener('click', (e) => {
            const btn = e.target.closest('button');
            if (!btn) return;
            setTimeout(() => {
                const cards = getQuizCards();
                cards.forEach((card, idx) => {
                    if (card.querySelector('button.wrong')) {
                        if (!card.dataset.legoWrongLogged) {
                            card.dataset.legoWrongLogged = '1';
                            recordWrong(card, idx);
                        }
                    } else if (btn.closest('.quiz-card, .q-card, .exam-card') === card && btn.classList.contains('correct')) {
                        recordCorrect(card, idx);
                    }
                });
            }, 60);
        });

        // DOM変化監視（プログラムから .wrong を付与した場合にも対応）
        const mo = new MutationObserver(() => {
            const cards = getQuizCards();
            cards.forEach((card, idx) => {
                const wBtns = card.querySelectorAll('button.wrong');
                if (wBtns.length > 0 && !card.dataset.legoWrongLogged) {
                    card.dataset.legoWrongLogged = '1';
                    recordWrong(card, idx);
                }
            });
        });
        mo.observe(list, { subtree: true, attributes: true, attributeFilter: ['class'] });
    }

    /* -------- B. 🔰 ゼロからガイドバー -------- */
    function getActiveGuideEntry() {
        const cfg = window.LEGO_ENHANCE_CFG || {};
        const guides = cfg.guides || {};
        const activePane = document.querySelector('#screen-play .stage-pane.active, #screen-play .tab-pane.active');
        const id = activePane ? activePane.id : '';
        if (id && guides[id]) return guides[id];
        if (guides.default) return guides.default;
        return { text: '上のタブでステージを進めて、最後は「共通テスト演習(6問)」を解いてあいことばをGETしよう！', target: '' };
    }

    function updateGuideBar() {
        if (state._updatingGuide) return;
        state._updatingGuide = true;
        try {
            const bar = document.getElementById('lego-guide-bar');
            if (!bar) return;
            const entry = getActiveGuideEntry();
            const textEl = bar.querySelector('.lego-guide-text');
            const nextText = typeof entry === 'string' ? entry : entry.text;
            if (textEl && textEl.textContent !== nextText) textEl.textContent = nextText;

            const nextTgt = (state.guideOpen && entry && entry.target) ? document.querySelector(entry.target) : null;
            if (state.guideRingEl !== nextTgt) {
                if (state.guideRingEl) {
                    state.guideRingEl.classList.remove('lego-guide-ring');
                }
                if (nextTgt) {
                    nextTgt.classList.add('lego-guide-ring');
                }
                state.guideRingEl = nextTgt;
            }
        } finally {
            state._updatingGuide = false;
        }
    }

    function mountGuideBar() {
        const screenPlay = document.getElementById('screen-play');
        if (!screenPlay || document.getElementById('lego-guide-bar')) return;

        const bar = document.createElement('div');
        bar.id = 'lego-guide-bar';
        bar.className = 'lego-guide-bar';
        bar.innerHTML = `
            <div class="lego-guide-left">
                <span class="lego-guide-pill">🔰 ゼロからガイド</span>
                <span class="lego-guide-text"></span>
            </div>
            <button type="button" class="lego-guide-toggle" id="lego-guide-toggle">隠す</button>
        `;
        const tabs = screenPlay.querySelector('.st-tabs');
        if (tabs) tabs.insertAdjacentElement('afterend', bar);
        else screenPlay.insertAdjacentElement('afterbegin', bar);

        document.getElementById('lego-guide-toggle')?.addEventListener('click', () => {
            state.guideOpen = !state.guideOpen;
            bar.classList.toggle('is-collapsed', !state.guideOpen);
            const btn = document.getElementById('lego-guide-toggle');
            if (btn) btn.textContent = state.guideOpen ? 'ガイド表示' : '隠す';
            updateGuideBar();
        });

        let lastPaneId = '';
        const mo = new MutationObserver(() => {
            if (state._updatingGuide) return;
            const ap = document.querySelector('#screen-play .stage-pane.active, #screen-play .tab-pane.active');
            const curId = ap ? ap.id : '';
            if (curId !== lastPaneId) {
                lastPaneId = curId;
                updateGuideBar();
            }
        });
        mo.observe(screenPlay, { subtree: true, attributes: true, attributeFilter: ['class'] });
        const initPane = document.querySelector('#screen-play .stage-pane.active, #screen-play .tab-pane.active');
        lastPaneId = initPane ? initPane.id : '';
        updateGuideBar();
    }

    /* -------- C. ✨ クリア紙吹雪＆スタンプ -------- */
    function launchConfetti() {
        if (document.getElementById('lego-confetti-cv')) return;
        const cv = document.createElement('canvas');
        cv.id = 'lego-confetti-cv';
        cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9900;';
        cv.width = window.innerWidth;
        cv.height = window.innerHeight;
        document.body.appendChild(cv);
        const ctx = cv.getContext('2d');
        const colors = ['#FACC15', '#38BDF8', '#F472B6', '#4ADE80', '#FB923C', '#C084FC'];
        const pieces = Array.from({ length: 85 }, () => ({
            x: Math.random() * cv.width,
            y: -20 - Math.random() * 140,
            w: 6 + Math.random() * 7,
            h: 4 + Math.random() * 6,
            vx: -2.2 + Math.random() * 4.4,
            vy: 2.8 + Math.random() * 4.2,
            rot: Math.random() * Math.PI * 2,
            vr: -0.14 + Math.random() * 0.28,
            c: colors[Math.floor(Math.random() * colors.length)]
        }));

        const start = performance.now();
        function frame(now) {
            const elapsed = now - start;
            ctx.clearRect(0, 0, cv.width, cv.height);
            const alpha = elapsed > 2300 ? Math.max(0, 1 - (elapsed - 2300) / 700) : 1;
            ctx.globalAlpha = alpha;
            pieces.forEach(p => {
                p.x += p.vx;
                p.y += p.vy;
                p.rot += p.vr;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.fillStyle = p.c;
                ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                ctx.restore();
            });
            if (elapsed < 3000) requestAnimationFrame(frame);
            else cv.remove();
        }
        requestAnimationFrame(frame);
    }

    function watchClearScreen() {
        const sc = document.getElementById('screen-clear');
        if (!sc) return;
        const onActive = () => {
            if (!sc.classList.contains('active')) {
                state.confettiFired = false;
                return;
            }
            if (!state.confettiFired) {
                state.confettiFired = true;
                const s = getSound();
                if (s && s.playConfetti) s.playConfetti();
                launchConfetti();
                // クリア画面のバナーにスタンプ付与
                const bWrap = sc.querySelector('.hero-banner-wrap');
                if (bWrap && !bWrap.querySelector('.lego-clear-stamp')) {
                    const st = document.createElement('div');
                    st.className = 'lego-clear-stamp';
                    st.innerHTML = '<span>CLEAR</span><span>合格印</span>';
                    bWrap.appendChild(st);
                }
            }
            applyGoldBadgeIfClear();
        };
        const mo = new MutationObserver(onActive);
        mo.observe(sc, { attributes: true, attributeFilter: ['class'] });
        onActive();
    }

    function init() {
        ensureStyles();
        mountGuideBar();
        watchQuizList();
        watchClearScreen();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.LegoReview = {
        getState: () => state,
        launchConfetti,
        updateGuideBar,
        openRevenge: () => {
            const items = Array.from(state.wrongMap.values()).filter(x => !x.resolved);
            if (!items.length) return false;
            state.revengeQueue = items.slice();
            state.revengePos = 0;
            state.revengeActive = true;
            renderRevengePanel();
            return true;
        }
    };
})();
