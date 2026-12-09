'use strict';
// web/src/fitHints.cjs
// 适配诊断：把一次回测结果翻译成「这个开关/条件在你这只标的上合不合适」的中性提示。
//
// 设计约束：
//   1. 纯函数：只读输入、返回提示数组，不改结果、不联网、不建任务。
//   2. 口径与 docs/STRATEGY_FIT_GUIDE.md 完全一致，不新增投资建议。
//      所有提示都是「怎么验证」而非「该怎么交易」。
//   3. 只依据结果里真实存在的字段；字段缺失就不出对应提示，绝不臆造 HOLD 次数。
//   4. 前端渲染与 Node 门禁共用本模块，保证「看到的提示」和「测过的提示」是同一份。

const HINT_SCHEMA = 'stv.fit-hints/0.1';

function hint(code, level, text) {
  return { code, level, text };
}

function num(v) {
  return typeof v === 'number' && isFinite(v) ? v : null;
}

/**
 * 由一次策略卡回测结果生成适配提示。
 * @param {object} r 任务结果（task.result）：final/trades/templateId/auction 等
 * @param {object} task 任务对象（可选）：用于读取用户实际填的卡片参数
 * @returns {{schema:string, hints:Array}}
 */
function buildFitHints(r, task) {
  r = r || {};
  const out = [];
  const trades = num(r.trades);

  // 0 笔：不是失败，是入场条件太严（与既有结果区提示口径一致）
  if (trades === 0) {
    out.push(hint('E_FIT_ZERO_TRADE', 'warn',
      '本区间内没有任何一笔交易成立。这不是运行失败：期末资产等于初始资金。'
      + '常见原因是入场条件太严——多条件「与」尤其容易一次都不触发。'
      + '建议放宽参数或去掉一个入场条件后重跑。'));
  }

  const auction = r.auction || null;
  if (auction && auction.enabled) {
    const hold = num(auction.holdDays);
    const gaps = num(auction.gapsEvaluated);
    const cfg = auction.config || {};
    const thr = num(cfg.holdIfGte);
    const thrTxt = thr == null ? '' : ('（阈值 ' + (thr * 100).toFixed(2) + '%）');
    if (hold != null && hold > 0) {
      out.push(hint('E_FIT_AUCTION_HOLD', 'warn',
        '竞价跳空过滤' + thrTxt + '在本区间触发了 ' + hold + ' 次 HOLD'
        + (gaps != null ? '（共评估 ' + gaps + ' 个交易日）' : '') + '。'
        + '在「尾盘买 / 次日开盘卖」里卖出价就是次日开盘价，高开本身就是这次卖出的收益；'
        + 'HOLD 等于放弃一个已兑现的高开价，改赌后面某天能以更低价卖出。'
        + '请按 guide 的三步法判断：先跑阈值留空的基线，再用 0.1% 探针看 HOLD 次数与期末资产变化，'
        + '不要用「调大阈值」当保险。'));
    } else if (hold === 0 && gaps != null && gaps > 0) {
      out.push(hint('E_FIT_AUCTION_NO_TRIGGER', 'info',
        '竞价跳空过滤' + thrTxt + '在本区间评估了 ' + gaps + ' 个交易日，一次都没触发。'
        + '说明该股这段时间的开盘跳空幅度普遍低于阈值，这个开关等于没开；'
        + '换一只跳空频繁的标的或更小阈值再测，结论才可能有意义。'));
    }
  }

  // 组合策略的通用提示：多条件「与」易 0 笔、均线出场与入场共用参数
  const tpl = r.templateId || (task && task.templateId) || '';
  if (tpl === 'composition' && trades !== 0) {
    out.push(hint('E_FIT_COMPOSITION', 'info',
      '组合策略已按收盘确认、次日开盘成交。提醒：多个入场条件是「与」关系（必须同一天成立），'
      + '条件越多越容易减少交易甚至 0 笔；均线出场与入场共用一组周期参数。'
      + '改动条件后务必重跑同一区间对照，不要用旧结果推断新参数。'));
  }

  return { schema: HINT_SCHEMA, hints: out };
}

module.exports = { HINT_SCHEMA, buildFitHints };
