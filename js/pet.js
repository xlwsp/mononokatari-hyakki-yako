// ペット：モノノカタリガチャ（サイトのショップ。チップで引く）で手に入れたカード・ボスを、1匹だけ連れていける。
// 持ち物はサイトの mk_coll（同じサイトの中なので読める）。選んだペットは nakama_pet に覚える。
// mononokatari.com 以外（GitHub のページなど）で遊ぶと持ち物が読めないので、ペットはなし。
(function () {
  'use strict';
  const CARD_NAME = { hakua: 'ハクア', uroko: 'ウロコ', sinonome: 'シノノメ', kohaku: 'コハク', kuroro: 'クロロ', rangyo: 'ランギョ', suzune: 'スズネ',
    kodama: 'コダマ', tomosibi: 'トモシビ', gekomaru: 'ゲコマル', komori: 'コモリ', maimai: 'マイマイ', nejimaru: 'ネジマル', kami: 'ミコト' };
  const TEX_ID = { tomosibi: 'toosibi' }; // サイトとゲームで名前の書き方がちがうもの
  function coll() { try { return JSON.parse(localStorage.getItem('mk_coll')) || {}; } catch (e) { return {}; } }
  function owned() {
    const c = coll(), out = [];
    Object.keys((c.b) || {}).forEach(k => { if (GD.PET_BOSS[k] && c.b[k] > 0) out.push('boss_' + k); });
    if (c.c && c.c.kami) out.push('kami');
    Object.keys(c.c || {}).filter(k => k.endsWith('_e') && c.c[k] > 0 && GD.petDef(k)).forEach(k => out.push(k));
    Object.keys(c.c || {}).filter(k => !k.endsWith('_e') && k !== 'kami' && c.c[k] > 0 && GD.petDef(k)).forEach(k => out.push(k));
    return out;
  }
  function name(k) {
    if (!k) return 'なし';
    if (k.startsWith('boss_')) { const b = GD.PET_BOSS[k.slice(5)]; return b ? b.name : k; }
    const b = k.replace(/_e$/, '');
    return (CARD_NAME[b] || b) + (k.endsWith('_e') ? '（キラ）' : '');
  }
  // 段階：0 ふつう / 1 キラ / 2 神 / 3 ボス
  function rank(k) { return !k ? -1 : k.startsWith('boss_') ? 3 : k === 'kami' ? 2 : k.endsWith('_e') ? 1 : 0; }
  function desc(k) {
    const d = GD.petDef(k);
    if (!d) return '';
    if (d.boss) return `必殺技「${d.sk[0]}」${d.sk[1]}秒ごと／${d.trait}`;
    return ['いっしょに弾を撃ってくれる', '弾2発＋つらぬく', '弾3発＋攻撃と守りが少しアップ'][rank(k)];
  }
  // ゲームの絵の名前（ボスは assets/pet_*.webp を、ほかはキャラの全身の絵を使う）
  function tex(k) {
    if (k.startsWith('boss_')) return 'pet_' + k.slice(5);
    const b = k.replace(/_e$/, '');
    return 'cr_' + (TEX_ID[b] || b) + (k.endsWith('_e') ? '_e' : '');
  }
  function current() {
    let k = null;
    try { k = localStorage.getItem('nakama_pet'); } catch (e) { /* noop */ }
    return k && owned().includes(k) ? k : null;
  }
  function set(k) { try { if (k) localStorage.setItem('nakama_pet', k); else localStorage.removeItem('nakama_pet'); } catch (e) { /* noop */ } }
  window.Pet = { owned, name, rank, desc, tex, current, set };
})();
