import { DEVELOPMENT_PRICE_TYPE, DEVELOPMENT_START_DATE } from '../shared/developmentTopics.js';
import { seoulDay, summarizeMonthlyTrades } from '../shared/market.js';

export async function getDevelopmentPrices(market, now = new Date()) {
  const through = seoulDay(now);
  const currentMonth = through.slice(0, 7);
  const snapshot = await market.getTrades(now);
  const asOf = snapshot?.date ?? null;
  const trades = snapshot?.trades.filter(({ date, type }) => type === DEVELOPMENT_PRICE_TYPE && date >= DEVELOPMENT_START_DATE && date <= through) ?? [];
  const stats = new Map(summarizeMonthlyTrades(trades).map((entry) => [entry.month, entry]));
  const months = [];

  for (const cursor = new Date(`${DEVELOPMENT_START_DATE}T00:00:00Z`); cursor.toISOString().slice(0, 7) <= currentMonth; cursor.setUTCMonth(cursor.getUTCMonth() + 1)) {
    const month = cursor.toISOString().slice(0, 7);
    const monthEnd = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
    const recorded = asOf !== null && month <= asOf.slice(0, 7);
    months.push({
      month,
      date: month === currentMonth ? through : monthEnd,
      value: stats.get(month)?.value ?? null,
      count: recorded ? stats.get(month)?.count ?? 0 : null,
      partial: month === currentMonth || (recorded && asOf < monthEnd),
    });
  }

  return { months, asOf, cached: snapshot?.cached ?? false, tradeSource: snapshot?.tradeSource ?? null };
}
