import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import tls from 'node:tls';
import { BOOTALK_COMPLEX_ID, COMPARISONS, LISTING_URL, MARKET_TYPES, TRADE_FALLBACK_URL, TRADE_URL, TYPED_LISTING_PYEONG, dateBefore, median, seoulDay, summarizeType, typeForArea } from '../shared/market.js';

const listingPage = `${LISTING_URL}?priceType=meme&pyeongType=33`;
const bootalkOfferings = `https://api.bootalk.co.kr/apartments/api/v1/aparts/${BOOTALK_COMPLEX_ID}/offerings/deal/pyeong`;
const isDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value));
const validPrice = (value) => Number.isFinite(value) && value > 0;

function getReportedRows(html, complexId, key) {
  const stream = [...html.matchAll(/self\.__next_f\.push\((\[1,".*?"\])\)<\/script>/gs)]
    .map(([, fragment]) => JSON.parse(fragment)[1]).join('');
  const payload = stream.match(new RegExp(`"${key}":(\\[(?:\\{[^{}]*\\}(?:,\\{[^{}]*\\})*)?\\])`));
  if (!stream.includes(complexId) || !payload) throw new Error('실거래 공개 자료 형식이 바뀌었습니다.');
  return JSON.parse(payload[1]);
}

function normalizeTrades(rows, date) {
  return rows.map((row, index) => {
    if (!isDate(row.date) || typeof row.cancelled !== 'boolean' || !validPrice(row.area)) {
      throw new Error('실거래 계약 정보가 올바르지 않습니다.');
    }
    if (row.date > date) return null;
    if (!validPrice(row.price)) throw new Error('실거래 가격 정보가 올바르지 않습니다.');
    return { ...row, index, type: typeForArea(row.area), floor: Number.isInteger(row.floor) ? row.floor : null };
  }).filter(Boolean).sort((a, b) => b.date.localeCompare(a.date));
}

export function parseTrades(html, date, complexId) {
  const rows = getReportedRows(html, complexId, 'trades').filter((row) => row.t === 'sale').map((row) => ({
    date: row.d, area: row.a, floor: row.f, price: row.p, cancelled: row.x,
  }));
  return normalizeTrades(rows, date);
}

function parsePresaleTrades(html, date, complexId) {
  const rows = getReportedRows(html, complexId, 'recentDeals')
    .filter((row) => row.propertyType === 'PRESALE_RIGHT' && row.dealType === 'SALE').map((row) => ({
      date: row.dealDate, area: Number(row.areaM2), floor: row.floor, price: row.price / 10_000, cancelled: row.isCancelled,
    }));
  return normalizeTrades(rows, date);
}

function parseApartmentSales(html, date, complexPath) {
  // The default view contains the public sale table. Lease tables open in separate tabs.
  const table = [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/g)].find(([, content]) =>
    content.includes('<th>계약일</th><th>전용면적</th><th>가격</th><th>층</th><th>동</th><th>상태</th>'));
  const body = table?.[1].match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/);
  if (!html.includes(complexPath) || !body) throw new Error('아파트 매매 공개 자료 형식이 바뀌었습니다.');

  const rows = [...body[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map(([, row]) => {
    const [dealDate, area, amount, floor, , status] = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)]
      .map(([, cell]) => cell.replace(/<[^>]*>/g, '').trim());
    const price = amount?.replaceAll(',', '').replace('(계약 취소)', '').trim().match(/^(?:(\d+)억\s*)?(?:(\d+)만)?원$/);
    if (!price || !status) throw new Error('아파트 매매 가격 또는 상태를 확인할 수 없습니다.');
    return {
      date: dealDate,
      area: Number.parseFloat(area),
      floor: Number.parseInt(floor, 10),
      price: Number(price[1] ?? 0) * 10_000 + Number(price[2] ?? 0),
      cancelled: status.startsWith('계약 취소'),
    };
  });
  return normalizeTrades(rows, date);
}

export function parseListings(html, date) {
  const payload = html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s);
  const props = payload && JSON.parse(payload[1]).props?.pageProps;
  const sizes = props?.data?.pyeongInfos;
  if (!sizes || props.data.name?.replace(/\s+/g, '') !== '운정아이파크포레스트') {
    throw new Error('매물 공개 자료 형식이 바뀌었습니다.');
  }

  const groups = {};
  for (const pyeong of new Set(MARKET_TYPES.map((type) => type.pyeong))) {
    const size = sizes[pyeong];
    const offer = size?.danjiPriceInfo?.memePriceDict?.OFFER;
    const count = size?.memeOfferCount;
    if (!Number.isSafeInteger(count) || count < 0) continue;
    const offerDate = (offer?.yyyymmdd ?? '').replaceAll('.', '-');
    const reportedDate = isDate(offerDate) && offerDate <= date ? offerDate : null;
    groups[pyeong] = {
      count,
      low: count && validPrice(offer?.minPrice) ? offer.minPrice : null,
      representative: count && validPrice(offer?.price) ? offer.price : null,
      high: count && validPrice(offer?.maxPrice) ? offer.maxPrice : null,
      date: reportedDate,
    };
  }
  if (!Object.keys(groups).length) throw new Error('확인 가능한 매물 집계가 없습니다.');
  return { groups };
}

function summarizeBootalkOfferings(rows, date, pyeong) {
  const ids = new Set();
  const offersByType = Object.fromEntries(MARKET_TYPES.filter((type) => type.pyeong === pyeong).map(({ id }) => [id, []]));
  for (const row of rows) {
    const id = row.offeringId ?? row.no;
    const type = typeForArea(Number(row.areaUse));
    if (id == null || String(row.aptId) !== BOOTALK_COMPLEX_ID || row.tradeType !== 'deal' || !offersByType[type]) {
      throw new Error('부톡 매물의 단지 또는 주택형을 확인할 수 없습니다.');
    }
    const key = String(id);
    if (ids.has(key)) continue;
    ids.add(key);
    const [floorLabel, total] = String(row.floors ?? '').split('/');
    offersByType[type].push({
      id: key,
      price: validPrice(row.dealPrice) ? row.dealPrice : null,
      dong: /^\d+$/.test(row.dong) ? Number(row.dong) : null,
      floor: /^\d+$/.test(floorLabel) ? Number(floorLabel) : null,
      floorLabel: ['저', '중', '고'].includes(floorLabel) ? floorLabel : null,
      totalFloors: /^\d+$/.test(total) ? Number(total) : null,
    });
  }
  return Object.fromEntries(Object.entries(offersByType).map(([id, offers]) => {
    const prices = offers.map(({ price }) => price).filter(validPrice);
    return [id, {
      count: offers.length,
      low: prices.length ? Math.min(...prices) : null,
      representative: median(prices),
      high: prices.length ? Math.max(...prices) : null,
      date,
      offers,
    }];
  }));
}

export function createMarket(dataPath, fetchPage = fetch) {
  let refreshInProgress;
  let loadedTrust = false;

  async function readHistory() {
    try {
      return JSON.parse(await readFile(dataPath, 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return [];
    }
  }

  async function download(url) {
    // Trust the machine's root certificates when Node makes them available.
    if (!loadedTrust && fetchPage === fetch && tls.getCACertificates && tls.setDefaultCACertificates && process.platform === 'win32') {
      tls.setDefaultCACertificates([...new Set([...tls.getCACertificates('default'), ...tls.getCACertificates('system')])]);
      loadedTrust = true;
    }
    const response = await fetchPage(url, { signal: AbortSignal.timeout(9000) });
    if (!response.ok) throw new Error(`응답 상태 ${response.status}`);
    return response.text();
  }

  const presaleSource = async (url, date) => parsePresaleTrades(await download(url), date, new URL(url).pathname.split('/').at(-1));
  const statnorthSource = async (url, date) => parseTrades(await download(url), date, url.split('-').at(-1));
  const apartmentSource = async (url, date) => parseApartmentSales(await download(url), date, new URL(url).pathname);

  async function bootalkCategory(category, pyeong) {
    const rows = [];
    for (let page = 0; page < 20; page++) {
      const url = `${bootalkOfferings}/${category}?areaSupplyPyeong=${pyeong}&sortType=b&page=${page}&size=100`;
      const { code, data } = JSON.parse(await download(url));
      if (code !== 'OK' || !Array.isArray(data?.contents) || data.currentSlice !== page || typeof data.hasNext !== 'boolean') {
        throw new Error('부톡 매물 목록 형식이 바뀌었습니다.');
      }
      rows.push(...data.contents);
      if (!data.hasNext) return rows;
      if (!data.contents.length) break;
    }
    throw new Error('부톡 매물 목록을 끝까지 확인하지 못했습니다.');
  }

  async function typedListings(date, pyeong) {
    const lists = await Promise.all(['direct', 'external'].map((category) => bootalkCategory(category, pyeong)));
    return summarizeBootalkOfferings(lists.flat(), date, pyeong);
  }

  async function forestTrades(date) {
    try {
      return { trades: await statnorthSource(TRADE_URL, date), tradeSource: 'statnorth' };
    } catch {
      return { trades: await presaleSource(TRADE_FALLBACK_URL, date), tradeSource: 'budongsan' };
    }
  }

  function view(history, date, issues = []) {
    return {
      snapshot: (date ? history.find((record) => record.date === date) : history[0]) ?? null,
      history: history.map((record) => ({
        date: record.date,
        types: Object.fromEntries(MARKET_TYPES.map((type) => {
          const { latest, recentCount, listings, change } = summarizeType(record, type);
          const summary = listings && { count: listings.count, low: listings.low, representative: listings.representative, high: listings.high, date: listings.date };
          return [type.id, { recentCount, listings: summary, change, price: latest?.price ?? null }];
        })),
      })),
      issues,
    };
  }

  async function collect(now) {
    const date = seoulDay(now);
    const sources = [
      { key: 'trades', name: '포레스트 실거래', run: () => forestTrades(date) },
      { key: 'listings', name: '포레스트 매물·호가', run: async () => parseListings(await download(listingPage), date) },
      { key: 'typedListings', name: '84㎡ 타입별 매물·호가', run: () => typedListings(date, TYPED_LISTING_PYEONG) },
      ...[...new Set(MARKET_TYPES.map(({ pyeong }) => pyeong))].filter((pyeong) => pyeong !== TYPED_LISTING_PYEONG).map((pyeong) => ({
        key: pyeong, name: `${pyeong}평 개별 매물`, run: () => typedListings(date, pyeong),
      })),
      ...COMPARISONS.map(({ name, url, kind }) => ({
        key: name,
        name,
        run: () => (kind === 'apartment' ? apartmentSource : presaleSource)(url, date),
      })),
    ];
    const results = await Promise.allSettled(sources.map(({ run }) => run()));
    const history = await readHistory();
    const previous = history.find((record) => record.date === date);
    const snapshot = { date, collectedAt: now.toISOString(), trades: null, listings: null, typedListings: null, comparisons: {}, ...previous };
    const issues = [];
    results.forEach((result, index) => {
      const { key, name } = sources[index];
      if (result.status === 'rejected') {
        issues.push(name);
        return;
      }
      if (key === 'trades') Object.assign(snapshot, result.value);
      else if (key === 'listings' || key === 'typedListings') snapshot[key] = result.value;
      else if (typeof key === 'number') snapshot.individualListings = { ...snapshot.individualListings, ...result.value };
      else snapshot.comparisons[key] = result.value.filter((trade) => trade.date >= dateBefore(date, 89));
    });
    if (issues.length === sources.length) return { ...view(history, undefined, issues), saved: false };

    snapshot.collectedAt = now.toISOString();
    snapshot.issues = issues;
    const updated = [snapshot, ...history.filter((record) => record.date !== date)].sort((a, b) => b.date.localeCompare(a.date));
    await mkdir(dirname(dataPath), { recursive: true });
    const temporaryPath = `${dataPath}.tmp`;
    await writeFile(temporaryPath, JSON.stringify(updated), { mode: 0o600 });
    await rename(temporaryPath, dataPath);
    return { ...view(updated, date, issues), saved: true };
  }

  return {
    async get(date) { return view(await readHistory(), date); },
    async getTrades(now = new Date()) {
      const date = seoulDay(now);
      try {
        return { ...await forestTrades(date), date, cached: false };
      } catch {
        const previous = (await readHistory()).find((record) => record.date <= date && Array.isArray(record.trades));
        return previous ? { trades: previous.trades, tradeSource: previous.tradeSource, date: previous.date, cached: true } : null;
      }
    },
    refresh(now = new Date()) {
      if (!refreshInProgress) refreshInProgress = collect(now).finally(() => { refreshInProgress = undefined; });
      return refreshInProgress;
    },
  };
}
