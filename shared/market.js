const day = 86_400_000;

export const NOTICE_URL = 'https://unjeong-iparkcity.com/images/recruitment_short.pdf';
export const LISTING_URL = 'https://m.richgo.ai/realty/danji/a8GpQDv';
export const TYPED_LISTING_PYEONG = 33;
export const BOOTALK_COMPLEX_ID = '4839456935';
export const TYPED_LISTING_URL = `https://bootalk.co.kr/apt/${BOOTALK_COMPLEX_ID}?area_supply_pyeong=${TYPED_LISTING_PYEONG}&deal_type=deal`;
export const TRADE_URL = 'https://zip.statnorth.kr/presale/경기/파주시/서패동-운정-아이파크-포레스트구-운정아이파크시티-f767b02a5468';
export const TRADE_FALLBACK_URL = 'https://budongsan.today/apartments/cmsza5fxi307px60nxbe87uzv?dealType=sale';
export const COMPARISONS = [
  { name: '운정중앙역 우미린 더 센텀', kind: 'presale', url: 'https://budongsan.today/apartments/cmsfbhz1u2gcrk552jds0pthk?dealType=sale' },
  { name: '운정중앙역 제일풍경채', kind: 'presale', url: 'https://budongsan.today/apartments/cmudasw7u7dp3ip7k8n3b0p3k?dealType=sale' },
  { name: '운정신도시 센트럴 푸르지오', kind: 'apartment', url: 'https://mola.kr/transactions/apartments/34828f24-5ea7-4b6c-be40-515cca372fd1' },
  { name: '한울마을1단지 운정신도시 아이파크', kind: 'apartment', url: 'https://mola.kr/transactions/apartments/a10733e4-af48-4eb8-a254-ad40a3c227f5' },
];

export const SUPPLY_FLOOR_BANDS = [
  { label: '1층', max: 1 },
  { label: '2층', max: 2 },
  { label: '3~5층', max: 5 },
  { label: '6~10층', max: 10 },
  { label: '11~20층', max: 20 },
  { label: '21층 이상', max: Infinity },
];

// Initial notice's supply prices in 만원, in ascending floor bands.
// The specified lines use separate prices in the final two bands.
export const MARKET_TYPES = [
  ['63', 63.8043, 25, [42230, 43680, 45130, 46100, 47060, 48520]],
  ['74', 74.9086, 29, [50010, 51730, 53440, 54590, 55730, 57450]],
  ['84A', 84.5227, 33, [56910, 58870, 60820, 62120, 63430, 65380]],
  ['84B', 84.8855, 33, [56490, 58430, 60370, 61660, 62950, 64890], { units: '213동 3호', prices: [64890, 66890] }],
  ['84C', 84.9890, 33, [57680, 59660, 61640, 62960, 64280, 66260]],
  ['99', 99.3062, 38, [66510, 68790, 71080, 72600, 74120, 76410], { units: '212동 5·6호', prices: [76410, 78760] }],
  ['113', 113.6508, 44, [77410, 80070, 82730, 84500, 86270, 88930], { units: '201동 1·2호, 202동 5·6호, 213동 4호', prices: [88930, 91660] }],
  ['152-P', 152.5880, 60, [139770]],
  ['171-P', 171.7503, 67, [156430]],
  ['192-P', 192.7418, 77, [179200]],
  ['197-P', 197.1512, 79, [182860]],
].map(([id, area, pyeong, prices, special]) => ({ id, area, pyeong, prices, special }));

export const TYPED_LISTING_TYPES = MARKET_TYPES.filter(({ pyeong }) => pyeong === TYPED_LISTING_PYEONG);

export function typeForArea(area) {
  // Public feeds can round or truncate exclusive area to two decimals.
  return MARKET_TYPES.find((type) => Math.abs(type.area - area) < 0.011)?.id ?? null;
}

export function supplyPrice(type, floor) {
  if (!(floor >= 1)) return null;
  if (type.prices.length === 1) return floor >= 21 ? type.prices[0] : null;
  const band = SUPPLY_FLOOR_BANDS.findIndex(({ max }) => floor <= max);
  return type.prices[band] ?? null;
}

export function priceChange(price, baseline) {
  return price == null || !baseline ? null : (price - baseline) / baseline * 100;
}

export function askingPricePremium(type, { price, floor, floorLabel, totalFloors }) {
  if (price == null) return null;
  if (floor > 0) {
    const baseline = supplyPrice(type, floor);
    return baseline == null ? null : price - baseline;
  }
  const band = ['저', '중', '고'].indexOf(floorLabel);
  if (band === -1 || !Number.isSafeInteger(totalFloors) || totalFloors < 1) return null;
  const first = Math.ceil(band * totalFloors / 3) + 1;
  const last = Math.ceil((band + 1) * totalFloors / 3);
  const prices = Array.from({ length: last - first + 1 }, (_, index) => supplyPrice(type, first + index))
    .filter((value) => value != null);
  return prices.length ? price - prices.reduce((sum, value) => sum + value, 0) / prices.length : null;
}

export function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2;
}

export function summarizeMonthlyTrades(trades) {
  const months = new Map();
  for (const { date, price, cancelled } of trades) {
    if (cancelled) continue;
    const month = date.slice(0, 7);
    if (!months.has(month)) months.set(month, []);
    months.get(month).push(price);
  }
  return [...months].sort(([left], [right]) => left.localeCompare(right)).map(([month, prices]) => ({
    month, value: median(prices), count: prices.length,
  }));
}

export function dateBefore(date, days) {
  return new Date(Date.parse(date) - day * days).toISOString().slice(0, 10);
}

export function seoulDay(date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', dateStyle: 'short' }).format(date);
}

export function summarizeType(snapshot, type) {
  const trades = snapshot?.trades?.filter((trade) => trade.type === type.id) ?? [];
  const validTrades = trades.filter((trade) => !trade.cancelled);
  const latest = validTrades[0] ?? null;
  const recentCount = snapshot?.trades ? validTrades.filter((trade) => trade.date >= dateBefore(snapshot.date, 29)).length : null;
  const listings = (type.pyeong === TYPED_LISTING_PYEONG
    ? snapshot?.typedListings?.[type.id]
    : snapshot?.listings?.groups?.[type.pyeong]) ?? null;
  return { trades, validTrades, latest, recentCount, listings, change: latest ? priceChange(latest.price, supplyPrice(type, latest.floor)) : null };
}
