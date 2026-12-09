'use strict';
// web/src/presetCards.cjs
// 预设策略卡：给第一次使用的用户一组「点一下就能用」的可执行策略。
//
// 设计约束（与 V0.4/V0.5 一脉相承）：
//   1. 每张预设卡只携带一句中文描述，内容必须是现有离线解析器能识别的语句。
//      预设卡不直接产出 params、不绕过 buildCard / normalizeParams / buildConditions。
//   2. 点击预设 = 把这句话填进自然语言输入框并重走「解析 → 勾选确认」流程。
//      用户在确认页仍可改数值，且默认值必须勾选核对——没有任何旁路。
//   3. 本模块纯数据 + 纯函数：不读写文件、不联网、不建任务。
//   4. 每个条目必须能解析成 executable 草案，否则视为卡片定义错误（门禁会拦）。
//
// 这里不写「哪只股票该用什么策略」——那是 STRATEGY_FIT_GUIDE 的职责；
// 预设只提供结构正确的起点，适配判断留给用户按Guide试跑。

const { parseStrategyText } = require('../../engine_next/strategy_nl.cjs');

const PRESET_SCHEMA = 'stv.presets/0.1';

// 预设清单。text 必须是 verify_nl_parser.cjs 覆盖的句式，保持稳定。
const PRESETS = [
  {
    id: 'ma_cross_hold5',
    name: '均线金叉 · 持有5日',
    text: '5日均线上穿20日均线买入，持有5个交易日卖出',
    summary: 'MA5 上穿 MA20 收盘确认，次日开盘买入；持有满 5 个交易日卖出。',
    note: '最基础的单条件入场。成交口径清晰，适合先跑通一次完整流程。',
  },
  {
    id: 'breakout_tpsl',
    name: '区间突破 · 止盈止损',
    text: '突破前20日最高价买入，涨10%止盈，跌5%止损',
    summary: '收盘突破前 20 日高点买入；触及 +10% / -5% 任一即退出。',
    note: '止盈止损以买入价为基准；参数可在确认页按标的波动调整。',
  },
  {
    id: 'ma_cross_trail',
    name: '均线金叉 · 移动止损',
    text: '5日均线上穿20日均线买入，从最高点回撤8%卖出',
    summary: 'MA 金叉入场；持仓期最高收盘回撤 8% 后，次日开盘卖出。',
    note: '移动止损基准随股价上移，不等同于固定 -8% 止损。',
  },
  {
    id: 'ma_and_breakout_hold5',
    name: '双条件「与」 · 持有5日',
    text: '5日均线上穿20日均线且突破前5个交易日最高价买入，持有5天卖出',
    summary: '两个入场条件必须同一天成立；持有满 5 个交易日卖出。',
    note: '条件严格，某些区间可能一次都不触发——那不是故障，是 0 笔交易。',
  },
  {
    id: 'macd_cross',
    name: 'MACD 金叉买 · 死叉卖',
    text: 'MACD金叉买入，死叉卖出',
    summary: 'MACD(12,26,9) 金叉买入、死叉卖出，并与长期持有对照。',
    note: '参数锁定不可改（与封版验收对齐）；需要可调周期请用均线金叉预设。',
  },
  {
    id: 'close_buy_open_sell',
    name: '尾盘买 · 次日开盘卖',
    text: '尾盘买入，次日开盘卖出',
    summary: '尾盘收盘价买入，次日开盘价卖出的超短线口径。',
    note: '想加 9:25 竞价跳空过滤时，在确认页填阈值；先跑一次留空的基线对照。',
  },
];

function listPresets() {
  return PRESETS.map((p) => Object.assign({}, p));
}

function getPreset(id) {
  const p = PRESETS.find((x) => x.id === id);
  return p ? Object.assign({}, p) : null;
}

// 供门禁使用：验证每条预设都能解析成可执行草案，且模板/规则串非空。
function validatePresets() {
  const issues = [];
  const seen = new Set();
  for (const p of PRESETS) {
    if (!p.id || seen.has(p.id)) issues.push({ id: p.id, code: 'E_PRESET_ID', message: '预设 id 缺失或重复' });
    seen.add(p.id);
    let d;
    try { d = parseStrategyText(p.text); }
    catch (e) { issues.push({ id: p.id, code: 'E_PRESET_PARSE', message: String(e && e.message || e) }); continue; }
    if (!d.executable || !d.cardRequest) {
      issues.push({ id: p.id, code: 'E_PRESET_NOT_EXECUTABLE', message: (d.issues || []).map((i) => i.code || i.message).join(',') || '不可执行' });
      continue;
    }
    if (!d.ruleText) issues.push({ id: p.id, code: 'E_PRESET_NO_RULE', message: '规则串为空' });
  }
  return { ok: issues.length === 0, count: PRESETS.length, issues };
}

module.exports = { PRESET_SCHEMA, PRESETS, listPresets, getPreset, validatePresets };
