// UI 共通部品（ふわもこの森に合わせた、クリーム色＋こげ茶のやわらかいデザイン）
(function () {
  'use strict';
  const FONT = '"M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", "Hiragino Sans", "Yu Gothic", sans-serif';
  // 見出し・数字・ボタン用のゲームっぽい太いフォント
  const DISPLAY = '"Dela Gothic One", "M PLUS Rounded 1c", "Hiragino Sans", sans-serif';
  // タイトル画面のロゴに合わせた筆文字（見出し・演出用）
  const BRUSH = '"Yuji Syuku", "Hiragino Mincho ProN", "Yu Mincho", serif';
  const C = {
    cream: 0xfff8ea, creamDark: 0xe9dcc3, brown: 0x4a3a2e, brownCss: '#4a3a2e', soft: '#7a6656',
    green: 0x7cc46a, greenDark: 0x4f8a42, orange: 0xf5a25d, orangeDark: 0xc4733a,
    blue: 0x6fb6e8, blueDark: 0x3f7fae, red: 0xe8615a, gray: 0xb9ad9c, grayDark: 0x8a7e6e,
  };

  // 文字の描き直しを減らす：Phaser は「同じ色」「同じ折り返し幅」を設定しただけでも文字を描き直す。
  // 絵文字入りの文字は描くのがとても重い（スマホだと1回で数十ミリ秒）ので、変わっていないときは何もしない
  (function () {
    const TS = Phaser.GameObjects.TextStyle.prototype;
    const setColor = TS.setColor, setWrap = TS.setWordWrapWidth, setAlign = TS.setAlign;
    TS.setColor = function (c) { return this.color === c ? this.parent : setColor.call(this, c); };
    TS.setWordWrapWidth = function (w, adv) {
      return this.wordWrapWidth === w && this.wordWrapUseAdvanced === !!adv ? this.parent : setWrap.call(this, w, adv);
    };
    TS.setAlign = function (a) { return this.align === (a === undefined ? 'left' : a) ? this.parent : setAlign.call(this, a); };
  })();

  // 絵文字を、遊び始める前（メニュー画面のひまなとき）に一度描いておく。
  // はじめて描く絵文字はとても重く、プレイ開始の瞬間に画面が止まって見える原因になっていたため
  let warmedGlyphs = false;
  function warmGlyphs() {
    if (warmedGlyphs) return;
    warmedGlyphs = true;
    let emo = '⚔️⚡✨🏹💥⏱️🌀❤️💚🧲💢👑💨🎯😊🚪🔊🔉🔇🤖👹🛡🔒🎁⭐🔥💀🏆🎉💤🌙';
    try {
      const G = window.GD || {};
      (G.CONSUMABLES || []).forEach(c => { emo += c.icon; });
      (G.EMOTES || []).forEach(t => { emo += t.split(' ')[0]; });
      (G.PINS || []).forEach(p => { emo += p.e; });
    } catch (e) { /* noop */ }
    const jobs = [];
    for (const f of [FONT, DISPLAY, BRUSH, 'Courier']) for (const s of [12, 13, 14, 15, 16, 20, 22, 26]) jobs.push([f, s]);
    let i = 0, cx = null;
    // 少しずつ描いて、メニュー画面がカクつかないようにする
    const step = () => {
      try {
        if (!cx) { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; cx = cv.getContext('2d'); }
        const t0 = performance.now();
        while (i < jobs.length && performance.now() - t0 < 8) {
          const [f, s] = jobs[i++];
          cx.font = `800 ${s}px ${f}`;
          cx.clearRect(0, 0, 64, 64);
          cx.lineWidth = 3; cx.strokeText(emo, 0, s); cx.fillText(emo, 0, s);
        }
        if (i < jobs.length) setTimeout(step, 40);
      } catch (e) { /* noop */ }
    };
    setTimeout(step, 400);
  }

  function T(size, color, extra) {
    return Object.assign({
      fontFamily: FONT, fontSize: Math.round(size) + 'px', color: color || C.brownCss, fontStyle: '800',
    }, extra || {});
  }
  // 白フチ付きの見出し文字
  function TO(size, color, stroke, thick) {
    return {
      fontFamily: DISPLAY, fontSize: Math.round(size) + 'px', color: color || '#fff', fontStyle: 'normal',
      stroke: stroke || C.brownCss, strokeThickness: thick == null ? Math.max(3, size / 7) : thick,
    };
  }

  // 読みやすさ重視の太い丸ゴシック（カードの名前・数値・説明用）
  function TR(size, color, stroke, thick, extra) {
    return Object.assign({
      fontFamily: FONT, fontSize: Math.round(size) + 'px', color: color || C.brownCss, fontStyle: '900',
      stroke: stroke || '#000', strokeThickness: thick == null ? 0 : thick,
    }, extra || {});
  }

  // 筆文字の見出し：古い紙のような金色＋こげ茶のフチ＋ほのかな光
  function TB(size, color, stroke, thick) {
    return {
      fontFamily: BRUSH, fontSize: Math.round(size) + 'px', color: color || '#fbeccb', fontStyle: 'normal',
      stroke: stroke || '#2a160a', strokeThickness: thick == null ? Math.max(3, size / 8) : thick,
      shadow: { offsetX: 0, offsetY: 0, color: 'rgba(255,190,90,0.75)', blur: Math.max(6, size / 4), stroke: true, fill: false },
    };
  }

  function panel(scene, x, y, w, h, opt = {}) {
    const g = scene.add.graphics();
    const r = opt.r == null ? 18 : opt.r;
    g.fillStyle(0x2a1f18, opt.shadow == null ? 0.18 : opt.shadow);
    g.fillRoundedRect(x + 3, y + 6, w, h, r);
    g.fillStyle(opt.color == null ? C.cream : opt.color, opt.alpha == null ? 0.94 : opt.alpha);
    g.fillRoundedRect(x, y, w, h, r);
    if (opt.border !== false) {
      g.lineStyle(opt.borderW || 3, opt.border || C.brown, opt.borderAlpha == null ? 0.85 : opt.borderAlpha);
      g.strokeRoundedRect(x, y, w, h, r);
    }
    return g;
  }

  // ボタン：見た目どおりの範囲で反応する透明ゾーンを重ねる。キーボードのフォーカス表示つき
  function button(scene, x, y, w, h, label, onClick, opt = {}) {
    // どのボタンも夜の枠にそろえる（color は うっすらした色味として残す）
    if (!opt.night && !opt.classic) opt = Object.assign({}, opt, { night: true, accent: opt.accent != null ? opt.accent : opt.color });
    const c = scene.add.container(x, y);
    const g = scene.add.graphics();
    const col = opt.color || C.green, dark = opt.dark || C.greenDark;
    const txt = scene.add.text(0, 0, label, opt.night
      ? Object.assign(TB(opt.size || Math.min(26, h * 0.42), '#f2e5c6', '#1a0909', 3), { shadow: { offsetX: 0, offsetY: 2, color: 'rgba(0,0,0,0.85)', blur: 2, stroke: true, fill: true } })
      : opt.brush
      ? Object.assign(TB(opt.size || Math.min(26, h * 0.42), '#fff', Tex.rgb(dark, -0.45), 4), { shadow: undefined })
      : TO(opt.size || Math.min(26, h * 0.42), '#fff', Tex.rgb(dark, -0.35), 4)).setOrigin(0.5);
    let hover = false, down = false, disabled = false, focused = false;
    const draw = () => {
      g.clear();
      if (opt.night) { // 夜の枠：半透明の黒＋白い線＋角の◆
        const dy = down ? 2 : 0, hl = (hover || focused) && !disabled;
        frameDraw(g, -w / 2, -h / 2 + dy, w, h, {
          glow: hl ? 0xf4dc95 : null, alpha: disabled ? 0.4 : hl ? 0.72 : 0.6,
          tint: opt.accent, lineA: disabled ? 0.4 : 1, line: focused ? 0xfff2b0 : 0xffffff, inner: false,
        });
        txt.y = dy + (opt.labelDy || 0); txt.setAlpha(disabled ? 0.5 : 1);
        return;
      }
      const dy = down ? 4 : 0;
      const k = disabled ? 0x9c9488 : col, kd = disabled ? 0x6e675e : dark;
      if (focused && !disabled) {
        g.fillStyle(0xffe07a, 0.55); g.fillRoundedRect(-w / 2 - 7, -h / 2 - 7 + dy, w + 14, h + 20, h * 0.45);
      }
      g.fillStyle(0x2a1f18, 0.2); g.fillRoundedRect(-w / 2 + 2, -h / 2 + 9, w, h, h * 0.4);
      g.fillStyle(kd, 1); g.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, h * 0.4);
      g.fillStyle((hover || focused) && !disabled ? Phaser.Display.Color.ValueToColor(k).lighten(10).color : k, 1);
      g.fillRoundedRect(-w / 2, -h / 2 + dy, w, h, h * 0.4);
      g.fillStyle(0xffffff, 0.25); g.fillRoundedRect(-w / 2 + 8, -h / 2 + dy + 5, w - 16, h * 0.32, h * 0.16);
      g.lineStyle(focused ? 4 : 3, focused ? 0xfff2b0 : C.brown, 1); g.strokeRoundedRect(-w / 2, -h / 2 + dy, w, h, h * 0.4);
      txt.y = dy;
    };
    draw();
    const zone = scene.add.zone(0, 3, w, h + 6).setInteractive({ useHandCursor: true });
    c.add([g, txt, zone]);
    const press = () => {
      if (disabled) return;
      Sfx.init(); Sfx.play('click');
      onClick && onClick();
    };
    zone.on('pointerover', () => { hover = true; draw(); c.onHover && c.onHover(); });
    zone.on('pointerout', () => { hover = false; down = false; draw(); });
    zone.on('pointerdown', () => { if (disabled) return; down = true; draw(); });
    zone.on('pointerup', () => {
      const was = down;
      down = false; draw();
      if (was) press();
    });
    c.press = () => {
      down = true; draw();
      scene.time.delayedCall(90, () => { down = false; draw(); press(); });
    };
    c.setFocus = v => { if (focused !== v) { focused = v; draw(); } };
    c.setLabel = s => txt.setText(s);
    c.setDisabled = v => { disabled = v; draw(); };
    return c;
  }

  // ---------- 夜の枠（タイトルのデザインに合わせた、半透明の黒＋白い線＋角の◆） ----------
  function gem(g, x, y, s, col, a) {
    g.fillStyle(col, a);
    g.fillPoints([{ x, y: y - s }, { x: x + s, y }, { x, y: y + s }, { x: x - s, y }], true);
  }
  function cornerGems(g, x, y, w, h, s, col) {
    for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
      gem(g, cx, cy, s + 2, 0x0a0614, 0.9);
      gem(g, cx, cy, s, col == null ? 0xfff6e6 : col, 1);
    }
  }
  // 漆塗りの板（ろくろ首・モノの塔とそろえた見た目）：こげ茶〜夜色の板＋金の二重線＋角の金の◆
  const KIN = 0xd9b45a, KIN_HI = 0xf4dc95;
  function frameDraw(g, x, y, w, h, opt = {}) {
    const small = h <= 80;
    // 角：ボタンは角を切った形、大きな板は ほんの少しだけ丸く
    const cut = small ? Math.min(10, h * 0.22, w * 0.1) : 0;
    const shape = (dx, col, a) => {
      const X = x + dx, Y = y + dx, W = w - dx * 2, H = h - dx * 2, c = Math.max(0, cut - dx * 0.4);
      g.fillStyle(col, a);
      if (c) g.fillPoints([{ x: X + c, y: Y }, { x: X + W - c, y: Y }, { x: X + W, y: Y + c }, { x: X + W, y: Y + H - c }, { x: X + W - c, y: Y + H }, { x: X + c, y: Y + H }, { x: X, y: Y + H - c }, { x: X, y: Y + c }], true);
      else g.fillRoundedRect(X, Y, W, H, 3);
    };
    const line = (dx, col, a, lw) => {
      const X = x + dx, Y = y + dx, W = w - dx * 2, H = h - dx * 2, c = Math.max(0, cut - dx * 0.4);
      g.lineStyle(lw, col, a);
      if (c) g.strokePoints([{ x: X + c, y: Y }, { x: X + W - c, y: Y }, { x: X + W, y: Y + c }, { x: X + W, y: Y + H - c }, { x: X + W - c, y: Y + H }, { x: X + c, y: Y + H }, { x: X, y: Y + H - c }, { x: X, y: Y + c }], true, true);
      else g.strokeRoundedRect(X, Y, W, H, 3);
    };
    const A = opt.alpha == null ? 0.6 : opt.alpha;
    const a = Math.min(0.96, 0.35 + A * 0.7);   // 前より少し 濃く（漆の板らしく）
    if (opt.glow) { g.fillStyle(KIN_HI, 0.2); g.fillRoundedRect(x - 5, y - 5, w + 10, h + 10, cut + 4); }
    // 板：上は漆の赤茶、下は夜の紫
    shape(0, small ? 0x2a1110 : 0x1d0e1a, a);
    g.fillStyle(small ? 0x1a0909 : 0x10081c, a * 0.8); g.fillRect(x + cut * 0.3, y + h * 0.55, w - cut * 0.6, h * 0.45 - cut * 0.3);
    if (small) { g.fillStyle(0xffffff, 0.07 * (opt.lineA == null ? 1 : opt.lineA)); g.fillRect(x + cut, y + 3, w - cut * 2, h * 0.42); }
    if (opt.tint != null) shape(0, opt.tint, 0.16);
    // 金の線（外は太め、内は うすく）
    const la = opt.lineA == null ? 0.95 : opt.lineA;
    const lc = opt.line != null && opt.line !== 0xffffff ? opt.line : KIN;
    line(0, lc, la, opt.lw || (small ? 2 : 2.5));
    if (w > 40 && h > 26) line(small ? 4 : 5, KIN, 0.4 * la, 1);
    const s = opt.gem == null ? Phaser.Math.Clamp(Math.min(w, h) * 0.06, 3, 7) : opt.gem;
    if (s) {
      if (small && w >= 90) { // ボタン：左右のまん中に金の点
        for (const cx of [x + Math.max(9, cut + 2), x + w - Math.max(9, cut + 2)]) { g.fillStyle(KIN_HI, 0.9 * la); g.fillCircle(cx, y + h / 2, 2); }
      } else if (!small) cornerGems(g, x + 1, y + 1, w - 2, h - 2, s, opt.gemCol == null ? KIN_HI : opt.gemCol);
    }
    return g;
  }
  function nightFrame(scene, x, y, w, h, opt = {}) { return frameDraw(scene.add.graphics(), x, y, w, h, opt); }

  // 矢印キーで選択、Enter / Space で決定
  function keyNav(scene, items, opt = {}) {
    let idx = opt.start || 0;
    const list = items.filter(Boolean);
    const born = performance.now();
    const set = i => {
      idx = (i + list.length) % list.length;
      list.forEach((b, k) => b.setFocus(k === idx));
    };
    list.forEach((b, k) => { b.onHover = () => set(k); });
    set(idx);
    const onKey = e => {
      const ae = document.activeElement;
      if (ae && ae.tagName === 'INPUT') return;
      if (!list.every(b => b.active)) return;
      if (performance.now() - born < (opt.delay || 0)) return; // 直後の押し間違いを防ぐ
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { set(idx + 1); Sfx.init(); Sfx.play('click'); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { set(idx - 1); Sfx.init(); Sfx.play('click'); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault && e.preventDefault(); list[idx].press(); }
    };
    scene.input.keyboard.on('keydown', onKey);
    const off = () => scene.input.keyboard.off('keydown', onKey);
    scene.events.once('shutdown', off);
    return { set, off, get index() { return idx; } };
  }

  // 背景：森の地面＋素材の木や花を並べた飾り
  function forestBackdrop(scene, opts = {}) {
    const w = scene.scale.width, h = scene.scale.height;
    const objs = [];
    objs.push(scene.add.tileSprite(0, 0, w, h, 'ground').setOrigin(0));
    const rnd = new Phaser.Math.RandomDataGenerator(['nakama']);
    for (let i = 0; i < 14; i++) {
      objs.push(scene.add.image(rnd.between(0, w), rnd.between(0, h), 'patch')
        .setDisplaySize(rnd.between(200, 500), rnd.between(120, 260)).setTint(rnd.pick([0xb6dc7c, 0xa8d47c, 0xc9c76a])).setAlpha(0.3));
    }
    const items = [];
    const add = (k, x, y, s, f) => items.push({ k, x, y, s, f });
    // 上と下の木の列
    for (let x = -60; x < w + 120; x += 120) {
      add(rnd.pick(['tree1', 'tree2', 'tree3']), x + rnd.between(-20, 20), rnd.between(70, 120), rnd.realInRange(0.6, 0.8), rnd.frac() < 0.5);
      add(rnd.pick(['tree1', 'tree2', 'tree3']), x + 60 + rnd.between(-20, 20), h + rnd.between(40, 90), rnd.realInRange(0.7, 0.9), rnd.frac() < 0.5);
    }
    for (let i = 0; i < Math.floor(w * h / 26000); i++) {
      add(rnd.pick(['flower1', 'flower2', 'flower1', 'bush']), rnd.between(0, w), rnd.between(140, h - 60), rnd.realInRange(0.24, 0.36), rnd.frac() < 0.5);
    }
    for (let i = 0; i < 3; i++) add('rock', rnd.between(0, w), rnd.between(h * 0.3, h - 80), rnd.realInRange(0.4, 0.55), rnd.frac() < 0.5);
    items.sort((a, b) => a.y - b.y);
    for (const it of items) {
      if (it.k === 'bush') it.s *= 1.3;
      const dw = scene.textures.get(it.k).getSourceImage().width * it.s;
      objs.push(scene.add.image(it.x, it.y - 3, 'shadow').setDisplaySize(dw * 0.9, dw * 0.3).setAlpha(0.8));
      objs.push(scene.add.image(it.x, it.y, it.k).setOrigin(0.5, 1).setScale(it.s).setFlipX(it.f));
    }
    // 少し暗くして文字を読みやすく
    objs.push(scene.add.rectangle(0, 0, w, h, 0x0a0c22, opts.dim == null ? 0.3 : opts.dim).setOrigin(0));
    return objs;
  }

  // スマホなら全画面＆縦向き固定を試みる（できない端末では何もしない）
  const isMobile = () => window.matchMedia && window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
  // ---------- スマホは横画面に固定 ----------
  // 縦に持っているときは #vp を90度まわして横画面として表示する。
  // 大きさ（倍率）はどの画面でも同じ：スマホは高さ480相当に固定（タイトル・ロビー・プレイ中で大きさが変わらない）
  const VP = { rot: false, f: 1, iw: 0, phone: false };
  const PHONE_H = 420;
  const phoneDev = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches) && Math.min(innerWidth, innerHeight) < 520;
  function applyViewport() {
    const el = document.getElementById('vp');
    if (!el) return;
    const iw = window.innerWidth, ih = window.innerHeight, phone = phoneDev();
    VP.rot = phone && ih > iw; VP.iw = iw;
    const sw = VP.rot ? ih : iw, sh = VP.rot ? iw : ih;
    VP.phone = phone;
    VP.f = phone ? Math.max(1, PHONE_H / sh) : 1;
    const s = el.style;
    s.width = Math.round(sw * VP.f) + 'px'; s.height = Math.round(sh * VP.f) + 'px';
    const sc = VP.f !== 1 ? ` scale(${1 / VP.f})` : '';
    s.transform = VP.rot ? `translate(${iw}px,0) rotate(90deg)${sc}` : (sc ? sc.trim() : 'none');
    // 大きさが本当に変わったときだけ、次のフレームで Phaser に伝える（場面の切りかえ中に呼ぶと固まるため）
    const key = s.width + 'x' + s.height + (VP.rot ? 'r' : '');
    if (key !== VP.key) {
      VP.key = key;
      clearTimeout(VP.tm);
      VP.tm = setTimeout(() => { try { const g = window.game; if (g && g.scale && g.scale.refresh) g.scale.refresh(); } catch (e) { /* noop */ } }, 0);
    }
  }
  // Phaser に、まわした画面の大きさとタッチの位置を正しく伝える
  function attachViewport(game) {
    const sm = game.scale;
    sm.getParentBounds = function () {
      if (!this.parent) return false;
      const W = this.parent.offsetWidth, H = this.parent.offsetHeight; // まわす前の大きさ
      if (this.parentSize.width !== W || this.parentSize.height !== H) { this.parentSize.setSize(W, H); return true; }
      return false;
    };
    const im = game.input, orig = im.transformPointer;
    im.transformPointer = function (pointer, pageX, pageY, wasMove) {
      if (!VP.rot && VP.f === 1) return orig.call(this, pointer, pageX, pageY, wasMove);
      const sx = pageX - (window.scrollX || 0), sy = pageY - (window.scrollY || 0);
      const x = VP.rot ? sy * VP.f : sx * VP.f, y = VP.rot ? (VP.iw - sx) * VP.f : sy * VP.f;
      const p0 = pointer.position, p1 = pointer.prevPosition;
      p1.x = p0.x; p1.y = p0.y;
      const a = pointer.smoothFactor;
      if (!wasMove || a === 0) { p0.x = x; p0.y = y; } else { p0.x = x * a + p1.x * (1 - a); p0.y = y * a + p1.y * (1 - a); }
    };
    // つないだ直後は、大きさが同じでも必ず Phaser に伝える（最初の大きさが回転前のままにならないように）
    const force = () => { VP.key = null; applyViewport(); };
    force();
    setTimeout(force, 300);
    setTimeout(force, 1000);
  }
  window.addEventListener('resize', () => applyViewport());
  // 向きを変えた直後は画面の大きさがまだ変わっていないことがあるので、少し待ってからも合わせ直す
  window.addEventListener('orientationchange', () => { setTimeout(applyViewport, 120); setTimeout(applyViewport, 500); });
  // iPhone のアドレスバーの出し入れなど、resize が来ないことがある変化にも合わせる
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => applyViewport());
  applyViewport();
  // 画面の上に出したパネルを押したとき、後ろのボタンが反応しないように：しばらくゲームの入力を止める
  function pauseInput(scene, ms) {
    if (!scene || !scene.input) return;
    scene.input.enabled = false;
    scene.time.delayedCall(ms || 250, () => { if (scene.sys && scene.sys.isActive()) scene.input.enabled = true; });
  }
  // HTMLのパネル（名前入力・ご意見）を開いている間は、後ろのゲーム画面に操作を伝えない
  function guardDom(wrap) {
    const g = window.game;
    if (g && g.input) g.input.enabled = false;
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'].forEach(t => wrap.addEventListener(t, e => e.stopPropagation()));
    const obs = new MutationObserver(() => {
      if (wrap.isConnected) return;
      obs.disconnect();
      setTimeout(() => { if (g && g.input && !document.querySelector('#nameEditor, #fbPanel')) g.input.enabled = true; }, 250);
    });
    obs.observe(wrap.parentNode || document.body, { childList: true });
  }
  // 画面に重ねるHTML（名前入力・ご意見・チャット）を置く場所。まわした画面と一緒にまわる
  const domRoot = () => document.getElementById('vp') || document.body;

  // 画面の向きを固定（できる端末だけ。全画面のときのみ効く）
  function lockOrient(o) {
    try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock(o).catch(() => {}); } catch (e) { /* noop */ }
  }
  // ---------- 全画面 ----------
  // スマホ・タブレットは、左上の ✕ を押したときだけ全画面をやめる。
  // 画面のはしから指を動かすと、端末の「戻る」操作で全画面が解除されてしまうことがあるので、
  // そのときは次に画面にさわった瞬間に自動で全画面に戻す（パソコンは Esc でだけ解除される）
  const isTouch = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const FS = { want: false, orient: 'landscape', hist: false };
  const canFs = () => !!document.documentElement.requestFullscreen;
  function enterFs() {
    try {
      const p = document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      if (p && p.then) p.then(() => lockOrient(FS.orient)).catch(() => {});
    } catch (e) { /* noop */ }
  }
  // 「戻る」の操作でページから出てしまわないように（✕ を押したあとは、ふつうに戻れる）
  function keepHistory() {
    if (FS.hist) return;
    FS.hist = true;
    try {
      history.pushState({ game: 1 }, '');
      window.addEventListener('popstate', () => { if (FS.want) { try { history.pushState({ game: 1 }, ''); } catch (e) { /* noop */ } } });
    } catch (e) { /* noop */ }
  }
  function mobileEnter(orient) {
    if (!isTouch()) return;
    FS.orient = orient || 'landscape';
    FS.want = true;
    keepHistory();
    if (!document.fullscreenElement && canFs()) enterFs(); else lockOrient(FS.orient);
  }
  const reFs = () => { if (FS.want && !document.fullscreenElement && canFs() && isTouch()) enterFs(); };
  window.addEventListener('touchend', reFs, true);
  window.addEventListener('click', reFs, true);
  // 左上の ✕（全画面のときだけ出る）
  function fsButton() {
    let b = document.getElementById('fsExit');
    if (!b) {
      b = document.createElement('div');
      b.id = 'fsExit';
      b.textContent = '✕';
      b.style.cssText = 'position:absolute;left:6px;top:6px;width:34px;height:34px;border-radius:50%;display:none;align-items:center;justify-content:center;'
        + 'background:radial-gradient(circle at 38% 30%,#5a2620,#2a1110 55%,#120606);border:2px solid #d9b45a;color:#f4dc95;font:900 18px sans-serif;z-index:60;cursor:pointer;user-select:none;-webkit-user-select:none;';
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        FS.want = false;
        try { if (document.fullscreenElement) document.exitFullscreen(); } catch (er) { /* noop */ }
      });
      ['touchstart', 'touchend', 'mousedown', 'click'].forEach(t => b.addEventListener(t, e => e.stopPropagation()));
      domRoot().appendChild(b);
    }
    b.style.display = document.fullscreenElement && isTouch() ? 'flex' : 'none';
  }
  document.addEventListener('fullscreenchange', () => { fsButton(); setTimeout(applyViewport, 100); });
  const isFull = () => !!document.fullscreenElement && isTouch();
  // プレイ中かどうか（スマホはプレイ中だけ横画面）
  function setPlaying(on) {
    document.body.classList.toggle('playing', !!on);
  }

  window.UI = { FONT, DISPLAY, BRUSH, warmGlyphs, C, T, TO, TB, TR, panel, button, nightFrame, frameDraw, cornerGems, keyNav, forestBackdrop, isMobile, isTouch, isFull, mobileEnter, lockOrient, setPlaying, applyViewport, attachViewport, domRoot, VP, pauseInput, guardDom };
})();
