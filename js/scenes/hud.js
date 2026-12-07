// HUD（HP・レベル・スコア・ランキング・レーダー・スキル・強化カード・演出・仮想スティック）
(function () {
  'use strict';
  const { T, TO, TB, TR, C, button } = UI;
  // 強化カードの種類ごとの色とアイコン
  const UP_COLOR = { dmg: 0xe8505a, rate: 0xe8505a, extra: 0xe8505a, pierce: 0xe8505a, skillPow: 0xf08a20, skillCd: 0xf08a20, area: 0xf08a20,
    hp: 0x3cb85a, regen: 0x3cb85a, magnet: 0x3a8ae8, bump: 0xe8505a, trait: 0x9a5ae8 };
  const UP_TAG = { dmg: 'ATTACK', rate: 'ATTACK', extra: 'ATTACK', pierce: 'ATTACK', skillPow: 'SKILL', skillCd: 'SKILL', area: 'SKILL',
    hp: 'GUARD', regen: 'GUARD', magnet: 'SUPPORT', bump: 'ATTACK', trait: 'POWER' };
  // カード自動選択のモード（色で優先を決める）
  const AUTO_MODES = [
    { t: '', s: '🤖 おまかせ', l: 'おまかせ' }, { t: 'ATTACK', s: '🔴 攻撃優先', l: '赤（攻撃）を優先' },
    { t: 'SKILL', s: '🟠 技優先', l: '橙（スキル）を優先' }, { t: 'GUARD', s: '🟢 守り優先', l: '緑（守り）を優先' },
    { t: 'SUPPORT', s: '🔵 補助優先', l: '青（補助）を優先' }, { t: 'POWER', s: '🟣 覚醒優先', l: '紫（覚醒）を優先' },
  ];
  // 自動選択の一覧で使う色（カードの色と同じ）
  const AUTO_COL = { '': 0x8a6aff, ATTACK: 0xe8505a, SKILL: 0xf08a20, GUARD: 0x3cb85a, SUPPORT: 0x3a8ae8, POWER: 0x9a5ae8 };
  // メニューのイラスト（図形で描く。x,y はまん中、z は大きさ）
  const Ico = {
    gear(g, x, y, r, col) {
      const pts = [], n = 8;
      for (let i = 0; i < n * 4; i++) {
        const a = (i + 0.5) / (n * 4) * Math.PI * 2, out = i % 4 === 1 || i % 4 === 2;
        pts.push({ x: x + Math.cos(a) * (out ? r : r * 0.72), y: y + Math.sin(a) * (out ? r : r * 0.72) });
      }
      g.fillStyle(col, 1); g.fillPoints(pts, true);
      g.fillStyle(0x0c0818, 1); g.fillCircle(x, y, r * 0.3);
    },
    door(g, x, y, z) {
      const w = z * 0.5, h = z * 0.8, l = x - w / 2 - z * 0.1, t = y - h / 2;
      g.fillStyle(0x3a2414, 1); g.fillRoundedRect(l - 3, t - 3, w + 6, h + 3, { tl: 7, tr: 7, bl: 0, br: 0 });
      g.fillStyle(0xb47a3e, 1); g.fillRoundedRect(l, t, w, h, { tl: 6, tr: 6, bl: 0, br: 0 });
      g.lineStyle(2, 0x6a4020, 1); g.strokeRect(l + 4, t + 6, w - 8, h * 0.34); g.strokeRect(l + 4, t + 10 + h * 0.36, w - 8, h * 0.34);
      g.fillStyle(0xffd060, 1); g.fillCircle(l + w - 6, y + 2, 2.6);
      // 外に出る矢印
      const ax = l + w + z * 0.08, ay = y;
      g.fillStyle(0xff8a7a, 1); g.fillRect(ax, ay - z * 0.06, z * 0.2, z * 0.12);
      g.fillTriangle(ax + z * 0.18, ay - z * 0.15, ax + z * 0.18, ay + z * 0.15, ax + z * 0.36, ay);
    },
    speaker(g, x, y, z, vol) {
      const l = x - z * 0.4;
      g.fillStyle(0xeae2ff, 1);
      g.fillRect(l, y - z * 0.13, z * 0.17, z * 0.26);
      g.fillPoints([{ x: l + z * 0.17, y: y - z * 0.13 }, { x: l + z * 0.42, y: y - z * 0.34 }, { x: l + z * 0.42, y: y + z * 0.34 }, { x: l + z * 0.17, y: y + z * 0.13 }], true);
      const waves = vol >= 1 ? 3 : vol > 0 ? 1 : 0;
      g.lineStyle(z * 0.07, 0x9fe8ff, 1);
      for (let k = 0; k < waves; k++) { g.beginPath(); g.arc(l + z * 0.45, y, z * (0.14 + 0.12 * k), -0.85, 0.85); g.strokePath(); }
      if (!waves) {
        g.lineStyle(z * 0.08, 0xff6a5a, 1);
        g.lineBetween(l + z * 0.55, y - z * 0.15, l + z * 0.85, y + z * 0.15); g.lineBetween(l + z * 0.55, y + z * 0.15, l + z * 0.85, y - z * 0.15);
      }
    },
    bubble(g, x, y, z) {
      g.fillStyle(0xffffff, 1);
      g.fillRoundedRect(x - z * 0.44, y - z * 0.32, z * 0.88, z * 0.52, z * 0.14);
      g.fillTriangle(x - z * 0.22, y + z * 0.16, x - z * 0.02, y + z * 0.16, x - z * 0.3, y + z * 0.38);
      g.fillStyle(0x4a7ae8, 1);
      [-0.2, 0, 0.2].forEach(d => g.fillCircle(x + z * d, y - z * 0.06, z * 0.06));
    },
    cards(g, x, y, z, on, col) {
      const cw = z * 0.4, ch = z * 0.56;
      g.fillStyle(0xffffff, 1); g.fillRoundedRect(x - z * 0.36 - 2, y - z * 0.32 - 2, cw + 4, ch + 4, 6);
      g.fillStyle(0x3a8ae8, 1); g.fillRoundedRect(x - z * 0.36, y - z * 0.32, cw, ch, 5);
      g.fillStyle(0xffffff, 1); g.fillRoundedRect(x - z * 0.12 - 2, y - z * 0.24 - 2, cw + 4, ch + 4, 6);
      g.fillStyle(col, 1); g.fillRoundedRect(x - z * 0.12, y - z * 0.24, cw, ch, 5);
      // 星
      const sx = x - z * 0.12 + cw / 2, sy = y - z * 0.24 + ch / 2, pts = [];
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? z * 0.06 : z * 0.14; pts.push({ x: sx + Math.cos(a) * r, y: sy + Math.sin(a) * r }); }
      g.fillStyle(0xffffff, 0.95); g.fillPoints(pts, true);
      // 自動の印（ON＝緑のチェック、OFF＝灰色）
      const bx = x + z * 0.32, by = y + z * 0.26;
      g.fillStyle(on ? 0x3cb85a : 0x6a6a78, 1); g.fillCircle(bx, by, z * 0.16);
      g.lineStyle(2, 0xffffff, 1); g.strokeCircle(bx, by, z * 0.16);
      g.lineStyle(z * 0.06, 0xffffff, 1);
      if (on) { g.lineBetween(bx - z * 0.08, by, bx - z * 0.02, by + z * 0.07); g.lineBetween(bx - z * 0.02, by + z * 0.07, bx + z * 0.09, by - z * 0.07); }
      else g.lineBetween(bx - z * 0.08, by, bx + z * 0.08, by);
    },
  };
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  // レベルアップカードの透け具合（えらんでいるカードは少し濃く）
  const CARD_A = 0.5, CARD_A_SEL = 0.5;
  const UP_SHORT = { dmg: '攻撃', rate: '連射', extra: '弾数', pierce: '貫通', skillPow: '技威力', skillCd: '技連発', area: '技範囲', hp: 'HP', regen: '回復', magnet: '吸引', bump: '体当り', trait: '覚醒' };
  const UP_ORDER = ['dmg', 'rate', 'extra', 'pierce', 'bump', 'skillPow', 'skillCd', 'area', 'hp', 'regen', 'magnet', 'trait'];
  // カードの「数値」と「説明」（数値は大きく色つきで見せる）
  // 毎日のお題の文（menu.js と同じ）
  const missionText = m => ({ k: `敵を${m.g}体たおす`, b: `ボスを${m.g}体たおす`, pk: `プレイヤーを${m.g}回たおす`, lv: `レベル${m.g}に到達`, t: `${Math.round(m.g / 60)}分あそぶ` }[m.k] || '');
  window.missionText = missionText;
  const UP_VAL = {
    dmg: ['+20%', '攻撃のダメージ'], rate: ['-13%', '攻撃の間隔（速く撃てる）'], extra: ['+1発', '通常攻撃の弾が増える'],
    pierce: ['+1体', '弾が敵をつらぬく'], skillPow: ['+45%', '{skill}の威力'], skillCd: ['-22%', '{skill}の待ち時間'],
    area: ['+30%', '{skill}の範囲'], hp: ['HP UP', '最大HPアップ＆全回復\n（30枚まで）'], regen: ['+0.5%/秒', '毎秒 最大HPの0.5%回復\n（20枚まで）'],
    magnet: ['+40%', '経験値を吸い寄せる範囲'], bump: ['+25%', 'ぶつかったときのダメージ'], trait: ['+10%', '【{trait}】大アップ\n＋攻撃と体当たり'],
  };
  const UP_ICON = { dmg: '⚔️', rate: '⚡', extra: '✨', pierce: '🏹', skillPow: '💥', skillCd: '⏱️', area: '🌀', hp: '❤️', regen: '💚', magnet: '🧲', bump: '💢', trait: '👑' };

  class UIScene extends Phaser.Scene {
    constructor() { super('UI'); }

    create() {
      this.ready = false;
      this.gs = this.scene.get('Game');
      if (this.gs && !this.gs.revealed) this.cameras.main.setAlpha(0); // ゲーム画面の用意ができるまで隠す（game.js の reveal で出す）
      this.g = this.add.graphics();
      this.mg = this.add.graphics().setDepth(2);
      this.hurt = this.add.rectangle(0, 0, 10, 10, 0xff3030, 0).setOrigin(0).setDepth(50);
      this.vig = this.add.image(0, 0, 'vignette').setOrigin(0).setDepth(-10); // 夜のふち（真ん中は暗くしない）
      FX.emitters(this, 75);

      this.lvText = this.add.text(0, 0, '', TO(18, '#fff', '#7a4a1e', 4)).setOrigin(0.5).setDepth(3);
      this.hpText = this.add.text(0, 0, '', TO(12, '#fff', '#1a1020', 3)).setOrigin(0, 0.5).setDepth(3);
      this.xpText = this.add.text(0, 0, '', T(11, '#b8c8ff')).setOrigin(1, 0.5).setDepth(3);
      this.cpText = this.add.text(0, 0, '', TO(22, '#ffe07a', '#1a1020', 5)).setOrigin(0.5, 0).setDepth(3);
      this.subText = this.add.text(0, 0, '', TO(12, '#ffffff', '#1a1020', 3)).setOrigin(0.5, 0).setDepth(3);
      this.protText = this.add.text(0, 0, '', TO(13, '#fff6a0', '#1a1020', 4)).setOrigin(0.5, 0).setDepth(3);
      this.lbTitle = this.add.text(0, 0, 'ランキング', T(12, '#ffd76a')).setDepth(3);
      this.lbRows = [];
      for (let i = 0; i < 8; i++) {
        this.lbRows.push({
          name: this.add.text(0, 0, '', T(13, '#ffffff')).setDepth(3),
          sc: this.add.text(0, 0, '', T(13, '#ffe9a8')).setOrigin(1, 0).setDepth(3),
        });
      }
      // 自分のモンスターとスキル
      this.skIcon = this.add.image(0, 0, 'ic_gekomaru').setDepth(3);
      this.skName = this.add.text(0, 0, '', TO(13, '#ffffff', '#1a1020', 3)).setOrigin(0, 0.5).setDepth(3);
      this.skSub = this.add.text(0, 0, '', T(11, '#bfe8ff')).setOrigin(0, 0.5).setDepth(3);
      this.skPow = this.add.text(0, 0, '', TR(11.5, '#ffe07a', '#10141f', 3)).setOrigin(0, 0.5).setDepth(3);
      this.sk2Txt = this.add.text(0, 0, '進化技', TR(9.5, '#ffd76a', '#10141f', 3)).setOrigin(0.5).setDepth(3).setVisible(false);
      this.skZone = this.add.zone(0, 0, 10, 10).setInteractive({ useHandCursor: true }).setDepth(5);
      // スマホ：右上の丸ボタンをタップで説明を開く／もう一度タップで閉じる。パソコン：マウスを乗せると出る
      this.skZone.on('pointerdown', () => { if (this.info) { this.closeInfo(); return; } this.showInfo(); });
      this.skZone.on('pointerover', p => { if (!p.wasTouch && !this.info) this.showInfo(); });
      this.skZone.on('pointerout', p => { if (!p.wasTouch) this.closeInfo(); });

      // 上の段のボタン（指で押しやすい大きさ。表示の倍率は layout で決める）
      const RB = { h: 40, fs: 16 };
      this.exitBtn = button(this, 0, 0, 92, RB.h, '🚪 退出', () => this.exit(), { color: C.gray, dark: C.grayDark, size: RB.fs, accent: 0xff7a6a });
      const bgmLabel = v => (v >= 1 ? '🔊 音 大' : v > 0 ? '🔉 音 小' : '🔇 音 OFF');
      this.bgmBtn = button(this, 0, 0, 112, RB.h, bgmLabel(Bgm.vol), () => this.bgmBtn.setLabel(bgmLabel(Bgm.toggle())), { color: C.blue, dark: C.blueDark, size: RB.fs });
      // カードの自動選択（ONにするとAIがいちばん良さそうなカードを選ぶ。初心者向け）
      // 押すたびに OFF → おまかせ → 赤（攻撃）→ 橙（スキル）→ 緑（守り）→ 青（補助）→ 紫（覚醒）優先 → OFF
      try { this.autoCard = localStorage.getItem('nakama_autocard') === '1'; this.autoPri = localStorage.getItem('nakama_autopri') || ''; } catch (e) { this.autoCard = false; this.autoPri = ''; }
      if (!AUTO_MODES.some(m => m.t === this.autoPri)) this.autoPri = '';
      const autoLabel = () => (!this.autoCard ? '🤖 自動OFF' : AUTO_MODES.find(m => m.t === this.autoPri).s);
      // 押すと「どの色のカードを優先するか」の一覧が開く
      this.setAuto = nx => {
        this.autoCard = nx >= 0; this.autoPri = nx >= 0 ? AUTO_MODES[nx].t : '';
        try { localStorage.setItem('nakama_autocard', this.autoCard ? '1' : '0'); localStorage.setItem('nakama_autopri', this.autoPri); } catch (e) { /* noop */ }
        this.autoBtn.setLabel(autoLabel());
        this.banner(this.autoCard ? '🤖 カード自動選択：' + AUTO_MODES[nx].l : 'カード自動選択 OFF', '#bfe8ff');
        if (this.autoCard && this.cards) this.autoPick();
      };
      this.autoBtn = button(this, 0, 0, 128, RB.h, autoLabel(), () => this.toggleAutoPanel(), { color: this.autoCard ? 0x3aa86a : C.gray, dark: C.grayDark, size: RB.fs - 1 });
      this.autoPanel = null;

      // レベルアップカード
      this.cards = null; this.cardSeq = -1; this.chosen = -1;
      this.autoT = null; this.info = null; this.cardsHoldUntil = 0; this.skI = null; this.skBtn = null; this.tut = null; this.helpBtn = null; this.optPanel = null; this.autoPanel = null; // 前のプレイの残り（消えたタイマー・表示）を持ちこまない
      this.input.keyboard.on('keydown', e => {
        if (!this.cards || e.repeat) return;
        const i = ['1', '2', '3'].indexOf(e.key);
        if (i >= 0) { this.select(i); this.pick(i); return; }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') this.select(this.cards.sel - 1, true);
        else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') this.select(this.cards.sel + 1, true);
        else if (e.key === 'Enter' || e.key === ' ') this.pick(this.cards.sel);
      });

      // 仮想スティック（タッチ・ドラッグで移動）
      this.joyG = this.add.graphics().setDepth(30);
      this.joyId = null;
      this.input.on('pointerdown', (p, over) => {
        if (over.length || this.joyId !== null) return;
        this.joyId = p.id; this.joyO = { x: p.x, y: p.y };
      });
      this.input.on('pointermove', p => {
        if (p.id !== this.joyId) return;
        const dx = p.x - this.joyO.x, dy = p.y - this.joyO.y, d = Math.hypot(dx, dy), R = 56;
        const k = d > R ? R / d : 1;
        this.gs.joy.x = dx * k / R; this.gs.joy.y = dy * k / R;
      });
      const up = p => {
        if (p.id !== this.joyId) return;
        this.joyId = null; this.gs.joy.x = 0; this.gs.joy.y = 0;
      };
      this.input.on('pointerup', up);
      this.input.on('pointerupoutside', up);

      this.combo = 0; this.comboT = 0; this.lastSc = 0;
      this.comboText = this.add.text(0, 0, '', TO(30, '#ffe07a', '#3a2a20', 7)).setOrigin(1, 0.5).setDepth(34).setAlpha(0);
      this.comboSub = this.add.text(0, 0, 'COMBO', TO(13, '#fff', '#3a2a20', 4)).setOrigin(1, 0.5).setDepth(34).setAlpha(0);
      this.bannerText = null;
      // 持っているカード（アイコン×枚数）
      this.cardBag = this.add.text(0, 0, '', TR(14, '#fff8ea', '#10141f', 3, { lineSpacing: 3 })).setDepth(3);
      this.cardBagG = this.add.graphics().setDepth(2);
      this.cardBagKey = '';
      // 大妖のHPバー
      this.bbG = this.add.graphics().setDepth(3);
      this.bbName = this.add.text(0, 0, '大妖 オオマガツ　Lv200', TB(16, '#e8d0ff', '#1a0a2a', 4)).setOrigin(0.5, 1).setDepth(4).setVisible(false);
      this.bbHint = this.add.text(0, 0, '', TO(12, '#e8d0ff', '#1a0a2a', 3)).setOrigin(0.5, 0).setDepth(4).setVisible(false);
      this.setupChat();
      this.setupOptions();
      this.setupFeed();
      this.setupDash();
      this.setupItems();
      this.layout();
      // 画面の切り替え中（終わりかけ）に呼ばれても止まらないように
      this.onResize = () => { if (!this.sys.isActive() || !this.cpText || !this.cpText.active) return; try { if (this.tut) this.tut.end(); this.layout(); if (this.cards) { this.hideCards(); this.cardSeq = -1; } } catch (e) { /* noop */ } };
      this.scale.on('resize', this.onResize);
      this.events.once('shutdown', () => this.scale.off('resize', this.onResize));
      this.ready = true;
      // はじめて遊ぶ人には、10秒くらいの遊び方を見せる（右上の ？ でいつでも見られる）
      let seen = false;
      try { seen = localStorage.getItem('nakama_tut') === '1'; } catch (e) { /* noop */ }
      if (!seen) this.time.delayedCall(1500, () => this.startTutorial());
    }

    // ---------- 使い捨ての道具（Z / X / C）とエモート（E） ----------
    setupItems() {
      this.itG = this.add.graphics().setDepth(6);
      this.itSlots = [0, 1, 2].map(i => {
        const t = this.add.text(0, 0, '', { fontSize: '22px' }).setOrigin(0.5).setDepth(7);
        const k = this.add.text(0, 0, ['Z', 'X', 'C'][i], TR(10, '#fff8ea', '#10141f', 3)).setOrigin(0.5).setDepth(7);
        const z = this.add.zone(0, 0, 10, 10).setInteractive({ useHandCursor: true }).setDepth(8);
        z.on('pointerdown', () => this.useItem(i));
        return { t, k, z };
      });
      this.emoTxt = this.add.text(0, 0, '😊', { fontSize: '22px' }).setOrigin(0.5).setDepth(7);
      this.emoZone = this.add.zone(0, 0, 50, 50).setInteractive({ useHandCursor: true }).setDepth(8);
      this.emoZone.on('pointerdown', () => this.toggleEmotes());
      this.emoPanel = null;
      // ロックオン（Q）：近くの人・ボス・強敵をねらい続ける
      this.lockTxt = this.add.text(0, 0, '🎯', { fontSize: '20px' }).setOrigin(0.5).setDepth(7);
      this.lockSub = this.add.text(0, 0, 'OFF', TR(10, '#fff8ea', '#10141f', 3)).setOrigin(0.5).setDepth(7);
      this.lockZone = this.add.zone(0, 0, 50, 50).setInteractive({ useHandCursor: true }).setDepth(8);
      this.lockZone.on('pointerdown', () => this.toggleLock());
      this.input.keyboard.on('keydown', e => {
        if (e.repeat || this.cards) return;
        const ae = document.activeElement; if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
        const k = e.key.toLowerCase();
        const i = ['z', 'x', 'c'].indexOf(k);
        if (i >= 0) { this.useItem(i); return; }
        if (k === 'e') { this.toggleEmotes(); return; }
        if (k === 'q') { this.toggleLock(); return; }
        if (this.emoPanel && /^[1-9]$/.test(k)) { const b = this.emoPanel.list[+k - 1]; if (b) b.go(); }
      });
    }
    useItem(i) {
      const me = this.gs.me, cn = me && me.cn;
      if (!cn || !cn[i] || cn[i][1] || !me.a) return;
      this.gs.session.useItem(i);
      Sfx.play('click');
    }
    // カード自動選択：OFF／おまかせ／色ごとの優先 をえらぶ一覧
    toggleAutoPanel() {
      if (this.autoPanel) { this.autoPanel.forEach(o => o.destroy()); this.autoPanel = null; return; }
      const L = this.L, s = L.phone ? 1.15 : 1;
      const list = [{ i: -1, s: '⏹ 自動OFF', col: 0x8a8a96 }].concat(AUTO_MODES.map((m, i) => ({ i, s: m.s, col: AUTO_COL[m.t] })));
      const bw = Math.round(150 * s), bh = Math.round(36 * s), gap = 6;
      const pw = bw + 16, ph = list.length * (bh + gap) + gap + 26;
      const ob = this.optBtn.getBounds(), rb = this.optRow ? this.optRow.bottom : ob.bottom;
      const px = Phaser.Math.Clamp(ob.x, 8, L.w - pw - 8), py = Phaser.Math.Clamp(rb + 8, 8, L.h - ph - 8);
      const cur = this.autoCard ? AUTO_MODES.findIndex(m => m.t === this.autoPri) : -1;
      const objs = [UI.nightFrame(this, px, py, pw, ph, { alpha: 0.88 }).setDepth(60)];
      objs.push(this.add.text(px + pw / 2, py + 7, '優先するカードの色', TR(12 * s, '#d8ccf0', '#0a0614', 3)).setOrigin(0.5, 0).setDepth(61));
      list.forEach((it, k) => {
        const b = button(this, px + pw / 2, py + 26 + gap + bh / 2 + k * (bh + gap), bw, bh, (it.i === cur ? '✔ ' : '') + it.s, () => { this.setAuto(it.i); this.toggleAutoPanel(); }, { night: true, accent: it.col, size: 14 * s }).setDepth(61);
        if (it.i === cur) b.setFocus(true);
        objs.push(b);
      });
      this.autoPanel = objs;
    }
    toggleLock() {
      const me = this.gs.me;
      if (!me || !me.a) return;
      const on = !me.lk;
      this.gs.setLock(on);
      Sfx.play('click');
      this.banner(on ? '🎯 ロックオン ON：近くの人・ボス・強敵をねらう' : 'ロックオン OFF', on ? '#ffd27a' : '#cfc2e6');
    }
    toggleEmotes() {
      if (this.emoPanel) { this.emoPanel.objs.forEach(o => o.destroy()); this.emoPanel = null; return; }
      const me = this.gs.me;
      if (!me || !me.a) return;
      Sfx.play('click');
      const list = GD.EMOTES.map((t, i) => ({ i, t }));
      (me.pn || []).forEach(n => { const pin = GD.PINS[n - 1]; if (pin) list.push({ i: GD.EMOTES.length + n - 1, t: pin.e + ' ' + pin.t }); });
      const L = this.L, cols = 2, bw = Math.min(150, (L.w - 40) / 2), bh = 34, gap = 6;
      const rows = Math.ceil(list.length / cols);
      const pw = cols * bw + gap * (cols + 1), ph = rows * (bh + gap) + gap + 24;
      const ex = this.emoPos ? this.emoPos.x : L.w / 2, ey = this.emoPos ? this.emoPos.y : L.h / 2;
      const px = Phaser.Math.Clamp(ex - pw / 2, 8, L.w - pw - 8), py = Phaser.Math.Clamp(ey - 40 - ph, 8, L.h - ph - 8);
      const objs = [UI.nightFrame(this, px, py, pw, ph, { alpha: 0.82 }).setDepth(60)];
      objs.push(this.add.text(px + pw / 2, py + 6, 'エモート（E で閉じる）', TR(11, '#d8ccf0', '#0a0614', 3)).setOrigin(0.5, 0).setDepth(61));
      const btns = list.map((it, k) => {
        const c = k % cols, r = Math.floor(k / cols);
        const go = () => { this.gs.session.emote(it.i); this.toggleEmotes(); };
        const b = button(this, px + gap + bw / 2 + c * (bw + gap), py + 24 + gap + bh / 2 + r * (bh + gap), bw, bh, `${k < 9 ? k + 1 + '. ' : ''}${it.t}`, go, { night: true, size: 13 }).setDepth(61);
        b.go = go; objs.push(b); return b;
      });
      this.emoPanel = { objs, list: btns };
    }
    drawItems(me) {
      const g = this.itG, dp = this.dashPos, L = this.L;
      g.clear();
      const cn = me.cn || [];
      if (!dp) return;
      const r = L.phone ? 27 : L.tablet ? 30 : L.compact ? 22 : 25, step = r * 2 + (L.phone || L.tablet ? 10 : 8);
      // 置き場所：スマホ縦は ダッシュの上に縦に。それ以外は いちばん下の段に、ダッシュの左から 道具 → エモート → ロックオン
      const pos = i => (L.portrait ? { x: dp.cx, y: dp.cy - dp.R - 18 - r - i * step }
        : { x: dp.cx - dp.R - 14 - r - i * step, y: L.h - 12 - r });
      this.itSlots.forEach((sl, i) => {
        const it = cn[i], def = it && GD.CONSUMABLES.find(c => c.id === it[0]);
        const show = !!def;
        sl.t.setVisible(show); sl.k.setVisible(show && !L.compact); sl.z.setVisible(show);
        if (!show) { sl.z.setPosition(-100, -100); return; }
        const { x, y } = pos(i), used = it[1];
        g.fillStyle(0x07050f, used ? 0.35 : 0.65); g.fillCircle(x, y, r);
        g.lineStyle(2.5, 0xffffff, used ? 0.3 : 0.95); g.strokeCircle(x, y, r);
        UI.cornerGems(g, x - r, y - r, r * 2, r * 2, 3);
        sl.t.setPosition(x, y - 1).setFontSize(Math.round(r * 0.88)).setText(def.icon).setAlpha(used ? 0.3 : 1);
        sl.k.setPosition(x + r * 0.7, y + r * 0.7);
        sl.z.setPosition(x, y).setSize(r * 2 + 6, r * 2 + 6);
        if (sl.z.input) sl.z.input.hitArea.setTo(0, 0, r * 2 + 6, r * 2 + 6);
      });
      // エモートのボタン：道具の並びの先
      const n = cn.length;
      const e = L.portrait ? { x: dp.cx - dp.R - 18 - r, y: dp.cy } : pos(n);
      this.itemsLeft = L.portrait ? null : pos(n + 1).x - r; // 下の段の左はし（カード情報がここまで）
      this.emoPos = e;
      g.fillStyle(0x07050f, 0.65); g.fillCircle(e.x, e.y, r);
      g.lineStyle(2.5, 0xffffff, 0.95); g.strokeCircle(e.x, e.y, r);
      this.emoTxt.setPosition(e.x, e.y - 1).setFontSize(Math.round(r * 0.88)).setAlpha(me.a ? 1 : 0.4);
      this.emoZone.setPosition(e.x, e.y).setSize(r * 2 + 6, r * 2 + 6);
      if (this.emoZone.input) this.emoZone.input.hitArea.setTo(0, 0, r * 2 + 6, r * 2 + 6);
      // ロックオン：スマホ縦はエモートの左、それ以外はダッシュの上
      const lp = L.portrait ? { x: e.x - step, y: e.y } : pos(n + 1);
      const lk = !!me.lk;
      g.fillStyle(lk ? 0x4a2a08 : 0x07050f, lk ? 0.85 : 0.65); g.fillCircle(lp.x, lp.y, r);
      g.lineStyle(2.5, lk ? 0xffc040 : 0xffffff, 0.95); g.strokeCircle(lp.x, lp.y, r);
      if (lk) { g.lineStyle(1.5, 0xffc040, 0.5); g.strokeCircle(lp.x, lp.y, r + 4); }
      this.lockTxt.setPosition(lp.x, lp.y - 4).setFontSize(Math.round(r * 0.8)).setAlpha(me.a ? 1 : 0.4);
      this.lockSub.setPosition(lp.x, lp.y + r * 0.55).setText((lk ? 'ON' : 'OFF') + (L.compact || L.touch ? '' : ' Q')).setColor(lk ? '#ffd27a' : '#fff8ea');
      this.lockZone.setPosition(lp.x, lp.y).setSize(r * 2 + 6, r * 2 + 6);
      if (this.lockZone.input) this.lockZone.input.hitArea.setTo(0, 0, r * 2 + 6, r * 2 + 6);
      // 透明化の残り時間
      if (me.ivt) { g.fillStyle(0xc8b8ff, 0.25); g.fillCircle(e.x, e.y, 4); }
    }

    // ---------- ダッシュボタンとスタミナゲージ ----------
    setupDash() {
      this.dashG = this.add.graphics().setDepth(6);
      this.dashTxt = this.add.text(0, 0, 'ダッシュ', TR(15, '#fff8ea', '#1a1020', 4)).setOrigin(0.5).setDepth(7);
      this.dashSub = this.add.text(0, 0, '', TR(11, '#bfe8ff', '#1a1020', 3)).setOrigin(0.5).setDepth(7);
      this.dashZone = this.add.zone(0, 0, 10, 10).setInteractive({ useHandCursor: true }).setDepth(8);
      this.dashPid = null;
      this.dashZone.on('pointerdown', p => { this.dashPid = p.id; this.gs.dashHold = true; });
      const up = p => { if (p.id === this.dashPid) { this.dashPid = null; this.gs.dashHold = false; } };
      this.input.on('pointerup', up);
      this.input.on('pointerupoutside', up);
      this.dashZone.on('pointerout', p => up(p));
      this.dashShown = 1;
    }
    drawDash(me) {
      const L = this.L, g = this.dashG;
      const R = L.phone ? 56 : L.tablet ? 58 : L.compact ? 38 : 44;
      // 置き場所：パソコンはレーダーの左。スマホ横画面はレーダーの真上。
      // スマホ縦画面は右はしで、スキル欄・カード一覧より上（重ならないように実際の位置を見て決める）
      let cx, cy;
      if (L.portrait) {
        const stackTop = Math.min(this.skPos ? this.skPos.y : L.h, this.bagTop || L.h);
        cx = L.w - R - 14; cy = Math.min(L.h * 0.6, stackTop - R - 18);
      } else if (L.phone) {
        cx = L.mmX - R - 18; cy = L.h - R - 16; // レーダーの左（親指の届くところ）
      } else if (L.compact) {
        cx = L.mmX + L.mm / 2; cy = L.mmY - R - 16;
      } else { cx = L.mmX - R - 22; cy = L.h - R - 26; }
      this.dashPos = { cx, cy, R };
      this.dashZone.setPosition(cx, cy).setSize(R * 2 + 16, R * 2 + 16);
      if (this.dashZone.input) this.dashZone.input.hitArea.setTo(0, 0, R * 2 + 16, R * 2 + 16);
      const sta = me.sta === undefined ? 1 : me.sta, lock = !!me.sl, on = !!this.gs.dashing;
      // ゲージの見た目を少しなめらかに
      this.dashShown += (sta - this.dashShown) * 0.35;
      const v = this.dashShown;
      g.clear();
      g.fillStyle(0x000000, 0.35); g.fillCircle(cx + 2, cy + 4, R + 6);
      g.fillStyle(on ? 0x1f5a8a : 0x161c30, 0.88); g.fillCircle(cx, cy, R + 4);
      // 外側の輪：スタミナ（金＝使える / 赤＝使い切って回復待ち / 水色＝ダッシュ中）
      g.lineStyle(9, 0x0b0f1c, 1); g.strokeCircle(cx, cy, R - 2);
      const col = lock ? 0xff5a4a : on ? 0x6fe0ff : v >= 0.999 ? 0xffd23a : 0xf0b030;
      if (v > 0.005) {
        g.lineStyle(7, col, 1); g.beginPath();
        g.arc(cx, cy, R - 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, v), false); g.strokePath();
      }
      // 3秒ぶんの目盛り
      g.lineStyle(2, 0x0b0f1c, 0.9);
      for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i / 3 * Math.PI * 2; g.lineBetween(cx + Math.cos(a) * (R - 7), cy + Math.sin(a) * (R - 7), cx + Math.cos(a) * (R + 3), cy + Math.sin(a) * (R + 3)); }
      g.lineStyle(2, on ? 0x9ff0ff : 0xd8a83a, 0.9); g.strokeCircle(cx, cy, R + 4);
      if (on) { g.fillStyle(0x6fe0ff, 0.15 + Math.sin(this.time.now / 80) * 0.08); g.fillCircle(cx, cy, R - 7); }
      this.dashTxt.setPosition(cx, cy - (L.compact ? 5 : 6)).setText(on ? '💨 GO!' : '💨 ダッシュ').setFontSize(L.phone || L.tablet ? 16 : L.compact ? 12 : 14).setColor(lock ? '#ff9a8a' : '#fff8ea');
      const left = lock ? Math.ceil((1 - sta) * GD.DASH_RECHARGE) : 0;
      this.dashSub.setPosition(cx, cy + (L.compact ? 11 : 13)).setText(lock ? `あと${left}秒` : L.compact || L.touch ? `${(sta * GD.DASH_TIME).toFixed(1)}秒` : `Shift／Space`).setColor(lock ? '#ff9a8a' : '#bfe8ff');
      this.dashG.setAlpha(me.a ? 1 : 0.4);
    }

    // ---------- 右側の記録（プレイヤー同士のキル・大妖の討伐・ドロップ） ----------
    setupFeed() {
      const box = this.feedBox = document.createElement('div');
      box.style.cssText = 'position:fixed;right:12px;top:140px;width:min(300px,46%);z-index:20;pointer-events:none;font-family:"M PLUS Rounded 1c",sans-serif;font-weight:800;font-size:13.5px;line-height:1.35;display:flex;flex-direction:column;align-items:flex-end;';
      UI.domRoot().appendChild(box);
      this.events.once('shutdown', () => box.remove());
      const ss = this.gs.session;
      const note = m => {
        if (m.k === 'drop' && m.it) {
          const it = GD.ITEMS[m.it.t], ra = GD.RARITIES[m.it.r];
          if (!it || !ra) return;
          const plus = Math.min(GD.ITEM_PLUS_MAX, (m.it.n || 1) - 1);
          this.banner(`💰 ${ra.name} ${it.name}${plus ? ' +' + plus : ''} を手に入れた！`, ra.css);
          this.feed(`💰 賞金首から <b style="color:${ra.css}">${ra.name} ${it.name}</b>${plus ? ' (+' + plus + ')' : ''} をゲット`, '#3a2a08');
          if (window.Sfx) Sfx.play('legend');
        } else if (m.k === 'box' && m.b) {
          const b = m.b;
          if (b.k === 'ach') {
            const a = GD.ACHIEVEMENTS[b.i - 1];
            if (!a) return;
            this.banner(`🏅 実績達成！ 称号【${a.title}】`, '#ffe07a');
            this.feed(`🏅 実績達成：称号【${a.title}】${b.pts ? ` <b style="color:#ffe07a">+${b.pts}P</b>` : ''}`, '#3a2a08');
            if (window.Sfx) Sfx.play('legend');
          } else if (b.m) { this.banner(b.m, '#ffe07a'); this.feed(b.m, '#3a2a08'); }
        } else if (m.k === 'mis' && m.m) {
          this.banner(`📅 お題クリア！ +${m.m.pt}P`, '#9aff7a');
          this.feed(`📅 お題クリア：${missionText(m.m)}　<b style="color:#9aff7a">+${m.m.pt}P</b>`, '#14301a');
          if (window.Sfx) Sfx.play('cap');
        }
      };
      if (ss) { ss.notes.splice(0).forEach(note); ss.onNote = note; this.events.once('shutdown', () => { ss.onNote = null; }); }
    }
    feed(html, bg) {
      if (!this.feedBox) return;
      const d = document.createElement('div');
      d.style.cssText = `margin-top:4px;padding:4px 10px;border-radius:8px;background:${bg || '#10141f'}d0;color:#fff8ea;text-shadow:0 1px 2px #000;transition:opacity 1s;max-width:100%;`;
      d.innerHTML = html;
      this.feedBox.appendChild(d);
      while (this.feedBox.children.length > 6) this.feedBox.removeChild(this.feedBox.firstChild);
      setTimeout(() => { d.style.opacity = '0'; }, 9000);
      setTimeout(() => d.remove(), 10200);
    }

    // ---------- 全体チャット（友達と遊ぶ間だけ。サーバーの CHAT_ON で切りかえ） ----------
    setupChat() {
      const CHAT = false; // チャットはなし（もどすときは true に。サーバーの CHAT_ON も）
      const ss = this.gs.session;
      if (!CHAT || !ss || !ss.say) return;
      const box = this.chatBox = document.createElement('div');
      box.style.cssText = 'position:fixed;left:12px;top:150px;max-width:340px;z-index:20;pointer-events:none;font-family:"M PLUS Rounded 1c",sans-serif;font-weight:800;font-size:14px;line-height:1.35;';
      UI.domRoot().appendChild(box);
      const bar = this.chatBar = document.createElement('div');
      bar.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);width:min(440px,calc(100% - 32px));display:none;gap:6px;z-index:30;';
      const inp = document.createElement('input');
      inp.maxLength = 60; inp.placeholder = 'みんなにメッセージ（Enterで送信）';
      inp.style.cssText = 'flex:1;min-width:0;font-size:16px;padding:10px 12px;border-radius:10px;border:3px solid #f0c35a;background:#1a1020ee;color:#fff8ea;font-family:inherit;outline:none;';
      const send = document.createElement('button');
      send.textContent = '送信';
      send.style.cssText = 'font-size:16px;font-weight:900;padding:0 16px;border-radius:10px;border:3px solid #5a3a14;background:#f0a830;color:#2a1608;';
      bar.append(inp, send); UI.domRoot().appendChild(bar);
      const kb = this.game.input.keyboard;
      const close = () => {
        bar.style.display = 'none'; inp.blur(); this.chatOpen = false;
        if (kb) { kb.enabled = true; }
      };
      const submit = () => { const v = inp.value.trim(); if (v) ss.say(v); inp.value = ''; close(); };
      this.openChat = () => {
        if (this.chatOpen) { submit(); return; }
        this.chatOpen = true;
        if (kb) { kb.enabled = false; this.gs.input.keyboard.resetKeys(); this.input.keyboard.resetKeys(); }
        bar.style.display = 'flex';
        setTimeout(() => inp.focus(), 0);
      };
      inp.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.isComposing || e.keyCode === 229) return; // 日本語の変換中のEnterは送らない
        if (e.key === 'Enter') { e.preventDefault(); submit(); } else if (e.key === 'Escape') { inp.value = ''; close(); }
      });
      send.addEventListener('pointerdown', e => { e.preventDefault(); submit(); });
      const onKey = e => { if (!this.chatOpen && e.key === 'Enter' && !this.cards && document.activeElement === document.body) { e.preventDefault(); this.openChat(); } };
      window.addEventListener('keydown', onKey);
      this.chatBtn = button(this, 0, 0, 112, 40, '💬 チャット', () => this.openChat(), { color: C.blue, dark: C.blueDark, size: 15 });
      const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const add = rows => rows.forEach(r => {
        const d = document.createElement('div');
        const mine = r.id === this.gs.myId;
        d.style.cssText = 'margin-top:3px;padding:3px 9px;border-radius:8px;background:#10141fb8;color:#fff8ea;text-shadow:0 1px 2px #000;transition:opacity 1s;word-break:break-all;';
        d.innerHTML = `<span style="color:${mine ? '#fff07a' : '#7fdcff'}">${esc(r.n)}</span>：${esc(r.m)}`;
        box.appendChild(d);
        while (box.children.length > 7) box.removeChild(box.firstChild);
        setTimeout(() => { d.style.opacity = '0'; }, 15000);
        setTimeout(() => d.remove(), 16200);
      });
      add(ss.chat.slice(-5));
      this.chatAvail = !!ss.chatOn;
      ss.onSay = rows => { this.chatAvail = true; if (!this.optPanel && this.optDot && rows.some(r => r.id !== this.gs.myId)) this.optDot.setVisible(true); add(rows); if (rows.length === 1 && rows[0].id !== this.gs.myId && window.Sfx) Sfx.play('click'); };
      this.events.once('shutdown', () => {
        ss.onSay = null; window.removeEventListener('keydown', onKey);
        if (kb) kb.enabled = true;
        box.remove(); bar.remove();
      });
    }

    layout() {
      if (this.vig) this.vig.setDisplaySize(this.scale.width, this.scale.height);
      const w = this.scale.width, h = this.scale.height;
      const portrait = h > w && w < 760; // スマホ縦画面
      const phone = !portrait && h < 520; // スマホ横画面（パソコンと同じ並びで、ボタンを大きく）
      const compact = w < 760 || phone;
      const touch = UI.isTouch(); // スマホ・タブレット（指で操作）
      const L = this.L = { w, h, compact, portrait, phone, touch, tablet: touch && !phone && !portrait };
      const fx = UI.isFull() ? 46 : 0; // 全画面のときは左上に ✕ があるので、その分右へ
      if (portrait) {
        L.mm = 118;
        L.mmX = w - 10 - L.mm; L.mmY = 10;
        L.hud = { x: 10 + fx, y: 10, w: w - 30 - L.mm - fx, h: 66 };
        L.cx = L.hud.x + L.hud.w / 2;
        L.lb = { w: 132, rows: 3, x: w - 10 - 132, y: L.mmY + L.mm + 8, alpha: 0.6 };
        this.cpText.setPosition(L.cx, 82).setFontSize(18);
        this.subText.setPosition(L.cx, 106);
        this.protText.setPosition(L.cx, 124);
      } else if (phone) {
        L.mm = 112;
        L.mmX = w - 12 - L.mm; L.mmY = h - 12 - L.mm;
        L.lb = { w: 150, rows: 3, alpha: 0.75 };
        L.lb.x = w - 12 - L.lb.w; L.lb.y = 10;
        L.hud = { x: 12 + fx, y: 10, w: Math.min(240, w * 0.32), h: 64 };
        L.cx = w / 2;
        this.cpText.setPosition(w / 2, 10).setFontSize(20);
        this.subText.setPosition(w / 2, 38);
        this.protText.setPosition(w / 2, 56);
      } else {
        L.mm = compact ? 140 : 190;
        L.mmX = w - 12 - L.mm; L.mmY = h - 12 - L.mm;
        L.lb = { w: compact ? 150 : 210, rows: compact ? 3 : 5, alpha: 0.8 };
        L.hud = { x: 12 + fx, y: 12, w: compact ? Math.min(210, w - L.lb.w - 36) : 280, h: 70 };
        L.lb.x = w - 12 - L.lb.w; L.lb.y = 12;
        L.cx = w / 2;
        this.cpText.setPosition(w / 2, compact ? 90 : 12).setFontSize(compact ? 20 : 24);
        this.subText.setPosition(w / 2, (compact ? 90 : 12) + 30);
        this.protText.setPosition(w / 2, (compact ? 90 : 12) + 48);
      }
      // HPの下に「⚙ メニュー」ボタンを1つだけ（押すと 退出・音・チャット・カード自動 が出る）
      // スマホは指で押しやすいように大きめ、せまいパソコンの画面は少し小さめ
      const bs = phone ? 1.08 : L.tablet ? 1.2 : compact ? 0.9 : 1;
      const obw = this.optW * bs, obh = this.optH * bs;
      if (portrait) this.optBtn.setPosition(12 + obw / 2, h - 12 - obh / 2).setScale(bs);
      else this.optBtn.setPosition(L.hud.x + obw / 2, L.hud.y + L.hud.h + 8 + obh / 2).setScale(bs);
      this.rowBottom = portrait ? L.hud.y + L.hud.h : L.hud.y + L.hud.h + 8 + obh;
      if (this.optPanel) this.toggleOptions(false);
      if (this.autoPanel) this.toggleAutoPanel();
      if (this.chatBox) {
        this.chatBox.style.top = (portrait ? 150 : this.rowBottom + 6) + 'px';
        this.chatBox.style.maxWidth = Math.min(340, w - 150) + 'px';
      }
      this.hurt.setSize(w, h);
      if (!this.mmLabel) this.mmLabel = this.add.text(0, 0, 'レーダー', TO(10, '#9fffb0', '#0f2418', 3)).setDepth(3);
      this.mmLabel.setPosition(L.mmX + 8, L.mmY + 5);
    }

    // ---------- 毎フレーム ----------
    update() {
      const gs = this.gs;
      const s = gs.latest, me = gs.me;
      if (!s || !me) return;
      const L = this.L, g = this.g;
      g.clear();
      this.tickCombo();
      if (me.sc > this.lastSc) {
        const now = this.time.now;
        if (!this.scoreBumpAt || now - this.scoreBumpAt > 160) {
          this.scoreBumpAt = now;
          this.tweens.add({ targets: this.cpText, scale: { from: 1.12, to: 1 }, duration: 160 });
        }
      }
      this.lastSc = me.sc;

      // 左上：Lv・HP・経験値
      const H = L.hud;
      this.panelG(g, H.x, H.y, H.w, H.h);
      g.fillStyle(0x7a4a10, 1); g.fillCircle(H.x + 34, H.y + H.h / 2 + 2, 27);
      g.fillStyle(0xf0b030, 1); g.fillCircle(H.x + 34, H.y + H.h / 2, 25);
      g.fillStyle(0xffd76a, 1); g.fillCircle(H.x + 34, H.y + H.h / 2 - 2, 20);
      g.fillStyle(0xffffff, 0.35); g.fillEllipse(H.x + 29, H.y + H.h / 2 - 11, 22, 10);
      g.lineStyle(2.5, 0x5a3008, 1); g.strokeCircle(H.x + 34, H.y + H.h / 2, 25);
      this.lvText.setPosition(H.x + 34, H.y + H.h / 2).setText('Lv' + me.lv);
      const bx = H.x + 68, bw = H.w - 80;
      this.bar(g, bx, H.y + 12, bw, 18, me.hp / me.mhp, 0xe8615a);
      this.hpText.setPosition(bx + 8, H.y + 21).setText(`HP ${Math.max(0, me.hp)} / ${me.mhp}`);
      const evoLeft = me.ev ? '' : `　Lv${GD.EVOLVE_LV}で進化`;
      this.bar(g, bx, H.y + 38, bw, 11, me.xp / me.xpn, 0x6fb6e8);
      this.xpText.setPosition(bx + bw, H.y + 58).setText(`EXP ${me.xp}/${me.xpn}${evoLeft}`);

      // 上中央：スコア・撃破数・オンライン人数
      this.cpText.setText(`SCORE ${me.sc.toLocaleString()}`);
      this.subText.setText(`撃破 ${me.k}　倒したプレイヤー ${me.pk || 0}　オンライン ${s.on}人`);
      if (me.hy) this.protText.setVisible(true).setText(`👹 百鬼夜行！ 生き延びろ　残り ${me.hy}秒`).setColor('#e0a8ff');
      else if (me.a && me.lv >= 20 && me.pt > 0 && me.pt <= 15) this.protText.setVisible(true).setText(`👹 百鬼夜行まで ${me.pt}秒`).setColor('#e0a8ff');
      else if (me.pr) this.protText.setVisible(true).setText('🛡 出撃直後は体当たりされない').setColor('#fff6a0');
      else this.protText.setVisible(false);
      if (window.Bgm) Bgm.intense(!!me.hy || !!this.gs.bossNear);

      this.drawRanking(s, me);
      this.drawSkill(me);
      this.drawCardBag();
      this.drawBigBoss(me);
      this.drawMinimap(s, me);
      this.drawDash(me);
      this.drawItems(me);

      // レベルアップカード
      const ch = me.a ? me.ch : null;
      if (ch && ch.s !== this.cardSeq && ch.s !== this.chosen && this.time.now >= (this.cardsHoldUntil || 0)) { this.showCards(ch, me.sp); this.lastCh = ch; this.lastMe = me; if (this.autoCard) this.autoPick(); }
      if (this.cards && (!ch || ch.s !== this.cardSeq)) this.hideCards();
      if (this.cards) this.cards.timer.setText(`あと ${me.cht} 秒で自動選択`);

      // スティック
      this.joyG.clear();
      if (this.joyId !== null) {
        this.joyG.fillStyle(0xffffff, 0.18); this.joyG.fillCircle(this.joyO.x, this.joyO.y, 56);
        this.joyG.lineStyle(3, 0xffffff, 0.5); this.joyG.strokeCircle(this.joyO.x, this.joyO.y, 56);
        this.joyG.fillStyle(0xfff8ea, 0.8);
        this.joyG.fillCircle(this.joyO.x + this.gs.joy.x * 56, this.joyO.y + this.gs.joy.y * 56, 22);
      }
    }

    // ランキング（プレイの邪魔にならないよう小さく・半透明）
    drawRanking(s, me) {
      const L = this.L, LB = L.lb, g = this.g;
      const lb = this.gs.lastLb || [], rk = this.gs.lastRk;
      // 上から順に（Botは1位と最下位だけ届く）。最下位のBotと自分はいつも表示
      const all = lb.map((r, i) => ({ r, rank: r[5] || i + 1 }));
      const total = all.length ? all[all.length - 1].rank : 0;
      const lastBot = all.length && all[all.length - 1].r[4] && all[all.length - 1].rank === total ? all[all.length - 1] : null;
      const rows = all.filter(x => x !== lastBot).slice(0, LB.rows);
      if (!rows.some(x => x.r[0] === me.id) && rk) rows.push({ r: [me.id, me.n, me.sc, me.lv, 0], rank: rk });
      if (lastBot && !rows.includes(lastBot)) rows.push(lastBot);
      const ph = 24 + rows.length * 20;
      if (this.feedBox) { const ft = (LB.y + ph + 8) + 'px'; if (this.feedBox.style.top !== ft) this.feedBox.style.top = ft; }
      g.fillStyle(0x161c30, LB.alpha * 0.85); g.fillRoundedRect(LB.x, LB.y, LB.w, ph, 10);
      g.lineStyle(2, 0xf0c35a, LB.alpha); g.strokeRoundedRect(LB.x, LB.y, LB.w, ph, 10);
      this.lbTitle.setPosition(LB.x + 10, LB.y + 4).setAlpha(Math.min(1, LB.alpha + 0.3));
      this.lbRows.forEach((row, i) => {
        const it = rows[i];
        row.name.setVisible(!!it); row.sc.setVisible(!!it);
        if (!it) return;
        const y = LB.y + 22 + i * 20;
        const mine = it.r[0] === me.id;
        if (mine) { g.fillStyle(0xffd76a, 0.3); g.fillRoundedRect(LB.x + 4, y - 1, LB.w - 8, 19, 6); }
        const maxLen = L.compact ? 4 : 8;
        const nm = it.r[1].length > maxLen ? it.r[1].slice(0, maxLen) + '…' : it.r[1];
        row.name.setPosition(LB.x + 8, y).setText(`${it.rank}. ${nm}${it.r[4] ? ' 🤖' : ''}`).setAlpha(Math.min(1, LB.alpha + 0.3)).setColor(it.r[4] ? '#b8c4dc' : '#ffffff');
        row.sc.setPosition(LB.x + LB.w - 8, y).setText(L.compact && it.r[2] >= 10000 ? Math.round(it.r[2] / 1000) + 'k' : it.r[2].toLocaleString()).setAlpha(Math.min(1, LB.alpha + 0.3));
      });
    }

    // 下：自分のモンスターとスキルのクールタイム
    drawSkill(me) {
      const L = this.L, g = this.g;
      const def = GD.SPECIES[me.sp];
      // どの画面でも、ランキングの左に丸いボタンを出す（左下は移動に使うのであける。スキルのたまり具合つき）
      if (L) { this.drawSkillBtn(me, def); return; }
      this.skBtn = null;
      if (this.skI) this.skI.setVisible(false);
      [this.skName, this.skSub, this.skPow].forEach(t => t.setVisible(true));
      const w = Math.min(me.ev ? 300 : 270, L.w - 120), h = 70;
      const x = L.portrait ? (L.w - w) / 2 + 30 : 12, y = L.h - h - 14;
      this.panelG(g, x, y, w, h);
      const cx = x + 30, cy = y + 27;
      g.fillStyle(0x0b0f1c, 1); g.fillCircle(cx, cy, 23);
      const ready = me.scd <= 0.02;
      g.lineStyle(4, ready ? 0x7cff8a : 0x5a6a8a, 1); g.strokeCircle(cx, cy, 23);
      if (!ready) {
        g.lineStyle(4, 0xffd76a, 1);
        g.beginPath(); g.arc(cx, cy, 23, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - me.scd)); g.strokePath();
      }
      const key = 'ic_' + me.sp + (me.ev ? '_e' : '');
      if (this.skIcon.texture.key !== key) this.skIcon.setTexture(key);
      this.skIcon.setPosition(cx, cy).setScale(42 / this.skIcon.height);
      this.skName.setPosition(x + 60, cy - 9).setText(`${me.ev ? def.evoName : def.name}【${def.skill.name}】`);
      this.skSub.setPosition(x + 60, cy + 11).setText(ready ? 'スキル準備OK！（タップで説明）' : 'スキル チャージ中…');
      // 通常攻撃とスキルの強さ
      const pc = GD.SKILL_PCT[def.skill.id];
      const skv = me.sd ? `✨スキル ${me.sd.toLocaleString()}` : pc ? `✨${pc[0]}${pc[1] ? ' ' + Math.round((me.ev ? pc[2] : pc[1]) * 100 * (me.st && me.st.sp ? Math.min(1.8, 1 + (me.st.sp - 1) * 0.3) : 1)) + '%' : ''}` : '';
      this.skPow.setPosition(x + 10, y + h - 11).setText(`⚔通常 ${(me.ad || 0).toLocaleString()}${me.an > 1 ? '×' + me.an : ''}　${skv}`);
      // 進化スキルのチャージ（右はしの小さな輪）
      const es = me.ev ? GD.EVO_SKILLS[me.sp] : null;
      this.sk2Txt.setVisible(!!es);
      if (es) {
        const ex = x + w - 22, ey = cy, er = 15, rd = (me.sc2 || 0) <= 0.02;
        g.fillStyle(0x0b0f1c, 1); g.fillCircle(ex, ey, er);
        g.lineStyle(3.5, rd ? 0xffd76a : 0x5a6a8a, 1); g.strokeCircle(ex, ey, er);
        if (!rd) { g.lineStyle(3.5, 0xff9a3a, 1); g.beginPath(); g.arc(ex, ey, er, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - me.sc2)); g.strokePath(); }
        this.sk2Txt.setPosition(ex, ey).setText(rd ? '進化\nOK' : '進化技');
      }
      // スマホ横画面：左下は移動スティックを置く場所なので、説明が出るのはアイコンだけ
      const zw = L.phone ? 56 : w, zh = L.phone ? 56 : h;
      this.skZone.setPosition(L.phone ? cx : x + w / 2, cy).setSize(zw, zh);
      if (this.skZone.input) this.skZone.input.hitArea.setTo(0, 0, zw, zh);
      this.skPos = { x, y, w };
    }

    drawSkillBtn(me, def) {
      const L = this.L, g = this.g, r = L.phone ? 26 : L.tablet ? 32 : L.compact ? 26 : 30;
      const cx = L.lb.x - 14 - r, cy = L.lb.y + r + 4;
      this.skBtn = { cx, cy, r };
      this.skPos = null;
      [this.skName, this.skSub, this.skPow, this.sk2Txt].forEach(t => t.setVisible(false));
      g.fillStyle(0x000000, 0.3); g.fillCircle(cx + 1, cy + 3, r + 4);
      g.fillStyle(0x0b0f1c, 0.9); g.fillCircle(cx, cy, r + 2);
      const ready = me.scd <= 0.02;
      g.lineStyle(4, ready ? 0x7cff8a : 0x5a6a8a, 1); g.strokeCircle(cx, cy, r);
      if (!ready) { g.lineStyle(4, 0xffd76a, 1); g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - me.scd)); g.strokePath(); }
      const key = 'ic_' + me.sp + (me.ev ? '_e' : '');
      if (this.skIcon.texture.key !== key) this.skIcon.setTexture(key);
      this.skIcon.setPosition(cx, cy).setScale((r * 2 - 8) / this.skIcon.height);
      // 進化スキル：右下の小さな輪（金＝使える）
      const es = me.ev ? GD.EVO_SKILLS[me.sp] : null;
      if (es) {
        const ex = cx + r * 0.78, ey = cy + r * 0.78, er = 9, rd = (me.sc2 || 0) <= 0.02;
        g.fillStyle(0x0b0f1c, 1); g.fillCircle(ex, ey, er);
        g.lineStyle(3, rd ? 0xffd76a : 0x5a6a8a, 1); g.strokeCircle(ex, ey, er);
        if (!rd) { g.lineStyle(3, 0xff9a3a, 1); g.beginPath(); g.arc(ex, ey, er, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - me.sc2)); g.strokePath(); }
        else { g.fillStyle(0xffd76a, 1); g.fillCircle(ex, ey, 4); }
      }
      // 「i」の印（タップで説明が出るとわかるように）
      g.fillStyle(0x3a6ad8, 1); g.fillCircle(cx - r * 0.78, cy - r * 0.78, 8);
      if (!this.skI) this.skI = this.add.text(0, 0, 'i', TB(11, '#ffffff', '#10141f', 2)).setOrigin(0.5).setDepth(4);
      this.skI.setPosition(cx - r * 0.78, cy - r * 0.78).setVisible(true);
      // 遊び方（？）：スキルのボタンの左
      const hr = Math.round(r * 0.62), hx = cx - r - 12 - hr;
      if (!this.helpBtn) {
        const ht = this.add.text(0, 0, '？', TB(16, '#ffffff', '#10141f', 3)).setOrigin(0.5).setDepth(4);
        const hz = this.add.zone(0, 0, 10, 10).setInteractive({ useHandCursor: true }).setDepth(5);
        hz.on('pointerdown', () => { Sfx.play('click'); this.startTutorial(); });
        this.helpBtn = { ht, hz };
      }
      g.fillStyle(0x0b0f1c, 0.85); g.fillCircle(hx, cy, hr);
      g.lineStyle(2.5, 0xffffff, 0.9); g.strokeCircle(hx, cy, hr);
      this.helpBtn.ht.setPosition(hx, cy).setFontSize(Math.round(hr * 1.1));
      this.helpBtn.hz.setPosition(hx, cy).setSize(hr * 2 + 12, hr * 2 + 12);
      if (this.helpBtn.hz.input) this.helpBtn.hz.input.hitArea.setTo(0, 0, hr * 2 + 12, hr * 2 + 12);
      this.helpPos = { x: hx, y: cy, r: hr };
      const z = r * 2 + 14;
      this.skZone.setPosition(cx, cy).setSize(z, z);
      if (this.skZone.input) this.skZone.input.hitArea.setTo(0, 0, z, z);
    }

    // 持っているカード：スキル欄の上に「⚔️攻撃×3」のように並べる
    drawCardBag() {
      const cards = this.gs.myCards || {}, L = this.L;
      const short = L.compact;
      const parts = UP_ORDER.filter(k => cards[k] > 0).map(k => `${UP_ICON[k]}${short ? '' : UP_SHORT[k]}×${cards[k]}${k === 'hp' ? '/30' : k === 'regen' ? '/20' : ''}`);
      const key = parts.join(' ') + '|' + L.w + '|' + L.h + '|' + (this.skPos ? this.skPos.y : 0) + (this.skBtn ? 'b' : '') + '|' + Math.round(this.itemsLeft || 0);
      if (key === this.cardBagKey) return;
      this.cardBagKey = key;
      const g = this.cardBagG;
      g.clear();
      if (!parts.length || (!this.skPos && !this.skBtn)) { this.cardBag.setText(''); this.bagTop = null; return; }
      // スマホ：左下（移動）をあけるため、左上のボタンの段の下に置く
      // 左下（さわっても反応しない。うしろの移動のじゃまをしない）。右はしは下の段のボタンの手前まで
      const top = this.skBtn && L.portrait ? 150 : 0;
      const w = this.skBtn ? Math.max(140, Math.min(330, (L.portrait ? L.lb.x : this.itemsLeft || L.w * 0.45) - 30)) : Math.min(L.portrait ? L.w - 20 : 330, L.w - 20);
      this.cardBag.setText(parts.join('  ')).setWordWrapWidth(w - 16, true).setFontSize(short ? 15 : 14);
      const h = this.cardBag.height + 10;
      const x = this.skBtn ? 12 : L.portrait ? (L.w - w) / 2 : this.skPos.x;
      const y = this.skBtn ? (L.portrait ? top : L.h - h - 12) : this.skPos.y - h - 8;
      g.fillStyle(0x161c30, 0.62); g.fillRoundedRect(x, y, Math.min(w, this.cardBag.width + 16), h, 8);
      g.lineStyle(1.5, 0xf0c35a, 0.6); g.strokeRoundedRect(x, y, Math.min(w, this.cardBag.width + 16), h, 8);
      this.cardBag.setPosition(x + 8, y + 5);
      this.bagTop = this.skBtn ? null : y;
    }

    // 大妖：近くにいるときは画面上にHPバー。いないときは出現までの秒数（30秒前から）
    drawBigBoss(me) {
      const bb = this.gs.bb, g = this.bbG, L = this.L;
      g.clear();
      const meX = this.gs.local ? this.gs.local.x : me.x, meY = this.gs.local ? this.gs.local.y : me.y;
      const y0 = this.protText.y + (this.protText.visible ? 26 : 4);
      // 置き場所：左上（HP・ボタン）と右上（ランキング）のあいだ。せまいときはボタンの段より下へ
      const sp = this.bbSpot(y0);
      const fit = t => t.setScale(Math.min(1, (sp.w + 40) / Math.max(1, t.width)));
      if (bb) { this.bbName.setVisible(false); this.bbHint.setVisible(false); return; } // 大妖のHPは頭の上に出す（画面の上のUIと重ならないように）
      if (this.gs.bbt > 0 && this.gs.bbt <= 30) {
        this.bbName.setVisible(false);
        fit(this.bbHint.setVisible(true).setPosition(sp.cx, sp.y).setText(`👹 大妖が世界の中央に現れるまで ${this.gs.bbt}秒`));
      } else { this.bbName.setVisible(false); this.bbHint.setVisible(false); }
    }
    // 大妖のHPバーを置ける場所（ほかの表示と重ならないところ）
    bbSpot(y0) {
      const L = this.L;
      if (L.portrait) return { cx: L.cx, y: y0, w: Math.min(420, L.w - 150) };
      // 左：HPの枠と、その下のボタンの段（退出・♪・チャット・自動）の右はし
      let left = L.hud.x + L.hud.w;
      const btns = [this.optBtn].filter(b => b && b.visible);
      let rowBot = Math.max(...btns.map(b => b.getBounds().bottom), L.hud.y + L.hud.h);
      btns.forEach(b => { left = Math.max(left, b.getBounds().right); });
      if (this.optRow) { left = Math.max(left, this.optRow.right); rowBot = Math.max(rowBot, this.optRow.bottom); }
      const right = L.lb.x - (this.skBtn ? this.skBtn.r * 2 + 20 : 0);
      const w = Math.min(420, right - left - 24);
      if (w >= 220) return { cx: (left + right) / 2, y: y0, w };
      // せまい：ボタンの段より下に、画面のまん中に置く
      return { cx: L.w / 2, y: Math.max(y0, rowBot + 8), w: Math.min(420, L.w - 40) };
    }
    bigBossFx(spawn, name, lv) {
      if (!this.ready) return;
      if (spawn) {
        FX.flash(this, 0x5a2090, 0.5, 400);
        FX.stamp(this, '大妖 出現', '#d8a8ff', this.L.h * 0.28, this.L.compact ? 46 : 64);
        this.time.delayedCall(900, () => this.banner(`世界の中央に Lv${lv || 200} の大妖が現れた！`, '#e8d0ff'));
      } else {
        FX.flash(this, 0xffffff, 0.7, 400);
        this.stampFx('大妖 討伐！', '#ffe07a');
        this.time.delayedCall(900, () => this.banner(name ? `${name} がとどめ！ 中央に経験値が散らばった！` : '中央に経験値が散らばった！ 急げ！', '#ffe07a'));
      }
    }

    // 自分のモンスターの説明（スキル・特性・強化の状態）
    showInfo() {
      const me = this.gs.me;
      if (!me || (!this.skPos && !this.skBtn)) return;
      const d = GD.SPECIES[me.sp], B = this.skBtn;
      if (this.info) this.info.forEach(o => o.destroy());
      const w = Math.min(340, this.L.w - 20), h = 170;
      // スマホ：右上のボタンのすぐ下に出す
      const x = Phaser.Math.Clamp(B ? B.cx + B.r - w : this.skPos.x, 10, this.L.w - w - 10);
      const y = B ? Math.min(B.cy + B.r + 10, this.L.h - h - 10) : this.skPos.y - h - 10;
      const g = this.add.graphics().setDepth(70);
      this.panelG(g, x, y, w, h, d.color);
      const st = me.st || {};
      const lines = [
        this.add.text(x + 12, y + 10, `${me.ev ? d.evoName : d.name}（${d.role}）`, T(15, '#ffffff')).setDepth(71),
        this.add.text(x + 12, y + 34, `スキル【${d.skill.name}】${d.skill.desc}`, T(12, '#bfe8ff', { wordWrap: { width: w - 24, useAdvancedWrap: true } })).setDepth(71),
        this.add.text(x + 12, y + 50, me.ev && GD.EVO_SKILLS[me.sp] ? `進化スキル【${GD.EVO_SKILLS[me.sp].name}】${GD.EVO_SKILLS[me.sp].desc}` : `進化（Lv${GD.EVOLVE_LV}）すると新しいスキル【${(GD.EVO_SKILLS[me.sp] || {}).name}】を覚える`, T(12, '#ffd76a', { wordWrap: { width: w - 24, useAdvancedWrap: true } })).setDepth(71),
        this.add.text(x + 12, y + 82, `特性【${d.trait.name}】${d.trait.desc}（覚醒Lv${st.tl || 1}）`, T(12, '#ffd9a0', { wordWrap: { width: w - 24, useAdvancedWrap: true } })).setDepth(71),
        this.add.text(x + w - 12, y + 10, B ? `⚔${(me.ad || 0).toLocaleString()}${me.an > 1 ? '×' + me.an : ''}` : '', T(12, '#ffe07a')).setOrigin(1, 0).setDepth(71),
        this.add.text(x + 12, y + h - 26, `体当たり ${st.bump || 0}　攻撃×${(st.dmg || 1).toFixed(2)}　弾+${st.extra || 0}　スキル×${(st.sp || 1).toFixed(2)}`, T(11, '#ffe07a')).setDepth(71),
      ];
      this.info = [g, ...lines];
      const mine = this.info;
      if (this.infoTimer) this.infoTimer.remove();
      this.infoTimer = this.time.delayedCall(B ? 6000 : 2600, () => { if (this.info === mine) this.closeInfo(); });
    }
    // ---------- メニュー（⚙）：退出・音・チャット・カード自動 を1つのボタンにまとめる ----------
    setupOptions() {
      // 前の4つのボタンは使わない（中の処理だけ使う）
      [this.exitBtn, this.bgmBtn, this.chatBtn, this.autoBtn].forEach(b => b && b.setVisible(false).setPosition(-500, -500));
      const W0 = 140, H0 = 44;
      const c = this.add.container(0, 0).setDepth(8);
      const g = this.add.graphics();
      const t = this.add.text(-W0 / 2 + 46, 0, 'オプション', TB(16, '#fff8f0', '#0a0614', 3)).setOrigin(0, 0.5);
      const dot = this.add.circle(W0 / 2 - 4, -H0 / 2 + 4, 7, 0xff4a4a).setStrokeStyle(2, 0xffffff).setVisible(false); // チャットが来た印
      c.add([g, t, dot]);
      this.optDraw = open => {
        g.clear();
        g.fillStyle(open ? 0x3a2a64 : 0x0c0818, 0.82); g.fillRoundedRect(-W0 / 2, -H0 / 2, W0, H0, 12);
        g.lineStyle(2.5, open ? 0xffe7a0 : 0xffffff, 0.95); g.strokeRoundedRect(-W0 / 2, -H0 / 2, W0, H0, 12);
        Ico.gear(g, -W0 / 2 + 24, 0, 14, 0xffe7a0);
      };
      this.optDraw(false);
      c.setSize(W0, H0).setInteractive({ useHandCursor: true });
      c.on('pointerdown', () => { Sfx.play('click'); this.toggleOptions(); });
      this.optBtn = c; this.optDot = dot; this.optW = W0; this.optH = H0; this.optPanel = null;
    }
    // ⚙オプション → 押すと、その場で横に [◀][退出][音][チャット][カード自動] が並ぶ。◀ でオプションだけに戻る
    toggleOptions(open) {
      if (open === undefined) open = !this.optPanel;
      if (this.optPanel) { this.optPanel.forEach(o => o.destroy()); this.optPanel = null; }
      this.optBtn.setVisible(!open);
      this.optRow = null;
      if (!open) return;
      if (this.autoPanel) this.toggleAutoPanel();
      this.optDot.setVisible(false);
      const L = this.L, s = this.optBtn.scaleX || 1;
      const volWord = v => (v >= 1 ? '大きい' : v > 0 ? '小さい' : '消音');
      const autoCol = () => (this.autoCard ? AUTO_COL[this.autoPri] || 0x3cb85a : 0x8a8a96);
      const autoWord = () => (this.autoCard ? AUTO_MODES.find(m => m.t === this.autoPri).s.replace(/^\S+\s/, '') : 'OFF');
      const later = fn => () => this.time.delayedCall(0, fn); // 押したボタンを消すのは、押した処理が終わってから
      const items = [
        { arrow: true, fn: later(() => this.toggleOptions(false)) },
        { title: '退出', sub: 'ロビーへ', col: 0xff7a6a, icon: (g, z) => Ico.door(g, 0, 0, z), fn: later(() => this.exit()) },
        { title: 'BGM', sub: volWord(Bgm.vol), col: 0x6ab6ff, icon: (g, z) => Ico.speaker(g, 0, 0, z, Bgm.vol),
          fn: ref => { Bgm.toggle(); ref.sub.setText(volWord(Bgm.vol)); ref.ig.clear(); Ico.speaker(ref.ig, 0, 0, ref.z, Bgm.vol); } },
        { title: '効果音', sub: volWord(Sfx.vol), col: 0x8ad0ff, icon: (g, z) => Ico.speaker(g, 0, 0, z, Sfx.vol),
          fn: ref => { Sfx.toggleVol(); ref.sub.setText(volWord(Sfx.vol)); ref.ig.clear(); Ico.speaker(ref.ig, 0, 0, ref.z, Sfx.vol); Sfx.play('click'); } },
        this.chatAvail ? { title: 'チャット', sub: '話す', col: 0x6ae0a0, icon: (g, z) => Ico.bubble(g, 0, 0, z), fn: later(() => this.openChat()) } : null,
        { title: 'カード自動', sub: autoWord(), col: autoCol(), icon: (g, z) => Ico.cards(g, 0, 0, z, this.autoCard, autoCol()), fn: later(() => this.toggleAutoPanel()) },
      ].filter(Boolean);
      const bh = this.optH * s, gap = 6 * s, aw = 44 * s, tw = 104 * s;
      const ob = this.optBtn.getBounds();
      const x0 = ob.x, y = ob.centerY;
      // 横1列に入るときは横に。入らないとき（全画面でない小さい画面など）は、◀の下に縦1列に並べる
      const maxX = (this.helpPos ? this.helpPos.x - this.helpPos.r : L.w) - 10;
      const rowW = aw + (items.length - 1) * (tw + gap);
      const down = x0 + rowW > maxX;
      let x = x0;
      const objs = [];
      items.forEach((it, k) => {
        const w = it.arrow ? aw : tw;
        let cx, cy;
        // たて並び：ふつうは下へ。ボタンが画面の下にあるとき（縦長の画面）は上へ
        if (down) { cx = x0 + (it.arrow ? aw : tw) / 2; cy = y + (L.portrait ? -1 : 1) * k * (bh + gap); }
        else { cx = x + w / 2; cy = y; }
        const c = this.add.container(cx, cy).setDepth(9);
        const g = this.add.graphics();
        const col = it.arrow ? 0xffe7a0 : it.col;
        const bg = hl => {
          g.clear();
          g.fillStyle(hl ? 0x2c2250 : 0x0c0818, 0.85); g.fillRoundedRect(-w / 2, -bh / 2, w, bh, 12 * s);
          g.lineStyle(2.5 * s, col, 1); g.strokeRoundedRect(-w / 2, -bh / 2, w, bh, 12 * s);
        };
        bg(false);
        c.add(g);
        const ref = {};
        if (it.arrow) {
          // ◀（もどる）：たて並びのときは ▲（上にしまう）
          const ar = this.add.graphics();
          ar.fillStyle(0xffe7a0, 1);
          if (down && L.portrait) ar.fillTriangle(0, 9 * s, -11 * s, -7 * s, 11 * s, -7 * s);
          else if (down) ar.fillTriangle(0, -9 * s, -11 * s, 7 * s, 11 * s, 7 * s);
          else ar.fillTriangle(-9 * s, 0, 7 * s, -11 * s, 7 * s, 11 * s);
          c.add(ar);
        } else {
          const z = bh * 0.62;
          const ig = this.add.graphics().setPosition(-w / 2 + 6 * s + z / 2, 0);
          it.icon(ig, z);
          const tx = -w / 2 + 12 * s + z;
          const t1 = this.add.text(tx, -bh * 0.17, it.title, TB(Math.round(13.5 * s), '#ffffff', '#0a0614', 3)).setOrigin(0, 0.5);
          const sub = this.add.text(tx, bh * 0.22, it.sub, TR(Math.round(11.5 * s), hex(it.col), '#0a0614', 3)).setOrigin(0, 0.5);
          if (t1.width > w - (tx + w / 2) - 4) t1.setScale((w - (tx + w / 2) - 4) / t1.width);
          if (sub.width > w - (tx + w / 2) - 4) sub.setScale((w - (tx + w / 2) - 4) / sub.width);
          c.add([ig, t1, sub]);
          Object.assign(ref, { sub, ig, z });
        }
        c.setSize(w, bh).setInteractive({ useHandCursor: true });
        c.on('pointerover', () => bg(true)); c.on('pointerout', () => bg(false));
        c.on('pointerdown', () => { Sfx.play('click'); it.fn(ref); });
        objs.push(c);
        x += w + gap;
      });
      this.optPanel = objs;
      const bs = objs.map(o => o.getBounds());
      this.optRow = { right: Math.max(...bs.map(b => b.right)), bottom: Math.max(...bs.map(b => b.bottom)) };
    }

    // ---------- 遊び方（実際の画面の上で、指さしながら10秒くらい） ----------
    startTutorial() {
      if (this.tut || !this.L || !this.dashPos) return;
      const L = this.L, touch = L.touch || L.phone || L.portrait;
      const dp = this.dashPos, sb = this.skBtn, ab = this.optBtn.getBounds();
      const steps = [
        { x: L.w * (touch ? 0.3 : 0.5), y: L.h * 0.62, r: 0, drag: true,
          text: touch ? '画面のどこでも、指でドラッグすると移動！' : 'WASD／矢印キーで移動！（マウスでドラッグでもOK）' },
        { x: L.w / 2, y: L.h / 2, r: 46, text: '攻撃とスキルは自動！ 敵に近づくだけでOK' },
        { x: dp.cx, y: dp.cy, r: dp.R + 8, text: touch ? 'おしているあいだダッシュ！ 輪はスタミナ' : 'Shift／Space でダッシュ！ 輪はスタミナ' },
      ];
      if (sb) steps.push({ x: sb.cx, y: sb.cy, r: sb.r + 8, text: touch ? 'タップで、キャラとスキルの説明' : 'マウスを乗せると、キャラとスキルの説明' });
      steps.push({ x: ab.centerX, y: ab.centerY, r: Math.max(ab.width, ab.height) / 2 + 6, text: 'オプション：退出・音・カードの自動えらび' });
      const D = 200, objs = [];
      const dim = this.add.graphics().setDepth(D);
      const ring = this.add.graphics().setDepth(D + 1);
      const hand = this.add.text(0, 0, '👆', { fontSize: '40px' }).setOrigin(0.3, 0).setDepth(D + 3);
      const bw = Math.min(460, L.w - 40);
      const box = this.add.graphics().setDepth(D + 2);
      const txt = this.add.text(0, 0, '', TB(L.compact ? 17 : 20, '#fff8ea', '#0a0614', 4, { align: 'center', wordWrap: { width: bw - 30, useAdvancedWrap: true } })).setOrigin(0.5).setDepth(D + 3);
      const dots = this.add.text(0, 0, '', TR(13, '#d8ccf0', '#0a0614', 3)).setOrigin(0.5).setDepth(D + 3);
      const skip = button(this, L.w / 2, L.h - 28, 120, 38, 'スキップ ▶▶', () => end(), { size: 15 }).setDepth(D + 4);
      const zone = this.add.zone(0, 0, L.w, L.h).setOrigin(0).setInteractive().setDepth(D);
      objs.push(dim, ring, hand, box, txt, dots, skip, zone);
      let i = -1, timer = null, tw = [];
      const show = k => {
        i = k;
        if (i >= steps.length) { end(); return; }
        const st = steps[i];
        tw.forEach(t => t.remove()); tw = [];
        dim.clear(); dim.fillStyle(0x05030c, 0.5); dim.fillRect(0, 0, L.w, L.h);
        ring.clear();
        if (st.r) {
          ring.lineStyle(5, 0xffe07a, 1); ring.strokeCircle(st.x, st.y, st.r);
          ring.lineStyle(12, 0xffe07a, 0.25); ring.strokeCircle(st.x, st.y, st.r + 6);
          ring.setAlpha(1);
          tw.push(this.tweens.add({ targets: ring, alpha: 0.45, duration: 450, yoyo: true, repeat: -1 }));
        }
        // 指：ドラッグは左右に動かす、ボタンはトントンと押す
        hand.setPosition(st.x, st.y + (st.r ? st.r * 0.2 : 0)).setAlpha(1);
        if (st.drag) tw.push(this.tweens.add({ targets: hand, x: st.x + 120, y: st.y - 40, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.inOut' }));
        else tw.push(this.tweens.add({ targets: hand, y: hand.y + 10, duration: 260, yoyo: true, repeat: -1 }));
        // 説明：指している所と重ならないよう、上半分なら下に、下半分なら上に
        txt.setText(st.text);
        const bh = txt.height + 24;
        const by = st.y < L.h / 2 ? Math.min(L.h - bh - 50, st.y + (st.r || 30) + 60) : Math.max(10, st.y - (st.r || 30) - bh - 24);
        const bx = Phaser.Math.Clamp(st.x - bw / 2, 10, L.w - bw - 10);
        box.clear(); box.fillStyle(0x140e24, 0.94); box.fillRoundedRect(bx, by, bw, bh, 14);
        box.lineStyle(3, 0xffe07a, 1); box.strokeRoundedRect(bx, by, bw, bh, 14);
        txt.setPosition(bx + bw / 2, by + bh / 2);
        dots.setText(steps.map((s, j) => (j === i ? '●' : '○')).join(' ') + '　タップで次へ').setPosition(bx + bw / 2, by + bh + 12);
        if (timer) timer.remove();
        timer = this.time.delayedCall(2300, () => show(i + 1));
      };
      const end = () => {
        if (!this.tut) return;
        if (timer) timer.remove();
        tw.forEach(t => t.remove());
        objs.forEach(o => o.destroy());
        this.tut = null;
        try { localStorage.setItem('nakama_tut', '1'); } catch (e) { /* noop */ }
      };
      zone.on('pointerdown', () => show(i + 1));
      this.tut = { end };
      this.closeInfo();
      show(0);
    }
    closeInfo() {
      if (this.info) this.info.forEach(o => o.destroy());
      this.info = null;
    }

    // ゲームっぽいパネル：暗いガラス＋金のフチ
    panelG(g, x, y, w, h, accent) {
      const r = 12;
      g.fillStyle(0x000000, 0.35); g.fillRoundedRect(x + 2, y + 5, w, h, r);
      g.fillStyle(0x161c30, 0.86); g.fillRoundedRect(x, y, w, h, r);
      g.fillStyle(0x34406a, 0.55); g.fillRoundedRect(x + 3, y + 3, w - 6, Math.min(h * 0.42, 30), { tl: r - 2, tr: r - 2, bl: 4, br: 4 });
      g.lineStyle(3, accent || 0xf0c35a, 1); g.strokeRoundedRect(x, y, w, h, r);
      g.lineStyle(1.2, 0xfff3c0, 0.35); g.strokeRoundedRect(x + 4, y + 4, w - 8, h - 8, r - 4);
      if (w > 60 && h > 40) UI.cornerGems(g, x + 1, y + 1, w - 2, h - 2, 4); // 角の◆（ロビーの枠とおそろい）
    }
    bar(g, x, y, w, h, v, col, back) {
      v = Phaser.Math.Clamp(v || 0, 0, 1);
      g.fillStyle(back || 0x0b0f1c, 0.95); g.fillRoundedRect(x, y, w, h, h / 2);
      if (v > 0) {
        const fw = Math.max(h, w * v);
        g.fillStyle(Phaser.Display.Color.ValueToColor(col).darken(25).color, 1); g.fillRoundedRect(x, y, fw, h, h / 2);
        g.fillStyle(col, 1); g.fillRoundedRect(x, y, fw, h * 0.7, { tl: h / 2, tr: h / 2, bl: h * 0.2, br: h * 0.2 });
        g.fillStyle(0xffffff, 0.45); g.fillRoundedRect(x + 4, y + 2, Math.max(0, fw - 8), h * 0.25, h * 0.12);
      }
      g.lineStyle(2, 0xf0c35a, 0.9); g.strokeRoundedRect(x, y, w, h, h / 2);
    }

    // レーダー：自分のまわりを拡大。敵（モンスター・他プレイヤー）を大きくはっきり表示
    drawMinimap(s, me) {
      const L = this.L, g = this.mg, S = L.mm;
      const x0 = L.mmX, y0 = L.mmY;
      const RANGE = 6400; // 前より広く（まわり約3200まで）
      const k = S / RANGE;
      const meX = this.gs.local ? this.gs.local.x : me.x, meY = this.gs.local ? this.gs.local.y : me.y;
      const cx = x0 + S / 2, cy = y0 + S / 2;
      const toR = (x, y) => [cx + (x - meX) * k, cy + (y - meY) * k];
      const inside = (px, py, m) => px > x0 + m && px < x0 + S - m && py > y0 + m && py < y0 + S - m;
      g.clear();
      g.fillStyle(0x000000, 0.35); g.fillRoundedRect(x0 + 2, y0 + 5, S, S, 10);
      g.fillStyle(0x0f2418, 0.85); g.fillRoundedRect(x0, y0, S, S, 10);
      g.lineStyle(1, 0x7cff9a, 0.18);
      g.strokeCircle(cx, cy, S * 0.22); g.strokeCircle(cx, cy, S * 0.44);
      g.lineBetween(cx, y0 + 6, cx, y0 + S - 6); g.lineBetween(x0 + 6, cy, x0 + S - 6, cy);
      // マップの外周
      const [ex0, ey0] = toR(GD.EDGE, GD.EDGE), [ex1, ey1] = toR(GD.WORLD.w - GD.EDGE, GD.WORLD.h - GD.EDGE);
      g.lineStyle(3, 0x4caf50, 0.8);
      const cl = (v, a, b) => Math.max(a, Math.min(b, v));
      if (ex0 > x0 && ex0 < x0 + S) g.lineBetween(ex0, cl(ey0, y0, y0 + S), ex0, cl(ey1, y0, y0 + S));
      if (ex1 > x0 && ex1 < x0 + S) g.lineBetween(ex1, cl(ey0, y0, y0 + S), ex1, cl(ey1, y0, y0 + S));
      if (ey0 > y0 && ey0 < y0 + S) g.lineBetween(cl(ex0, x0, x0 + S), ey0, cl(ex1, x0, x0 + S), ey0);
      if (ey1 > y0 && ey1 < y0 + S) g.lineBetween(cl(ex0, x0, x0 + S), ey1, cl(ex1, x0, x0 + S), ey1);
      // 敵モンスター（赤くはっきり）
      const blink = 0.75 + Math.sin(this.time.now / 160) * 0.25;
      const es = this.gs.esnaps.length ? this.gs.esnaps[this.gs.esnaps.length - 1].e : [];
      for (let i = 0; i < es.length; i += 4) {
        const [px, py] = toR(es[i + 2], es[i + 3]);
        if (!inside(px, py, 3)) continue;
        const ty = es[i + 1] & 63, el = es[i + 1] >= 64;
        if (ty === 7) { g.fillStyle(0xffd84f, 1); g.fillCircle(px, py, 3.5); continue; }
        const boss = ty === 4 || ty === 18 || ty === 21 || ty === 24 || ty === 25, big = boss || el;
        g.fillStyle(0x200000, 0.9); g.fillCircle(px, py, boss ? 7.5 : el ? 5 : 3.4);
        g.fillStyle(boss ? 0xff2a5a : el ? 0xc040ff : 0xff4a3a, big ? blink : 1); g.fillCircle(px, py, boss ? 6 : el ? 3.8 : 2.4);
      }
      // ヌシ（どこにいても。オレンジの大きな印。範囲外は端に）
      for (const n of this.gs.wb || []) {
        let [px, py] = toR(n[0], n[1]);
        if (!inside(px, py, 8)) { const dx = n[0] - meX, dy = n[1] - meY, t = (S / 2 - 9) / Math.max(Math.abs(dx), Math.abs(dy)); px = cx + dx * t; py = cy + dy * t; }
        g.fillStyle(0x200000, 0.9); g.fillCircle(px, py, 8.5);
        g.fillStyle(n[4] === 28 ? 0xff5a3a : 0xc070ff, blink); g.fillCircle(px, py, 7);
        g.lineStyle(2, 0xffe0a0, 0.9); g.strokeCircle(px, py, 9.5);
      }
      // 妖気の渦（紫の輪。範囲外は端に出す）
      for (const r of this.gs.rz || []) {
        let [px, py] = toR(r[0], r[1]);
        if (!inside(px, py, 8)) {
          const dx = r[0] - meX, dy = r[1] - meY, t = (S / 2 - 9) / Math.max(Math.abs(dx), Math.abs(dy));
          px = cx + dx * t; py = cy + dy * t;
        }
        g.fillStyle(0x7a2aff, 0.5); g.fillCircle(px, py, Math.max(6, r[2] * k));
        g.lineStyle(2.5, 0xe0b8ff, blink); g.strokeCircle(px, py, Math.max(7, r[2] * k));
      }
      // 遠くのボス・ゴールドスライム
      const fs = this.gs.lastF || [];
      for (let i = 0; i < fs.length; i += 3) {
        const [px, py] = toR(fs[i + 1], fs[i + 2]);
        if (!inside(px, py, 4)) continue;
        if (fs[i] === 7) { g.fillStyle(0xffd84f, 1); g.fillCircle(px, py, 3.5); }
        else { g.fillStyle(0x200000, 0.9); g.fillCircle(px, py, 7.5); g.fillStyle(0xff2a5a, blink); g.fillCircle(px, py, 6); }
      }
      // 他のプレイヤー（レベルで色分け：赤＝格上 / 黄＝同じくらい / 緑＝格下）。範囲外は端に矢印
      const myPow = me.lv + (me.ev ? 10 : 0);
      const others = [];
      for (const p of s.p) if (p.id !== me.id && p.a) others.push([p.x, p.y, p.lv + (p.ev ? 10 : 0), p.bn, p.b ? 0 : 1]);
      const nearIds = new Set(s.p.map(p => p.id));
      for (const q of this.gs.lastQ || []) if (!nearIds.has(q[0])) others.push([q[1], q[2], q[3], q[4], q[5]]);
      let bountyPos = null;
      for (const [ox, oy, opow, bn, hu] of others) {
        if (bn) bountyPos = [ox, oy];
        const col = opow > myPow + 1 ? 0xff3a3a : opow < myPow - 1 ? 0x5aff7a : 0xffd84f;
        let [px, py] = toR(ox, oy);
        if (inside(px, py, 5)) {
          if (hu) { // オンラインのプレイヤー：水色のふちで大きめ
            g.fillStyle(0x0a2a3a, 1); g.fillCircle(px, py, 8.4);
            g.fillStyle(0x3ad8ff, 1); g.fillCircle(px, py, 7.4);
            g.fillStyle(col, 1); g.fillCircle(px, py, 4.2);
          } else {
            g.fillStyle(0xffffff, 1); g.fillCircle(px, py, 6);
            g.fillStyle(col, 1); g.fillCircle(px, py, 4.6);
          }
          if (bn) { g.lineStyle(2, 0xffd84f, blink); g.strokeCircle(px, py, 9); } // 賞金首
        } else {
          const dx = ox - meX, dy = oy - meY;
          const t = (S / 2 - 7) / Math.max(Math.abs(dx), Math.abs(dy));
          px = cx + dx * t; py = cy + dy * t;
          const a = Math.atan2(dy, dx);
          g.fillStyle(hu ? 0x3ad8ff : col, 0.95);
          g.fillTriangle(px + Math.cos(a) * 6, py + Math.sin(a) * 6, px + Math.cos(a + 2.4) * 5, py + Math.sin(a + 2.4) * 5, px + Math.cos(a - 2.4) * 5, py + Math.sin(a - 2.4) * 5);
        }
      }
      // 大妖（どこにいても表示。範囲外は紫の矢印）
      const bb = this.gs.bb;
      if (bb) {
        let [px, py] = toR(bb[0], bb[1]);
        if (inside(px, py, 9)) {
          g.fillStyle(0x10001a, 0.9); g.fillCircle(px, py, 10);
          g.fillStyle(0xa050ff, blink); g.fillCircle(px, py, 8);
          g.lineStyle(2, 0xe8d0ff, blink); g.strokeCircle(px, py, 12);
        } else {
          const dx = bb[0] - meX, dy = bb[1] - meY;
          const t = (S / 2 - 9) / Math.max(Math.abs(dx), Math.abs(dy));
          px = cx + dx * t; py = cy + dy * t;
          const a = Math.atan2(dy, dx);
          g.fillStyle(0xb070ff, 1);
          g.fillTriangle(px + Math.cos(a) * 9, py + Math.sin(a) * 9, px + Math.cos(a + 2.4) * 7, py + Math.sin(a + 2.4) * 7, px + Math.cos(a - 2.4) * 7, py + Math.sin(a - 2.4) * 7);
        }
      }
      g.fillStyle(0xffffff, 1); g.fillCircle(cx, cy, 5);
      g.lineStyle(2, 0x2a6aff, 1); g.strokeCircle(cx, cy, 5);
      // 右下に世界全体の中での自分の位置（小さな全体図）
      const ws = Math.round(S * 0.3), wx = x0 + S - ws - 5, wy = y0 + S - ws - 5;
      g.fillStyle(0x000000, 0.6); g.fillRect(wx, wy, ws, ws);
      g.lineStyle(1, 0x7cff9a, 0.7); g.strokeRect(wx, wy, ws, ws);
      const vw = RANGE / GD.WORLD.w * ws, vh = RANGE / GD.WORLD.h * ws;
      const mx = wx + meX / GD.WORLD.w * ws, my = wy + meY / GD.WORLD.h * ws;
      g.lineStyle(1, 0xffffff, 0.5); g.strokeRect(mx - vw / 2, my - vh / 2, vw, vh);
      g.fillStyle(0xffffff, 1); g.fillCircle(mx, my, 2.5);
      if (bb) { g.fillStyle(0xb070ff, blink); g.fillCircle(wx + bb[0] / GD.WORLD.w * ws, wy + bb[1] / GD.WORLD.h * ws, 3.5); }
      if (bountyPos) { g.fillStyle(0xffd84f, blink); g.fillCircle(wx + bountyPos[0] / GD.WORLD.w * ws, wy + bountyPos[1] / GD.WORLD.h * ws, 2.5); }
      g.lineStyle(3, 0xf0c35a, 1); g.strokeRoundedRect(x0, y0, S, S, 10);
    }

    // ---------- レベルアップカード ----------
    showCards(ch, sp) {
      this.hideCards();
      this.cardSeq = ch.s;
      const L = this.L, n = ch.o.length;
      // カードは小さめにして、あいだをあける
      const gap = L.compact ? 22 : 40;
      const cw = Math.min(L.compact ? 170 : 210, (L.w - 16 - (n - 1) * gap) / n), chh = L.compact ? 190 : 226;
      const total = n * cw + (n - 1) * gap;
      const cy = L.h * 0.5 + (L.compact ? 20 : 10);
      const objs = [];
      // 後ろのようすが見えるように、画面はほとんど暗くしない（カードも少し透ける）
      const dim = this.add.rectangle(0, 0, L.w, L.h, 0x0d1020, 0.12).setOrigin(0).setDepth(39);
      const title = this.add.text(L.w / 2, cy - chh / 2 - 62, 'レベルアップ！ 能力をのばそう', TR(L.compact ? 21 : 28, '#ffe07a', '#3a1a08', 7)).setOrigin(0.5).setDepth(41);
      const hint = this.add.text(L.w / 2, cy + chh / 2 + 30, L.compact ? 'タップで決定' : '← → でえらぶ　Enter で決定　（1・2・3 キーでもOK）', TR(L.compact ? 15 : 17, '#fff', '#2a1a10', 5)).setOrigin(0.5).setDepth(41);
      const timer = this.add.text(L.w / 2, cy + chh / 2 + 56, '', TR(14, '#ffe7c0', '#2a1a10', 4)).setOrigin(0.5).setDepth(41);
      const arrow = this.add.text(0, 0, '▼', TO(24, '#ffe07a', '#7a4a1e', 5)).setOrigin(0.5).setDepth(42);
      this.tweens.add({ targets: arrow, scaleY: 0.8, duration: 300, yoyo: true, repeat: -1 });
      objs.push(dim, title, hint, timer, arrow);
      const cards = [];
      ch.o.forEach((key, i) => {
        const up = GD.upgradeText(key, sp);
        const x = L.w / 2 - total / 2 + cw / 2 + i * (cw + gap);
        const c = this.add.container(x, cy).setDepth(40);
        const g = this.add.graphics();
        const col = UP_COLOR[key] || 0x3a8ae8;
        const dark = Phaser.Display.Color.ValueToColor(col).darken(30).color;
        const fsz = L.compact ? 0.8 : 0.9;
        // 上半分：アイコンと名前 ／ 下半分：大きな数値＋説明（クリーム色の地に濃い文字）
        const iconY = -chh * 0.29, nameY = -chh * 0.075, descTop = nameY + 19 * fsz;
        const dsp = GD.SPECIES[sp];
        const fill = t => t.replace(/\{skill\}/g, dsp ? dsp.skill.name : 'スキル').replace(/\{trait\}/g, dsp ? dsp.trait.name : '特性');
        const [val, sub0] = UP_VAL[key] || ['', up.desc];
        const sub = fill(sub0);
        const tag = this.add.text(0, -chh / 2 + 15, UP_TAG[key] || '', TR(12 * fsz, '#fff', Tex.rgb(dark, -0.4), 3)).setOrigin(0.5);
        const icon = this.add.text(0, iconY, UP_ICON[key] || '★', T(32 * fsz)).setOrigin(0.5);
        const nm = this.add.text(0, nameY, up.name, TR(21 * fsz, '#ffffff', '#140a04', 6)).setOrigin(0.5);
        if (nm.width > cw - 16) nm.setScale((cw - 16) / nm.width);
        const boxTop = descTop + 2, boxBot = chh / 2 - 10;
        // 数値：プラスは赤、短くなる系（マイナス）は青、HPは緑
        const vcol = key === 'hp' || key === 'regen' ? '#12923a' : val[0] === '-' ? '#1a64d0' : '#d8281a';
        const vl = this.add.text(0, boxTop + 24 * fsz, val, TR(34 * fsz, vcol, '#ffffff', 6)).setOrigin(0.5);
        if (vl.width > cw - 24) vl.setScale((cw - 24) / vl.width);
        const subTop = boxTop + 46 * fsz;
        const ds = this.add.text(0, (subTop + boxBot) / 2, sub, TR(15.5 * fsz, '#2a1608', null, 0, { align: 'center', lineSpacing: 3, wordWrap: { width: cw - 26, useAdvancedWrap: true } })).setOrigin(0.5);
        if (ds.height > boxBot - subTop - 4) ds.setScale((boxBot - subTop - 4) / ds.height);
        const kh = this.add.text(cw / 2 - 10, chh / 2 - 6, String(i + 1), TR(14, '#ffd76a', '#1a1020', 4)).setOrigin(1, 1);
        // いま持っている枚数（数字を大きく）
        const have = (this.gs.myCards || {})[key] || 0;
        const hv = this.add.text(0, -chh / 2 - 12, have ? `いま ×${have}` : 'はじめて！', TR(17 * fsz, have ? '#ffe07a' : '#a8f0ff', '#140a04', 5)).setOrigin(0.5, 1);
        const zone = this.add.zone(0, 0, cw, chh).setInteractive({ useHandCursor: true });
        c.add([g, tag, icon, nm, vl, ds, kh, hv, zone]);
        const card = { c, g, cw, chh, x, y: cy };
        card.draw = sel => {
          g.clear();
          const hw = cw / 2, hh = chh / 2, R = 14;
          if (sel) {
            g.fillStyle(0xffe07a, 0.35); g.fillRoundedRect(-hw - 12, -hh - 12, cw + 24, chh + 24, R + 10);
            g.fillStyle(0xffe07a, 0.45); g.fillRoundedRect(-hw - 6, -hh - 6, cw + 12, chh + 12, R + 5);
          }
          g.fillStyle(0x000000, 0.45); g.fillRoundedRect(-hw + 3, -hh + 7, cw, chh, R);
          g.fillStyle(sel ? 0xffe27a : 0xd8a83a, 1); g.fillRoundedRect(-hw, -hh, cw, chh, R);
          g.fillStyle(0x7a5010, 1); g.fillRoundedRect(-hw + 3, -hh + 3, cw - 6, chh - 6, R - 2);
          g.fillStyle(dark, 1); g.fillRoundedRect(-hw + 5, -hh + 5, cw - 10, chh - 10, R - 4);
          g.fillStyle(col, 1); g.fillRoundedRect(-hw + 5, -hh + 5, cw - 10, chh * 0.55, { tl: R - 4, tr: R - 4, bl: 0, br: 0 });
          g.fillStyle(0xffffff, 0.16);
          g.fillTriangle(-hw + 5, -hh + 5, -hw + cw * 0.55, -hh + 5, -hw + 5, -hh + chh * 0.45);
          g.fillStyle(0x000000, 0.5); g.fillRect(-hw + 5, nameY - 17 * fsz, cw - 10, 34 * fsz);
          g.fillStyle(0xfff6dc, 1); g.fillRoundedRect(-hw + 9, descTop + 2, cw - 18, hh - descTop - 10, 8);
          g.fillStyle(0xffe6a8, 1); g.fillRoundedRect(-hw + 15, descTop + 7, cw - 30, 36 * fsz, 6); // 数値の帯
          g.fillStyle(0x7a5010, 1); g.fillCircle(0, iconY, 30 * fsz);
          g.fillStyle(0xfff6dc, 1); g.fillCircle(0, iconY, 27 * fsz);
          g.fillStyle(0xffffff, 0.8); g.fillEllipse(-6 * fsz, iconY - 10 * fsz, 20 * fsz, 8 * fsz);
          if (sel) { g.lineStyle(3, 0xfff6c0, 1); g.strokeRoundedRect(-hw, -hh, cw, chh, R); }
        };
        zone.on('pointerover', () => this.select(i));
        zone.on('pointerdown', () => { this.select(i); this.pick(i); });
        c.setScale(0.6).setAlpha(0);
        this.tweens.add({ targets: c, scale: 1, alpha: CARD_A, duration: 220, delay: i * 60, ease: 'Back.out' });
        objs.push(c);
        cards.push(card);
      });
      this.cards = { objs, timer, arrow, n, cards, sel: -1, born: this.time.now };
      this.select(0);
    }
    select(i, sound) {
      const cs = this.cards;
      if (!cs) return;
      i = (i + cs.n) % cs.n;
      if (i === cs.sel) return;
      cs.sel = i;
      cs.cards.forEach((cd, k) => {
        const on = k === i;
        cd.draw(on);
        cd.c.setDepth(on ? 41 : 40);
        this.tweens.killTweensOf(cd.c);
        this.tweens.add({ targets: cd.c, scale: on ? (this.L.compact ? 1.04 : 1.1) : (this.L.compact ? 0.96 : 0.93), alpha: on ? CARD_A_SEL : CARD_A, y: on && !this.L.compact ? cd.y - 12 : cd.y, duration: 140, ease: 'Quad.out' });
      });
      const sc = cs.cards[i];
      cs.arrow.setPosition(sc.x, sc.y - sc.chh / 2 - 32);
      if (sound) Sfx.play('click');
    }
    hideCards() {
      if (!this.cards) return;
      this.cards.cards.forEach(cd => this.tweens.killTweensOf(cd.c));
      this.cards.objs.forEach(o => o.destroy());
      this.cards = null;
    }
    // ---------- カードの自動選択：今の状態からいちばん良さそうなカードを選ぶ ----------
    bestCard(opts, me) {
      const have = this.gs.myCards || {}, sp = GD.SPECIES[me.sp] || {}, sk = (sp.skill || {}).id;
      const hpr = me.mhp ? Math.max(0, me.hp) / me.mhp : 1, lv = me.lv || 1;
      // 基本の点数（攻撃系を重く）と、同じカードを重ねたときの減り方
      const BASE = { dmg: 10, rate: 9, extra: 9.5, pierce: 6, skillPow: 7, skillCd: 7, area: 5, hp: 7, regen: 6, magnet: 4, bump: 2, trait: 6.5 };
      const DIM = { dmg: 0.1, rate: 0.25, extra: 0.35, pierce: 0.4, skillPow: 0.15, skillCd: 0.3, area: 0.4, hp: 0.12, regen: 0.15, magnet: 0.9, bump: 0.3, trait: 0.25 };
      const score = k => {
        let v = (BASE[k] || 3) / (1 + (DIM[k] || 0.2) * (have[k] || 0));
        if (k === 'hp') v *= 1 + 1.8 * (1 - hpr);            // HPが減っているほどタフネス（全回復つき）
        if (k === 'regen') v *= 1 + 0.8 * (1 - hpr);
        if (lv < 10 && (k === 'extra' || k === 'rate')) v += 2; // 序盤は手数を増やす
        if (lv < 10 && k === 'magnet' && !have.magnet) v += 2;  // 序盤は経験値を集めやすく
        if ((sk === 'heal' || sk === 'shell' || sk === 'bless') && k === 'skillCd') v += 2; // 回復・バリア系はスキル連発
        if ((sk === 'nova' || sk === 'roar' || sk === 'venom' || sk === 'moon') && (k === 'area' || k === 'skillPow')) v += 1.5; // 範囲スキル
        return v;
      };
      let best = 0, bs = -1;
      const pri = this.autoPri; // えらんだ色のカードがあれば、その中でいちばん良いもの
      opts.forEach((k, i) => { const v = score(k) + (pri && UP_TAG[k] === pri ? 100 : 0); if (v > bs) { bs = v; best = i; } });
      return best;
    }
    autoPick() {
      if (!this.cards || !this.lastCh || this.autoT) return;
      const seq = this.cardSeq, i = this.bestCard(this.lastCh.o, this.lastMe || {});
      this.select(i);
      // 少し見せてから決定（何を選んだか分かるように）
      this.autoT = this.time.delayedCall(750, () => { this.autoT = null; if (this.cards && this.cardSeq === seq && this.autoCard) this.pick(i); });
    }
    pick(i) {
      if (!this.cards || i < 0 || i >= this.cards.n) return;
      if (this.time.now - this.cards.born < 250) return; // 出た瞬間の押し間違い防止
      this.gs.session.choose(this.cardSeq, i);
      this.chosen = this.cardSeq;
      const cd = this.cards.cards[i];
      // 選んだカードだけ残して、キラキラさせながら飛ばす
      this.cards.objs = this.cards.objs.filter(o => o !== cd.c);
      this.hideCards();
      const c = cd.c;
      this.tweens.killTweensOf(c);
      c.setDepth(46);
      cd.draw(true);
      const stamp = this.add.text(0, 0, 'GET!', TO(34, '#ff5a5a', '#fff', 6)).setOrigin(0.5).setAngle(-12).setScale(3).setAlpha(0);
      c.add(stamp);
      this.tweens.add({ targets: stamp, scale: 1, alpha: 1, duration: 200, ease: 'Back.out' });
      this.tweens.add({ targets: c, scale: 1.25, duration: 180, ease: 'Back.out' });
      this.tweens.add({
        targets: c, x: this.L.hud.x + 34, y: this.L.hud.y + 35, scale: 0.15, angle: 360, alpha: 0.2,
        delay: 450, duration: 450, ease: 'Cubic.in', onComplete: () => { c.destroy(); FX.stars(this, this.L.hud.x + 34, this.L.hud.y + 35, 14); },
      });
      FX.confetti(this, cd.x, cd.y, 60);
      FX.stars(this, cd.x, cd.y, 16);
      Sfx.play('card');
    }

    // ---------- 演出 ----------
    flashFx(color, a) { FX.flash(this, color, a); }
    stampFx(text, color) { if (this.ready) { FX.stamp(this, text, color, this.L.h * 0.32, this.L.compact ? 40 : 56); FX.screenConfetti(this, 60); } }

    addCombo() {
      if (!this.ready) return;
      this.combo++;
      this.comboT = 2.4;
      const n = this.combo;
      if (n < 3) return;
      const L = this.L;
      const tier = n >= 100 ? '#ff7ad9' : n >= 50 ? '#ff8a4a' : n >= 25 ? '#ffd84f' : n >= 10 ? '#a8ff90' : '#ffffff';
      const x = L.w - 16, y = L.portrait ? L.h * 0.55 : L.phone ? L.h * 0.36 : L.h * 0.5;
      this.comboText.setText(`${n}`).setColor(tier).setPosition(x, y).setAlpha(1).setFontSize(Math.min(64, 28 + n * 0.3));
      this.comboSub.setPosition(x, y + 30).setAlpha(1);
      this.tweens.killTweensOf(this.comboText);
      this.comboText.setScale(1.6);
      this.tweens.add({ targets: this.comboText, scale: 1, duration: 140, ease: 'Back.out' });
      const ms = { 10: 'ナイス！', 25: 'すごい！', 50: 'ヤバい！！', 100: '神！！！', 200: '伝説！！！', 300: '無双！！！！' }[n];
      if (ms) {
        FX.stamp(this, `${n} COMBO ${ms}`, tier, L.h * 0.3, L.compact ? 32 : 48);
        FX.flash(this, 0xffffff, 0.35, 250);
        Sfx.play('milestone');
        if (n >= 50) FX.screenConfetti(this, 100);
      }
    }
    tickCombo() {
      if (this.comboT <= 0) return;
      this.comboT -= this.game.loop.delta / 1000;
      if (this.comboT <= 0) {
        this.combo = 0;
        this.tweens.add({ targets: [this.comboText, this.comboSub], alpha: 0, duration: 300 });
      }
    }

    levelUpFx(lv) {
      if (!this.ready) return;
      FX.flash(this, 0xfff6c0, 0.55, 300);
      if (!this.cards) this.cardsHoldUntil = this.time.now + 850; // 演出を見せてからカードを出す
      FX.stamp(this, 'LEVEL UP!', '#ffe07a', this.L.h * 0.17, this.L.compact ? 40 : 56);
      const t = this.add.text(this.L.w / 2, this.L.h * 0.17 + 46, `Lv ${lv - 1} → Lv ${lv}`, TO(22, '#fff', '#3a2a20', 5)).setOrigin(0.5).setDepth(82).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, y: t.y - 6, duration: 200, delay: 150 });
      this.tweens.add({ targets: t, alpha: 0, delay: 1300, duration: 300, onComplete: () => t.destroy() });
      FX.screenConfetti(this, 60);
      this.tweens.add({ targets: this.lvText, scale: { from: 2, to: 1 }, duration: 400, ease: 'Back.out' });
    }

    evolveFx(sp) {
      if (!this.ready) return;
      const def = GD.SPECIES[sp], L = this.L;
      FX.spotlight(this, 2600);
      const cx = L.w / 2, cy = L.h * 0.45;
      const rays = this.add.image(cx, cy, 'fx_rays').setTint(def.color).setBlendMode('ADD').setDepth(75).setScale(0.2).setAlpha(0);
      this.tweens.add({ targets: rays, scale: Math.max(L.w, L.h) / 400, alpha: 0.9, duration: 700 });
      this.tweens.add({ targets: rays, angle: 180, duration: 2600 });
      const pre = this.add.image(cx, cy, 'cr_' + sp).setDepth(76);
      const h0 = Math.min(180, L.h * 0.25);
      pre.setScale(h0 / pre.height);
      this.tweens.add({ targets: pre, scale: pre.scale * 1.15, duration: 120, yoyo: true, repeat: 3 });
      this.time.delayedCall(300, () => pre.setTintFill(0xffffff));
      this.time.delayedCall(900, () => {
        FX.flash(this, 0xffffff, 0.95, 500);
        pre.destroy();
        const evo = this.add.image(cx, cy, 'cr_' + sp + '_e').setDepth(76);
        const h1 = Math.min(240, L.h * 0.32);
        evo.setScale(0.2);
        this.tweens.add({ targets: evo, scale: h1 / evo.height, duration: 500, ease: 'Back.out' });
        FX.stamp(this, '進化！', '#ffe07a', cy - h1 / 2 - 30, L.compact ? 48 : 64);
        const nm = this.add.text(cx, cy + h1 / 2 + 28, `${def.name} → ${def.evoName}`, TO(L.compact ? 20 : 26, '#fff8ea', '#3a2a20', 6)).setOrigin(0.5).setDepth(82);
        const sk = this.add.text(cx, cy + h1 / 2 + 58, `攻撃も体当たりも2倍！ スキル【${def.skill.name}】も強化！`, TO(L.compact ? 13 : 16, '#ffe07a', '#3a2a20', 4)).setOrigin(0.5).setDepth(82);
        FX.screenConfetti(this, 180);
        FX.stars(this, cx, cy, 30);
        this.time.delayedCall(1700, () => {
          this.tweens.add({ targets: [evo, nm, sk, rays], alpha: 0, duration: 400, onComplete: () => { evo.destroy(); nm.destroy(); sk.destroy(); rays.destroy(); } });
        });
      });
    }

    banner(msg, color) {
      if (!this.ready) return;
      if (this.bannerText) this.bannerText.destroy();
      const t = this.add.text(this.L.w / 2, this.L.h * 0.3, msg, Object.assign(TB(this.L.compact ? 26 : 38, color || '#fff', '#2a160a', 8), { shadow: undefined })).setOrigin(0.5).setDepth(36).setScale(0.3);
      if (t.width > this.L.w - 20) t.setFontSize(Math.floor((this.L.compact ? 26 : 38) * (this.L.w - 20) / t.width));
      this.bannerText = t;
      this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.out' });
      this.tweens.add({ targets: t, alpha: 0, y: t.y - 30, delay: 1300, duration: 500, onComplete: () => { t.destroy(); if (this.bannerText === t) this.bannerText = null; } });
    }
    hurtFlash() {
      if (!this.ready) return;
      this.hurt.setFillStyle(0xff3030, 0.22);
      this.tweens.add({ targets: this.hurt, fillAlpha: 0, duration: 250 });
    }

    exit() {
      this.gs.leaving = true;
      this.gs.session.leave();
      this.scene.stop('Result');
      this.scene.stop('Game');
      this.scene.start('Title');
    }
  }

  window.UIScene = UIScene;
})();
