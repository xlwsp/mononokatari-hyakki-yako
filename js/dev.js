// 開発者モード（作った人のパソコンだけ）
// mononokatari.com で「合言葉リンク（?kagi=...）」を開いたブラウザだけ、localStorage に mk_dev / mk_devkey がある。
// そのときだけ、画面の左上に「開発」ボタンが出る。データはサーバーにあるので、サーバーが合言葉を確かめてから書きかえる。
(function () {
  let dev = false;
  try { dev = localStorage.getItem('mk_dev') === '1' && !!localStorage.getItem('mk_devkey'); } catch (e) { /* noop */ }
  if (!dev || !window.Net || !Net.dev) return;

  const css = `
#dev-btn{position:fixed;left:6px;top:6px;z-index:99999;font:700 12px sans-serif;padding:4px 8px;border-radius:6px;border:1px solid #d9a93e;background:rgba(20,12,8,.75);color:#f3d58a;cursor:pointer;opacity:.6}
#dev-btn:hover{opacity:1}
#dev-panel{position:fixed;left:6px;top:36px;bottom:6px;z-index:99999;width:min(390px,calc(100vw - 12px));overflow:auto;background:rgba(20,12,8,.95);color:#f6ecd6;border:1px solid #d9a93e;border-radius:10px;padding:10px 12px;font:13px/1.5 sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5);text-align:left;box-sizing:border-box}
#dev-panel h3{margin:10px 0 4px;font-size:13px;color:#f3d58a;border-bottom:1px solid rgba(217,169,62,.4)}
#dev-panel h3:first-child{margin-top:0}
#dev-panel label{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:3px 0}
#dev-panel input,#dev-panel select{width:150px;background:#2a1d14;color:#fff;border:1px solid #6b5230;border-radius:4px;padding:2px 6px;font:inherit}
#dev-panel textarea{width:100%;box-sizing:border-box;height:200px;background:#2a1d14;color:#fff;border:1px solid #6b5230;border-radius:4px;font:11px/1.4 monospace}
#dev-panel button{font:inherit;margin:2px 2px 2px 0;padding:3px 8px;border-radius:5px;border:1px solid #d9a93e;background:#5a1d14;color:#fff;cursor:pointer}
#dev-panel button.sub{background:#2a1d14}
#dev-panel .row{display:flex;flex-wrap:wrap;gap:2px}
#dev-panel .note{color:#c9b48a;font-size:11px;margin:2px 0}
#dev-panel .msg{color:#9fe07a;min-height:1.2em}`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);
  const btn = document.createElement('button');
  btn.id = 'dev-btn';
  btn.textContent = '開発';
  document.body.appendChild(btn);
  let panel = null;
  btn.addEventListener('click', () => {
    if (panel) { panel.remove(); panel = null; return; }
    panel = document.createElement('div');
    panel.id = 'dev-panel';
    panel.innerHTML = '<p class="msg">サーバーから読みこみ中…</p>';
    document.body.appendChild(panel);
    // ゲームの画面にクリックやキーが伝わらないように
    ['pointerdown', 'mousedown', 'touchstart', 'keydown', 'wheel'].forEach((ev) => panel.addEventListener(ev, (e) => e.stopPropagation()));
    run('get');
  });

  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const S = window.GD || {};
  const spName = (k) => (S.SPECIES && S.SPECIES[k] && S.SPECIES[k].name) || k;
  const spKeys = () => [...(S.SPECIES_KEYS || Object.keys(S.SPECIES || {})), 'kami'].filter((k, i, a) => a.indexOf(k) === i);

  function run(op, extra, note) {
    if (!panel) return;
    Net.dev(op, extra).then((d) => {
      if (!panel) return;
      if (!d || d.ng) { panel.innerHTML = '<p class="msg" style="color:#ff9a8a">サーバーが開発者モードをみとめませんでした（合言葉リンクをもう一度開いてください）。</p>'; return; }
      render(d, d.r === 'ng' ? '書きかえできませんでした（形がおかしいかも）' : note || '');
    }).catch(() => { if (panel) panel.innerHTML = '<p class="msg" style="color:#ff9a8a">サーバーにつながりません（今はサーバーが止まっているかも）。</p>'; });
  }

  function render(d, note) {
    const p = d.p || {};
    const hs = d.hs || {};
    const wk = d.wk || {};
    const sps = spKeys();
    panel.innerHTML = `
  <h3>ハイスコアランキング</h3>
  <label>ランキングの名前 <input type="text" id="d-hn" maxlength="12" value="${esc(hs.n || wk.n || '')}"></label>
  <label>使った妖怪 <select id="d-hsp">${sps.map((k) => `<option value="${k}"${k === (hs.sp || wk.sp) ? ' selected' : ''}>${esc(spName(k))}</option>`).join('')}</select></label>
  <label>ずっとのスコア（今：${hs.sc == null ? 'なし' : hs.sc}） <input type="number" id="d-hs" value="${hs.sc || 0}"></label>
  <div class="row"><button id="d-hs-set">ずっとのランキングに出す</button><button class="sub" id="d-hs-del">消す</button></div>
  <label>今週のスコア（今：${wk.sc == null ? 'なし' : wk.sc}） <input type="number" id="d-wk" value="${wk.sc || 0}"></label>
  <div class="row"><button id="d-wk-set">今週のランキングに出す</button><button class="sub" id="d-wk-del">消す</button></div>
  <p class="note">ここで出したスコアは、ほかの人のランキング画面にも出ます。</p>
  <h3>ポイント</h3>
  <label>ガチャポイント <input type="number" id="d-pts" value="${p.pts || 0}"></label>
  <div class="row"><button id="d-pts-set">保存</button><button class="sub" data-pts="999999">99万9999にする</button></div>
  <h3>いっぺんに</h3>
  <div class="row">
    <button class="sub" data-op="chars">妖怪を全員★5に（神キャラも）</button>
    <button class="sub" data-op="awake">全員を覚醒MAXに</button>
    <button class="sub" data-op="items">装備を全部（＋MAX）</button>
    <button class="sub" data-op="cos">着せ替え・ピンズを全部</button>
    <button class="sub" data-op="ach">称号（実績）を全部</button>
    <button class="sub" data-op="cons">道具を全部99個</button>
  </div>
  <h3>中身をぜんぶ（サーバーの自分のデータ）</h3>
  <textarea id="d-raw" spellcheck="false">${esc(JSON.stringify(p, null, 1))}</textarea>
  <div class="row"><button id="d-raw-save">この内容で保存</button><button class="sub" id="d-reset">データを消す（最初から）</button></div>
  <div class="row"><button class="sub" id="d-reload">ゲームを読みこみ直して反映</button></div>
  <p class="note">書きかえたあとは「読みこみ直して反映」を押すと、ゲームの画面にも出ます。</p>
  <p class="msg" id="d-msg">${esc(note)}</p>`;
    const $ = (q) => panel.querySelector(q);
    const hsSet = (op, id, del) => run(op, { sc: del ? -1 : Math.max(0, Math.round(+$(id).value || 0)), n: $('#d-hn').value, sp: $('#d-hsp').value }, del ? '消しました' : 'ランキングに出しました');
    $('#d-hs-set').onclick = () => hsSet('hs', '#d-hs');
    $('#d-hs-del').onclick = () => hsSet('hs', '#d-hs', true);
    $('#d-wk-set').onclick = () => hsSet('hsw', '#d-wk');
    $('#d-wk-del').onclick = () => hsSet('hsw', '#d-wk', true);
    $('#d-pts-set').onclick = () => run('pts', { v: Math.round(+$('#d-pts').value || 0) }, '保存しました');
    panel.querySelectorAll('[data-pts]').forEach((b) => (b.onclick = () => run('pts', { v: +b.dataset.pts }, '保存しました')));
    panel.querySelectorAll('[data-op]').forEach((b) => (b.onclick = () => run(b.dataset.op, null, b.textContent + '：しました')));
    $('#d-raw-save').onclick = () => {
      let o;
      try { o = JSON.parse($('#d-raw').value); } catch (e) { $('#d-msg').textContent = '書き方がまちがっています：' + e.message; return; }
      run('raw', { p: o }, '保存しました');
    };
    $('#d-reset').onclick = () => { if (confirm('百鬼夜行のポイント・妖怪・装備などを消して、最初からにしますか？')) run('reset', null, '消しました'); };
    $('#d-reload').onclick = () => location.reload();
  }
})();
