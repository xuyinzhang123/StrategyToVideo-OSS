'use strict';
// tools/check_presets_and_hints.cjs
// 预设策略卡 + 适配诊断的离线门禁（不联网、不建任务、不渲染）。
//
//   节点 1：每张预设卡的 text 都能被离线解析器解析成可执行草案，且规则串非空。
//   节点 2：预设卡只给中文描述，不含 params / templateId 旁路字段（不得绕过确认门禁）。
//   节点 3：适配诊断纯函数各分支输出正确，且字段缺失时不臆造 HOLD 次数。
//   节点 4：/api/presets 只读、清单与模块同源（通过 listPresets 比对）。
//
//   node tools/check_presets_and_hints.cjs

const assert = require('node:assert');
const presets = require('../web/src/presetCards.cjs');
const { buildFitHints, HINT_SCHEMA } = require('../web/src/fitHints.cjs');
const { parseStrategyText } = require('../engine_next/strategy_nl.cjs');

let pass = 0;
const fails = [];
function check(name, fn) {
  try { fn(); pass += 1; console.log('  ok  ' + name); }
  catch (e) { fails.push(name + ' → ' + e.message); console.log('  FAIL ' + name + ' → ' + e.message); }
}

console.log('=== 1) 预设卡全部可执行 ===');
const v = presets.validatePresets();
check('validatePresets.ok', () => assert.equal(v.ok, true, JSON.stringify(v.issues)));
check('预设数量 >= 5', () => assert.ok(v.count >= 5, 'count=' + v.count));
for (const p of presets.listPresets()) {
  check('预设[' + p.id + '] 可解析', () => {
    const d = parseStrategyText(p.text);
    assert.equal(d.executable, true, (d.issues || []).map(i => i.code).join(','));
    assert.ok(d.cardRequest && d.cardRequest.templateId, '缺 templateId');
    assert.ok(d.ruleText, '规则串为空');
  });
}

console.log('=== 2) 预设卡无参数旁路 ===');
for (const p of presets.listPresets()) {
  check('预设[' + p.id + '] 不含 params 旁路', () => {
    assert.equal(p.params, undefined, '预设不得直接携带 params');
    assert.equal(p.templateId, undefined, '预设不得指定 templateId');
    assert.ok(typeof p.text === 'string' && p.text.length > 0, 'text 必填');
  });
}

console.log('=== 3) 适配诊断各分支 ===');
check('0 笔交易 → warn', () => {
  const h = buildFitHints({ trades: 0, templateId: 'composition' }).hints;
  assert.ok(h.some(x => x.code === 'E_FIT_ZERO_TRADE' && x.level === 'warn'), JSON.stringify(h));
});
check('HOLD>0 → warn 且含次数', () => {
  const h = buildFitHints({ trades: 10, templateId: 'close_buy_open_sell',
    auction: { enabled: true, holdDays: 13, gapsEvaluated: 110, config: { holdIfGte: 0.005 } } }).hints;
  const t = h.find(x => x.code === 'E_FIT_AUCTION_HOLD');
  assert.ok(t && t.level === 'warn', JSON.stringify(h));
  assert.ok(t.text.includes('13 次 HOLD'), t.text);
  assert.ok(t.text.includes('0.50%'), t.text);
});
check('HOLD=0 且有评估 → info', () => {
  const h = buildFitHints({ trades: 5, templateId: 'close_buy_open_sell',
    auction: { enabled: true, holdDays: 0, gapsEvaluated: 24, config: { holdIfGte: 0.02 } } }).hints;
  const t = h.find(x => x.code === 'E_FIT_AUCTION_NO_TRIGGER');
  assert.ok(t && t.level === 'info', JSON.stringify(h));
  assert.ok(t.text.includes('24 个交易日'), t.text);
});
check('未开过滤 → 不出 auction 提示', () => {
  const h = buildFitHints({ trades: 5, templateId: 'close_buy_open_sell',
    auction: { enabled: false, holdDays: 0 } }).hints;
  assert.equal(h.some(x => x.code && x.code.startsWith('E_FIT_AUCTION')), false, JSON.stringify(h));
});
check('auction 字段缺失 → 不臆造 HOLD', () => {
  const h = buildFitHints({ trades: 5, templateId: 'close_buy_open_sell' }).hints;
  assert.equal(h.some(x => /HOLD/.test(x.text)), false, JSON.stringify(h));
});
check('holdDays=undefined → 不臆造 HOLD', () => {
  const h = buildFitHints({ trades: 5, auction: { enabled: true, config: { holdIfGte: 0.01 } } }).hints;
  assert.equal(h.some(x => /次 HOLD/.test(x.text)), false, JSON.stringify(h));
});
check('组合策略非 0 笔 → 通用提示', () => {
  const h = buildFitHints({ trades: 8, templateId: 'composition' }).hints;
  assert.ok(h.some(x => x.code === 'E_FIT_COMPOSITION'), JSON.stringify(h));
});
check('提示 schema 固定', () => assert.equal(HINT_SCHEMA, 'stv.fit-hints/0.1'));

console.log('=== 4) 清单同源 ===');
check('getPreset 与 listPresets 一致', () => {
  const list = presets.listPresets();
  for (const p of list) {
    const g = presets.getPreset(p.id);
    assert.deepEqual(g, p);
  }
  assert.equal(presets.getPreset('__none__'), null);
});
check('listPresets 返回副本（外部改动不污染）', () => {
  const l = presets.listPresets();
  l[0].text = 'TAMPERED';
  assert.notEqual(presets.getPreset(l[0].id).text, 'TAMPERED');
});

console.log('\n[check_presets_and_hints] pass=' + pass + ' fail=' + fails.length);
if (fails.length) { fails.forEach(f => console.log('  - ' + f)); process.exit(1); }
