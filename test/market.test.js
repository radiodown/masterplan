import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createMarket, parseTrades } from '../server/market.js';
import { BOOTALK_COMPLEX_ID, COMPARISONS, LISTING_URL, MARKET_TYPES, TRADE_FALLBACK_URL, TRADE_URL, askingPricePremium, summarizeType, supplyPrice } from '../shared/market.js';

const flight = (id, key, rows) => `<script>self.__next_f.push(${JSON.stringify([1, JSON.stringify({ id, [key]: rows })])})</script>`;
const dealings = [
  { d: '2026-12-05', a: 84.52, p: 66000, f: 5, t: 'sale', x: false },
  { d: '2026-12-04', a: 84.89, p: 67011, f: 9, t: 'sale', x: true },
  { d: '2026-12-04', a: 84.89, p: 64142, f: 9, t: 'sale', x: false },
  { d: '2026-12-03', a: 84.99, p: 65800, f: 14, t: 'sale', x: false },
];

test('공개된 층 또는 동 최고층을 3등분한 구간 평균으로 프리미엄을 계산한다', () => {
  const type = MARKET_TYPES.find(({ id }) => id === '84B');
  assert.equal(askingPricePremium(type, { price: 60000, floor: 21 }), -4890);
  assert.equal(askingPricePremium(type, { price: 60000, floorLabel: '저', totalFloors: 29 }), -433);
  assert.equal(askingPricePremium(type, { price: 60000, floorLabel: '중', totalFloors: 29 }), -2950);
  assert.equal(askingPricePremium(type, { price: 60000, floorLabel: '고', totalFloors: 29 }), -4890);
  assert.equal(askingPricePremium(type, { price: 60000, floorLabel: '저' }), null);
});

test('84 주택형을 나누고 해제 건을 등락률과 거래 건수에서 제외한다', () => {
  const trades = parseTrades(flight('forest', 'trades', dealings), '2026-12-07', 'forest');
  assert.deepEqual(trades.map(({ type }) => type), ['84A', '84B', '84B', '84C']);
  const type = MARKET_TYPES.find(({ id }) => id === '84B');
  const { latest, recentCount, change } = summarizeType({ trades, date: '2026-12-07' }, type);
  assert.equal(latest.price, 64142);
  assert.equal(recentCount, 1);
  assert.equal(supplyPrice(type, 9), 61660);
  assert.equal(change, (64142 - 61660) / 61660 * 100);
  assert.equal(summarizeType({ listings: { groups: { 33: { count: 97 } } } }, type).listings, null);
});

test('수동 갱신은 서울 날짜별로 기록하고 같은 날의 수집 실패 때 성공한 자료를 보존한다', async (context) => {
  const dir = await mkdtemp(join(tmpdir(), 'forest-market-'));
  context.after(() => rm(dir, { recursive: true, force: true }));
  const dataPath = join(dir, 'market.json');
  const listingHtml = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
    props: { pageProps: { data: { name: '운정아이파크포레스트', pyeongInfos: { 33: { memeOfferCount: 2, danjiPriceInfo: {
      memePriceDict: { OFFER: { minPrice: 60000, price: 61000, maxPrice: 62000, yyyymmdd: '2026.12.07' } },
    } } } } } },
  })}</script>`;
  let calls = 0;
  let listingFailed = false;
  let allFailed = false;
  const offering = (offeringId, areaUse, dealPrice) => ({ offeringId, aptId: BOOTALK_COMPLEX_ID, areaUse, tradeType: 'deal', dealPrice });
  const direct = { ...offering(1, 84.52, 61000), dong: '216', floors: '저/29' };
  const fetchPage = async (url) => {
    calls++;
    if (allFailed) return new Response('', { status: 503 });
    if (url.startsWith(LISTING_URL)) return listingFailed ? new Response('', { status: 503 }) : new Response(listingHtml);
    const source = new URL(url);
    if (source.hostname === 'api.bootalk.co.kr') {
      const currentSlice = Number(source.searchParams.get('page'));
      if (source.searchParams.get('areaSupplyPyeong') !== '33') {
        return Response.json({ code: 'OK', data: { currentSlice, hasNext: false, contents: [] } });
      }
      if (listingFailed) return new Response('', { status: 503 });
      const isDirect = source.pathname.endsWith('/direct');
      const hasNext = !isDirect && currentSlice === 0;
      const contents = isDirect ? [direct] : hasNext ? [direct, offering(2, 84.88, 64100)] : [offering(3, 84.88, 65100)];
      return Response.json({ code: 'OK', data: { currentSlice, hasNext, contents } });
    }
    if (url === TRADE_URL) return new Response(flight(url.split('-').at(-1), 'trades', dealings));
    const peer = COMPARISONS.find((item) => item.url === url);
    assert.ok(peer || url === TRADE_FALLBACK_URL);
    if (peer?.kind === 'apartment') {
      return new Response(`<link rel="canonical" href="${url}"><table>
        <thead><tr><th>계약일</th><th>전용면적</th><th>가격</th><th>층</th><th>동</th><th>상태</th></tr></thead><tbody>
        <tr><td>2026-12-04</td><td>84.98<!-- -->㎡</td><td>7억원</td><td>15층</td><td>–</td><td>등기일 미제공</td></tr>
        <tr><td>2026-12-03</td><td>84.98㎡</td><td><s>6억 5,000만원</s><span>(계약 취소)</span></td><td>8층</td><td>–</td><td>계약 취소</td></tr>
        <tr><td>2026-08-01</td><td>84.98㎡</td><td>6억 5,000만원</td><td>8층</td><td>–</td><td>등기 완료</td></tr>
        </tbody></table>`);
    }
    return new Response(flight(new URL(url).pathname.split('/').at(-1), 'recentDeals', []));
  };
  const market = createMarket(dataPath, fetchPage);
  assert.deepEqual((await market.get()).history, []);
  assert.equal(calls, 0);

  const almostMidnight = new Date('2026-12-07T14:59:00Z');
  const [first, concurrent] = await Promise.all([market.refresh(almostMidnight), market.refresh(almostMidnight)]);
  assert.equal(calls, 25);
  assert.equal(first.snapshot.date, '2026-12-07');
  assert.deepEqual(first, concurrent);
  assert.deepEqual(Object.values(first.snapshot.typedListings).map(({ count }) => count), [1, 2, 0]);
  assert.equal(first.snapshot.typedListings['84B'].representative, 64600);
  assert.deepEqual(first.snapshot.typedListings['84A'].offers, [{ id: '1', price: 61000, dong: 216, floor: null, floorLabel: '저', totalFloors: 29 }]);
  assert.deepEqual(first.snapshot.individualListings['63'].offers, []);
  assert.equal(first.history[0].types['84A'].listings.offers, undefined);
  assert.equal(first.history[0].types['84B'].listings.count, 2);
  assert.equal(first.history[0].types['84C'].listings.count, 0);
  for (const { name, kind } of COMPARISONS) {
    assert.deepEqual(first.snapshot.comparisons[name].map(({ price, cancelled }) => [price, cancelled]),
      kind === 'apartment' ? [[70000, false], [65000, true]] : []);
  }

  listingFailed = true;
  const second = await market.refresh(almostMidnight);
  assert.equal(second.history.length, 1);
  assert.deepEqual(second.issues, ['포레스트 매물·호가', '84㎡ 타입별 매물·호가']);
  assert.equal(second.snapshot.listings.groups[33].count, 2);
  assert.deepEqual(second.snapshot.typedListings, first.snapshot.typedListings);

  const nextDay = await market.refresh(new Date('2026-12-07T15:01:00Z'));
  assert.deepEqual(nextDay.history.map(({ date }) => date), ['2026-12-08', '2026-12-07']);
  assert.equal(nextDay.snapshot.listings, null);
  assert.equal(nextDay.snapshot.typedListings, null);
  assert.equal((await market.get('2026-12-07')).snapshot.listings.groups[33].count, 2);

  allFailed = true;
  const failed = await market.refresh(new Date('2026-12-08T15:01:00Z'));
  assert.equal(failed.issues.length, 15);
  assert.equal(failed.saved, false);
  assert.equal(failed.history.length, 2);
  assert.deepEqual((await createMarket(dataPath, fetchPage).get()).snapshot, nextDay.snapshot);
});
