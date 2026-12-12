import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChartNoAxesCombined, RefreshCw } from 'lucide-react';
import { COMPARISONS, LISTING_URL, MARKET_TYPES, NOTICE_URL, SUPPLY_FLOOR_BANDS, TRADE_FALLBACK_URL, TRADE_URL, TYPED_LISTING_PYEONG, TYPED_LISTING_TYPES, TYPED_LISTING_URL, askingPricePremium, dateBefore, median, priceChange, summarizeMonthlyTrades, summarizeType, supplyPrice } from '../shared/market.js';
import { Money, SelectField, dateLabel, number } from './ui.jsx';
import './market.css';

const formatPercent = new Intl.NumberFormat('ko-KR', { style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 2 });
const collectedTime = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' });
const tradePageSize = 10;
const showPrice = (value) => value == null ? '—' : <Money value={value} />;
const showCount = (value) => value == null ? '—' : `${number(value)}건`;
const showChange = (value) => value == null ? '—' : formatPercent.format(value / 100);
const changeClass = (value) => value > 0 ? 'market-positive' : value < 0 ? 'market-negative' : undefined;
const shortDay = (value) => dateLabel(value.slice(5));
const showFloor = (value) => value == null ? '층 미공개' : `${value}층`;

async function requestMarket(path = '', options) {
  const response = await fetch(`/api/market${path}`, options);
  if (!response.ok) throw new Error('집값 기록을 불러오지 못했습니다. 다시 시도해 주세요.');
  return response.json();
}

function SourceLink({ href, children }) {
  return <a className="market-source" href={href} target="_blank" rel="noreferrer">{children}<ArrowUpRight size={14} aria-hidden="true" /></a>;
}

function PriceRange({ low, high }) {
  if (low == null || high == null || low === high) {
    return showPrice(low ?? high);
  }
  return <>{showPrice(low)} <span className="market-muted">~</span> {showPrice(high)}</>;
}

function SupplyPriceRange({ type }) {
  return <PriceRange low={type.prices[0]} high={Math.max(...type.prices, ...(type.special?.prices ?? []))} />;
}

const premiumAmount = new Intl.NumberFormat('ko-KR', { signDisplay: 'exceptZero', maximumFractionDigits: 0 });

function PremiumDistribution({ rows }) {
  const [active, setActive] = useState(null);
  const offers = rows.filter(({ premium }) => premium != null).sort((a, b) => a.premium - b.premium);
  if (!offers.length) return <p className="market-listing-note">프리미엄을 계산할 수 있는 매물이 없습니다.</p>;
  const step = Math.max(500, Math.ceil((Math.max(0, offers.at(-1).premium) - Math.min(0, offers[0].premium)) / 3500) * 500);
  const min = Math.min(-step, Math.floor(offers[0].premium / step) * step);
  const max = Math.max(step, Math.ceil(offers.at(-1).premium / step) * step);
  const x = (value) => 48 + (value - min) / (max - min) * 624;
  const levels = [];
  const points = offers.map((offer) => {
    const cx = x(offer.premium);
    const available = levels.findIndex((previous) => cx - previous >= 11);
    const level = available === -1 ? levels.length : available;
    levels[level] = cx;
    return { ...offer, cx, level };
  });
  const bottom = Math.max(112, levels.length * 11 + 28);
  const selected = points.find(({ id }) => id === active);
  const ticks = Array.from({ length: (max - min) / step + 1 }, (_, index) => min + index * step);
  return <figure className="market-premium-plot">
    <figcaption className="market-listing-note">매물당 점 하나 · 0 왼쪽은 마피 · 위로 쌓인 점이 많을수록 비슷한 금액의 매물이 많습니다.</figcaption>
    <div className="market-premium-canvas">
    <svg viewBox={`0 0 720 ${bottom + 40}`} role="group" aria-label="매물별 프리미엄 분포">
      {ticks.map((tick) => <g key={tick}>
        <line x1={x(tick)} x2={x(tick)} y1="12" y2={bottom} className={tick === 0 ? 'market-premium-zero' : 'market-premium-grid'} />
        <text x={x(tick)} y={bottom + 17} textAnchor="middle">{premiumAmount.format(tick)}</text>
      </g>)}
      {points.map(({ id, cx, level, premium, dong, typeId }) => <circle key={id} cx={cx} cy={bottom - 9 - level * 11}
        className={`market-premium-dot ${premium < 0 ? 'is-discount' : ''}`} r={active === id ? 5.5 : 4} tabIndex={0}
        aria-label={`${typeId}형 · ${dong ? `${dong}동 · ` : ''}프리미엄 ${premiumAmount.format(premium)}만원`}
        onMouseEnter={() => setActive(id)} onMouseLeave={() => setActive(null)}
        onFocus={() => setActive(id)} onBlur={() => setActive(null)} onClick={() => setActive(id)} />)}
      <text x="360" y={bottom + 36} textAnchor="middle">프리미엄 (만원)</text>
    </svg>
    {selected && <div className="market-premium-tooltip" role="tooltip" style={{
      left: `${Math.max(115, Math.min(605, selected.cx)) / 720 * 100}%`,
      top: `${(bottom - 9 - selected.level * 11) / (bottom + 40) * 100}%`,
    }}>
      {selected.typeId}형 · {selected.dong ? `${selected.dong}동` : '동 미공개'} · {selected.floorLabel ? `${selected.floorLabel}층` : showFloor(selected.floor)} · 호가 {showPrice(selected.price)} · 프리미엄 {premiumAmount.format(selected.premium)}만원
    </div>}
    </div>
    {offers.length < rows.length && <p className="market-listing-note">산정 자료가 없는 매물 {showCount(rows.length - offers.length)}은 리스트에서 확인할 수 있습니다.</p>}
  </figure>;
}

function ListingList({ type, snapshot }) {
  const [view, setView] = useState('graph');
  const [allTypes, setAllTypes] = useState(false);
  const listingsFor = (entry) => entry.pyeong === TYPED_LISTING_PYEONG
    ? snapshot.typedListings?.[entry.id]
    : snapshot.individualListings?.[entry.id];
  const listings = listingsFor(type);
  const offers = listings?.offers;
  const rowsFor = (entry) => (listingsFor(entry)?.offers ?? []).map((offer) => ({
    ...offer, id: `${entry.id}-${offer.id}`, typeId: entry.id, premium: askingPricePremium(entry, offer),
  }));
  const rows = rowsFor(type).sort((a, b) => (a.dong ?? Infinity) - (b.dong ?? Infinity) || (a.price ?? Infinity) - (b.price ?? Infinity));
  const graphRows = allTypes ? MARKET_TYPES.flatMap(rowsFor) : rows;
  return <details className="market-panel market-listing-disclosure" open>
    <summary><h2>매물 리스트</h2></summary>
    {view === 'graph' && allTypes ? <p className="market-listing-note">{dateLabel(snapshot.date)} 부톡 · 전체 타입 공개 매물 {showCount(graphRows.length)}</p>
      : offers ? <p className="market-listing-note">{dateLabel(listings.date)} 부톡 · {showCount(offers.length)}</p>
      : <p className="market-listing-note">이 기록에는 개별 매물 자료가 없습니다. 지금 갱신하면 최신 공개 매물을 수집합니다.</p>}
    {!(view === 'graph' && allTypes) && offers?.length === 0 && <p className="market-listing-note">공개 매매 매물이 없습니다.</p>}
    <div className="market-types market-premium-views" role="group" aria-label="매물 보기">
      <button type="button" aria-pressed={view === 'graph'} onClick={() => setView('graph')}>분포도</button>
      <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>리스트</button>
    </div>
    {view === 'graph' && <>
      <div className="market-types market-premium-views" role="group" aria-label="분포도 주택형 범위">
        <button type="button" aria-pressed={!allTypes} onClick={() => setAllTypes(false)}>{type.id}형</button>
        <button type="button" aria-pressed={allTypes} onClick={() => setAllTypes(true)}>전체 타입</button>
      </div>
      {graphRows.length > 0 && <PremiumDistribution key={allTypes ? 'all' : type.id} rows={graphRows} />}
    </>}
    {rows.length > 0 && view === 'list' && <div className="market-table-scroll"><table className="market-distribution">
      <thead><tr><th scope="col">동 · 층</th><th scope="col">호가</th><th scope="col">프리미엄 (만원)</th></tr></thead>
      <tbody>{rows.map((offer) => {
        const { id, dong, floor, floorLabel, totalFloors, price, premium } = offer;
        return <tr key={id}>
          <td>{dong ? `${dong}동` : '동 미공개'} · {floorLabel ? `${floorLabel}층` : showFloor(floor)}{totalFloors > 0 && ` / ${totalFloors}층`}</td>
          <td>{showPrice(price)}</td>
          <td className={changeClass(premium)}>{premium == null ? '—' : premiumAmount.format(premium)}</td>
        </tr>;
      })}</tbody>
    </table></div>}
  </details>;
}

function SupplyPrices({ type }) {
  const bands = type.prices.length === 1 ? SUPPLY_FLOOR_BANDS.slice(-1) : SUPPLY_FLOOR_BANDS;
  const special = type.special;
  const specialStart = bands.length - (special?.prices.length ?? 0);
  return <section className="market-panel" aria-labelledby="market-supply-heading">
    <div className="market-panel-heading"><div>
      <h2 id="market-supply-heading">타입별 최초 분양가</h2>
      <p>2025.10.24 입주자모집공고의 시행사 공급금액 · 발코니 확장 및 유상 옵션 제외</p>
    </div></div>
    <div className="market-supply-grid">
      <table className="market-table market-supply-table" aria-label="전체 주택형 분양가">
        <thead><tr><th scope="col">주택형</th><th scope="col">전용면적</th><th scope="col">분양가 범위</th></tr></thead>
        <tbody>{MARKET_TYPES.map((entry) => <tr key={entry.id} aria-current={entry.id === type.id ? 'true' : undefined}>
          <th scope="row">{entry.id}</th><td>{entry.area}㎡</td><td><SupplyPriceRange type={entry} /></td>
        </tr>)}</tbody>
      </table>
      <div className="market-supply-floors">
        <h3 id="market-floor-prices-heading">{type.id}형 층별 최초 분양가</h3>
        <table className="market-table market-supply-table" aria-labelledby="market-floor-prices-heading">
          <thead><tr><th scope="col">층 구간</th><th scope="col">{special ? '일반 라인' : '분양가'}</th>{special && <th scope="col">지정 라인</th>}</tr></thead>
          <tbody>{bands.map(({ label }, index) => <tr key={label}>
            <th scope="row">{label}</th><td>{showPrice(type.prices[index])}</td>{special && <td>{showPrice(special.prices[index - specialStart])}</td>}
          </tr>)}</tbody>
        </table>
        {special && <p className="market-supply-note">지정 라인 · {special.units}</p>}
      </div>
    </div>
  </section>;
}

function Metric({ label, value, detail, tone }) {
  return <div className="market-metric"><dt>{label}</dt><dd className={tone}>{value}</dd><small>{detail}</small></div>;
}

function MarketPlot({ points, ticks, isPrice, connected = false }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const [tabIndex, setTabIndex] = useState(0);
  const buttons = useRef([]);
  const active = points[activeIndex];

  function navigate(event, index) {
    const offsets = { ArrowLeft: -1, ArrowRight: 1 };
    if (event.key === 'Escape') {
      setActiveIndex(null);
    } else if (event.key in offsets) {
      event.preventDefault();
      const next = (index + offsets[event.key] + points.length) % points.length;
      buttons.current[next]?.focus();
    }
  }

  return <div className={`market-plot${connected ? ' market-line-plot' : ''}`} onClick={(event) => {
    if (!event.target.closest('button')) setActiveIndex(null);
  }}>
    {ticks.map(({ value, y }) => <div className="market-grid-line" key={value} style={{ top: `${y}%` }} aria-hidden="true">
      <span>{isPrice ? `${Number((value / 10_000).toFixed(2))}억` : number(value)}</span>
    </div>)}
    {connected && points.slice(1).map((point, index) => {
      const previous = points[index];
      return <span className="market-trend-segment" key={point.date} aria-hidden="true"
        style={{ left: `${previous.x}%`, top: `${previous.y}%`, '--dx': point.x - previous.x, '--dy': point.y - previous.y }} />;
    })}
    {points.map(({ date, value, entries, x, y }, index) => <button key={index} type="button"
      ref={(node) => { buttons.current[index] = node; }}
      className={`market-point${activeIndex === index ? ' active' : ''}`} tabIndex={index === tabIndex ? 0 : -1}
      style={{ left: `${x}%`, top: `${y}%` }}
      aria-label={`${dateLabel(date)} · ${entries.map(({ label, floor }) => floor == null ? label : `${label} · ${showFloor(floor)}`).join(', ')} · ${isPrice ? `${number(value)}만원` : showCount(value)}`}
      onPointerEnter={(event) => { if (event.pointerType !== 'touch') setActiveIndex(index); }}
      onPointerLeave={(event) => {
        if (event.pointerType !== 'touch' && !event.currentTarget.matches(':focus-visible')) {
          setActiveIndex((current) => current === index ? null : current);
        }
      }}
      onFocus={() => { setTabIndex(index); setActiveIndex(index); }}
      onBlur={() => setActiveIndex((current) => current === index ? null : current)}
      onClick={() => setActiveIndex(index)} onKeyDown={(event) => navigate(event, index)}>
      <span className={`market-mark ${entries[0].id}${entries.length > 1 ? ' grouped' : ''}${entries.some(({ id }) => id === 'cancelled') ? ' has-cancellation' : ''}`} aria-hidden="true" />
    </button>)}
    {active && <div className={`market-chart-tooltip${active.y < 50 ? ' below' : ''}`} role="tooltip"
      style={{ '--point-x': `${active.x}%`, '--point-y': `${active.y}%` }}>
      <span>{dateLabel(active.date)}</span>
      {active.entries.map(({ label, floor }, index) => <span key={index}>{label}{floor != null && ` · ${showFloor(floor)}`}</span>)}
      <strong>{isPrice ? showPrice(active.value) : showCount(active.value)}</strong>
    </div>}
  </div>;
}

function chartScale(points, isPrice) {
  const amounts = points.map(({ value }) => value);
  const max = amounts.length ? Math.max(...amounts) : 0;
  const min = amounts.length ? Math.min(...amounts) : 0;
  const step = isPrice ? Math.max(1000, Math.ceil((max - min) / 4000) * 1000) : Math.max(1, Math.ceil(max / 4));
  const top = isPrice ? Math.ceil(max / step) * step : step * 4;
  const bottom = isPrice ? Math.min(Math.floor(min / step) * step, top - step) : 0;
  const toY = (value) => (top - value) / (top - bottom) * 100;
  const ticks = Array.from({ length: (top - bottom) / step + 1 }, (_, index) => {
    const value = top - index * step;
    return { value, y: toY(value) };
  });
  return { toY, ticks };
}

const monthIndex = (date) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;
const monthLabel = (index) => `${Math.floor(index / 12)}.${String(index % 12 + 1).padStart(2, '0')}`;

function PriceTrend({ trades, type, start, end, rangeLabel, plotKey }) {
  const points = summarizeMonthlyTrades(trades).map(({ month, value, count }) => ({
    date: month, value, entries: [{ id: 'trade', label: `월 중간값 · 거래 ${showCount(count)}` }],
  }));
  const first = monthIndex(start ?? points[0]?.date ?? end);
  const last = monthIndex(end);
  const toX = (month) => last === first ? 50 : (month - first) / (last - first) * 100;
  const dateTicks = [...new Set([first, Math.floor((first + last) / 2), last])];
  const { toY, ticks } = chartScale(points, true);

  return <section className="market-panel market-price-trend" aria-labelledby="market-price-trend-heading">
    <div className="market-panel-heading"><div><h2 id="market-price-trend-heading">가격 추이</h2><p>{type.id}형 · 월별 실거래 중간값 · {rangeLabel}</p></div></div>
    {points.length ? <div className="market-chart" role="group" aria-label={`${type.id}형 월별 실거래가 추이, ${rangeLabel}. 방향키로 점 사이를 이동할 수 있습니다.`}>
      <MarketPlot key={plotKey} isPrice connected ticks={ticks} points={points.map((point) => ({
        ...point, x: toX(monthIndex(point.date)), y: toY(point.value),
      }))} />
      <div className="market-chart-months">{dateTicks.map((month) => <span key={month} style={{ left: `${toX(month)}%` }}>{monthLabel(month)}</span>)}</div>
    </div> : <p className="market-chart-empty">이 기간에 유효한 실거래가 없습니다.</p>}
  </section>;
}

function MarketChart({ history, snapshot, type, trades }) {
  const [mode, setMode] = useState('price');
  const [range, setRange] = useState('all');
  const { date: end, collectedAt } = snapshot;
  const isPrice = mode === 'price';
  const usesTypedListings = type.pyeong === TYPED_LISTING_PYEONG;
  const rangeStart = range === 'all' ? null : dateBefore(end, Number(range) - 1);
  const isInRange = (date) => date <= end && (!rangeStart || date >= rangeStart);
  const days = history.filter(({ date }) => isInRange(date));
  const visibleTrades = trades.filter(({ date }) => isInRange(date));
  const tradePoints = (cancelled) => visibleTrades.filter((trade) => trade.cancelled === cancelled)
    .map(({ date, price, floor }) => ({ date, value: price, floor }));
  const series = [
    { id: 'trade', label: isPrice ? '실거래가 · 계약일' : '최근 30일 신고 건수', points: isPrice
      ? tradePoints(false)
      : days.map(({ date, types }) => ({ date, value: types[type.id].recentCount })) },
  ];
  if (!isPrice || !usesTypedListings) {
    series.push({ id: 'offer', label: isPrice ? '대표 호가 · 기록일' : '공개 매물 수', points: days.map(({ date, types }) => ({
      date, value: types[type.id].listings?.[isPrice ? 'representative' : 'count'],
    })) });
  }
  if (isPrice && visibleTrades.some(({ cancelled }) => cancelled)) {
    series.push({ id: 'cancelled', label: '해제 거래 · 계약일', points: tradePoints(true) });
  }
  const points = series.flatMap(({ id, label, points: values }) => values
    .filter(({ value }) => value != null)
    .map((point) => ({ ...point, id, label }))).sort((a, b) => a.date.localeCompare(b.date));
  const start = rangeStart ?? points[0]?.date ?? end;
  const startMillis = Date.parse(start);
  const span = Date.parse(end) - startMillis;
  const daysShown = span / 86_400_000;
  const middle = dateBefore(end, Math.floor(daysShown / 2));
  const dateTicks = [...new Set([start, middle, end])];
  const formatAxisDate = start.slice(0, 4) === end.slice(0, 4) ? shortDay : dateLabel;
  const { toY, ticks } = chartScale(points, isPrice);
  const toX = (date) => span ? (Date.parse(date) - startMillis) / span * 100 : 50;
  const plotted = new Map();
  for (const point of points) {
    // Contracts with the same date and value share a marker and remain visible in its tooltip.
    const key = `${point.date}-${point.value}`;
    if (!plotted.has(key)) plotted.set(key, { ...point, x: toX(point.date), y: toY(point.value), entries: [] });
    plotted.get(key).entries.push(point);
  }
  const chartName = isPrice ? (usesTypedListings ? '실거래 분포' : '실거래·호가 분포') : '매물·거래 건수 추이';
  const rangeLabel = range === 'all' ? '전체 기간' : `최근 ${range}일`;
  const plotKey = `${type.id}-${range}-${collectedAt}`;
  return <><section className="market-panel market-trends" aria-labelledby="market-chart-heading">
    <div className="market-panel-heading">
      <div><h2 id="market-chart-heading">{chartName}</h2><p>{type.id}형</p></div>
      <div className="market-chart-controls">
        <div className="market-segments" aria-label="차트 지표">
          <button type="button" aria-pressed={isPrice} onClick={() => setMode('price')}>가격</button>
          <button type="button" aria-pressed={!isPrice} onClick={() => setMode('count')}>건수</button>
        </div>
        <SelectField aria-label="차트 기간" value={range} onChange={(event) => setRange(event.target.value)}>
          <option value="all">전체 기간</option><option value={30}>최근 30일</option><option value={90}>최근 90일</option><option value={365}>최근 1년</option>
        </SelectField>
      </div>
    </div>
    <div className="market-legend">{series.map(({ id, label }) => <span key={id}><i className={`market-mark ${id}`} />{label}</span>)}</div>
    {points.length ? <div className="market-chart" role="group" aria-label={`${type.id}형 ${chartName}, ${rangeLabel}. 방향키로 점 사이를 이동할 수 있습니다.`}>
      <MarketPlot key={`${mode}-${plotKey}`} isPrice={isPrice} points={[...plotted.values()]} ticks={ticks} />
      <div className="market-chart-dates">{dateTicks.map((date) => <span key={date}>{formatAxisDate(date)}</span>)}</div>
    </div> : <p className="market-chart-empty">이 기간에 표시할 기록이 없습니다.</p>}
  </section><PriceTrend trades={visibleTrades} type={type} start={rangeStart} end={end} rangeLabel={rangeLabel} plotKey={plotKey} /></>;
}

function Comparisons({ snapshot, type, latest }) {
  const rows = COMPARISONS.map(({ name, url, kind }) => {
    const feed = snapshot.comparisons[name];
    const trades = feed?.filter((trade) => !trade.cancelled && Math.abs(trade.area - type.area) <= 1.5) ?? [];
    return { name, url, kind, available: Boolean(feed), latest: trades[0], median: median(trades.map((trade) => trade.price)), count: trades.length };
  });
  return <section className="market-panel" aria-labelledby="market-compare-heading">
    <div className="market-panel-heading"><div><h2 id="market-compare-heading">유사 단지 거래</h2><p>최근 90일 · 전용면적 ±1.5㎡</p></div></div>
    <div className="market-comparisons">{rows.map((row) => <div className="market-comparison" key={row.name}>
      <div><SourceLink href={row.url}>{row.name}</SourceLink><p>{row.kind === 'apartment' ? '아파트 매매' : '분양권'} · {row.available ? `${showCount(row.count)} 신고` : '수집 자료 없음'}</p></div>
      <div><strong>{showPrice(row.median)}</strong><p>{row.median != null ? <>중간값{latest && ` · 포레스트 최근가 대비 ${showChange(priceChange(row.median, latest.price))}`}</> : '중간값 —'}</p></div>
      {row.latest && <p className="market-peer-latest">최근 {shortDay(row.latest.date)} · {row.latest.area}㎡ · {showFloor(row.latest.floor)} · {showPrice(row.latest.price)}</p>}
    </div>)}</div>
  </section>;
}

function TradeTable({ trades, type, available }) {
  const [requestedPage, setPage] = useState(0);
  const pageCount = Math.ceil(trades.length / tradePageSize);
  const page = Math.min(requestedPage, Math.max(0, pageCount - 1));
  const start = page * tradePageSize;
  const visibleTrades = trades.slice(start, start + tradePageSize);
  return <section className="market-panel" aria-labelledby="market-trades-heading">
    <div className="market-panel-heading"><div><h2 id="market-trades-heading">실거래 내역</h2>
      <p>{type.id}형 · 계약일 최신순{available && ` · 전체 ${showCount(trades.length)}`}</p>
    </div></div>
    {trades.length ? <>
      <div className="market-table-scroll"><table className="market-table" id="market-trades-table" aria-labelledby="market-trades-heading">
        <thead><tr><th scope="col">계약일</th><th scope="col">층</th><th scope="col">거래 상태</th><th scope="col">신고가</th><th scope="col">층별 분양가</th><th scope="col">등락률</th></tr></thead>
        <tbody>{visibleTrades.map((trade) => {
          const baseline = supplyPrice(type, trade.floor);
          const change = trade.cancelled ? null : priceChange(trade.price, baseline);
          return <tr key={trade.index} className={trade.cancelled ? 'market-cancelled' : undefined}>
            <td>{dateLabel(trade.date)}</td><td>{showFloor(trade.floor)}</td><td>{trade.cancelled ? '해제' : '신고'}</td>
            <td>{showPrice(trade.price)}</td><td>{showPrice(baseline)}</td><td className={changeClass(change)}>{showChange(change)}</td>
          </tr>;
        })}</tbody>
      </table></div>
      {pageCount > 1 && <nav className="market-trade-pages" aria-label="실거래 내역 페이지">
        <button className="button subtle" type="button" aria-controls="market-trades-table" disabled={page === 0} onClick={() => setPage(page - 1)}>이전</button>
        <span role="status">{number(page + 1)} / {number(pageCount)} 페이지</span>
        <button className="button subtle" type="button" aria-controls="market-trades-table" disabled={page === pageCount - 1} onClick={() => setPage(page + 1)}>다음</button>
      </nav>}
    </> : <p className="market-empty-text">{available ? '공개된 계약 기록이 없습니다.' : '실거래 수집 자료가 없습니다.'}</p>}
  </section>;
}

function History({ history, type, selectedDate, selectDate }) {
  const [expanded, setExpanded] = useState(false);
  return <section className="market-panel" aria-labelledby="market-history-heading">
    <div className="market-panel-heading"><div><h2 id="market-history-heading">일별 기록</h2><p>{type.id}형 · 한국 시간</p></div></div>
    <div className="market-table-scroll"><table className="market-table">
      <thead><tr><th scope="col">기록일</th><th scope="col">매물 수</th><th scope="col">호가 범위</th><th scope="col">최근 30일 신고</th><th scope="col">최근 실거래</th><th scope="col">분양가 대비</th></tr></thead>
      <tbody>{(expanded ? history : history.slice(0, 12)).map(({ date, types }) => {
        const { listings, recentCount, price, change } = types[type.id];
        return <tr key={date} className={date === selectedDate ? 'market-active-day' : undefined}>
          <td><button type="button" className="market-date-button" aria-current={date === selectedDate ? 'date' : undefined} onClick={() => selectDate(date)}>{dateLabel(date)}</button></td>
          <td>{showCount(listings?.count)}</td><td><PriceRange low={listings?.low} high={listings?.high} /></td><td>{showCount(recentCount)}</td><td>{showPrice(price)}</td><td className={changeClass(change)}>{showChange(change)}</td>
        </tr>;
      })}</tbody>
    </table></div>
    {history.length > 12 && <button className="button subtle market-more" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? '최근 12개만 보기' : `기록 ${history.length}일 모두 보기`}</button>}
  </section>;
}

export default function Market() {
  const [data, setData] = useState(null);
  const [typeId, setTypeId] = useState('84B');
  const [action, setAction] = useState('load');
  const [message, setMessage] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    requestMarket('', { signal: controller.signal }).then(setData).catch(() => {
      if (!controller.signal.aborted) setMessage({ text: '집값 기록을 불러오지 못했습니다.', error: true });
    }).finally(() => { if (!controller.signal.aborted) setAction(null); });
    return () => controller.abort();
  }, []);

  async function refresh() {
    setAction('refresh');
    setMessage(null);
    try {
      const result = await requestMarket('/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      setData(result);
      setMessage(!result.saved
        ? { text: '모든 출처에서 자료를 가져오지 못했습니다. 다시 시도해 주세요.', error: true }
        : { text: result.issues.length ? '확인한 자료를 오늘 기록에 저장했습니다.' : '오늘 기록을 저장했습니다.' });
    } catch {
      setMessage({ text: '갱신 결과를 가져오지 못했습니다. 다시 시도해 주세요.', error: true });
    } finally {
      setAction(null);
    }
  }

  async function selectDate(date) {
    if (action || date === data?.snapshot?.date) return;
    setAction('load');
    setMessage(null);
    try {
      setData(await requestMarket(`?date=${encodeURIComponent(date)}`));
    } catch (error) {
      setMessage({ text: error.message, error: true });
    } finally {
      setAction(null);
    }
  }

  const snapshot = data?.snapshot;
  const type = MARKET_TYPES.find(({ id }) => id === typeId);
  const usesTypedListings = type.pyeong === TYPED_LISTING_PYEONG;
  const usedFallback = snapshot?.tradeSource === 'budongsan';
  const { trades, latest, recentCount, listings, change } = summarizeType(snapshot, type);
  const groupListings = usesTypedListings && !snapshot?.typedListings ? snapshot?.listings?.groups?.[TYPED_LISTING_PYEONG] : null;
  const baseline = latest ? supplyPrice(type, latest.floor) : null;
  return <div className="market">
    <div className="market-heading page-heading">
      <div><h1>집값 분석기</h1><p>운정 아이파크 포레스트 <span aria-hidden="true">·</span> 파주시 서패동</p></div>
      <button type="button" className="button primary" disabled={Boolean(action)} onClick={refresh}>
        <RefreshCw size={16} aria-hidden="true" className={action === 'refresh' ? 'market-spinning' : undefined} />
        {action === 'refresh' ? '갱신 중…' : '지금 갱신'}
      </button>
    </div>
    {message && <p className={`market-message${message.error ? ' market-error' : ''}`} role={message.error ? 'alert' : 'status'}>{message.text}</p>}
    {snapshot?.issues?.length > 0 && <p className="market-message market-error">이번 갱신에서 가져오지 못한 자료는 {snapshot.issues.join(', ')}입니다. 같은 날 앞서 수집한 자료는 화면에 남습니다.</p>}
    <div className="market-toolbar">
      <div className="market-types" aria-label="주택형 선택">
        {MARKET_TYPES.map(({ id }) => <button type="button" key={id} aria-pressed={id === typeId} onClick={() => setTypeId(id)}>{id}</button>)}
      </div>
      {snapshot && <SelectField aria-label="기록일 선택" value={snapshot.date} disabled={Boolean(action)} onChange={(event) => selectDate(event.target.value)}>
        {data.history.map(({ date }) => <option value={date} key={date}>{dateLabel(date)}</option>)}
      </SelectField>}
    </div>
    <div className="market-observation">
      <div className="market-type-summary"><strong>{type.id}형 <span>{type.area}㎡</span></strong><span>최초 분양가 <SupplyPriceRange type={type} /></span></div>
      {snapshot && <span>기록 {dateLabel(snapshot.date)} · {collectedTime.format(new Date(snapshot.collectedAt))}</span>}
    </div>
    {snapshot ? <>
      <dl className="market-metrics">
        <Metric label="매물 수" value={showCount(listings?.count)} detail={usesTypedListings
          ? listings ? `부톡 게시물 · ${dateLabel(listings.date)}` : '타입별 수집 기록 없음'
          : listings?.date ? `호가 기준일 ${dateLabel(listings.date)}` : '공개 매물 집계'} />
        <Metric label={usesTypedListings ? '호가 중간값' : '대표 호가'} value={showPrice(listings?.representative)} detail={<PriceRange low={listings?.low} high={listings?.high} />} />
        <Metric label="최근 유효 실거래" value={showPrice(latest?.price)} detail={latest ? `${dateLabel(latest.date)} · ${showFloor(latest.floor)} · 최근 30일 ${showCount(recentCount)}` : recentCount === null ? '수집 자료 없음' : `최근 30일 ${showCount(recentCount)}`} />
        <Metric label="실거래 최초 분양가 대비" value={showChange(change)} tone={changeClass(change)} detail={baseline ? <>{latest.floor}층{type.special && latest.floor >= 11 && ' 일반 라인'} 기준 {showPrice(baseline)}</> : '동일 주택형·층 구간 기준'} />
      </dl>
      {usesTypedListings && snapshot.typedListings && <dl className="market-listing-breakdown" aria-label="84㎡ 타입별 매물 수">
        {TYPED_LISTING_TYPES.map(({ id }) => <div key={id} className={type.id === id ? 'market-selected-type' : undefined}>
          <dt>{id}</dt><dd>{showCount(snapshot.typedListings[id]?.count)}</dd>
        </div>)}
      </dl>}
      {groupListings && <p className="market-listing-note">이 기록의 리치고 33평 합계 · {showCount(groupListings.count)} · 호가 <PriceRange low={groupListings.low} high={groupListings.high} /></p>}
      <ListingList type={type} snapshot={snapshot} />
      <MarketChart history={data.history} snapshot={snapshot} type={type} trades={trades} />
      <div className="market-details">
        <TradeTable key={`${type.id}-${snapshot.collectedAt}`} trades={trades} type={type} available={snapshot.trades !== null} />
        <Comparisons {...{ snapshot, type, latest }} />
      </div>
      <History history={data.history} type={type} selectedDate={snapshot.date} selectDate={selectDate} />
    </> : <section className="market-panel market-empty">
      <ChartNoAxesCombined size={30} aria-hidden="true" />
      <h2>{action === 'load' ? '집값 기록을 불러오는 중' : '아직 저장된 기록이 없어요'}</h2>
      <p>{action === 'refresh' ? '실거래와 매물 자료를 확인하고 있습니다.' : '지금 갱신을 누르면 한국 시간 기준 오늘의 기록을 저장합니다.'}</p>
    </section>}
    <SupplyPrices type={type} />
    <footer className="market-footer">
      <p>거래 통계는 해제 건을 제외한 공개 신고 기준입니다. 분양가 대비 등락률은 일반 라인의 층별 최초 공급금액을 기준으로 계산합니다.</p>
      <p>84A·84B·84C 매물 수는 부톡에 표시된 게시물 기준입니다. 호가 중간값은 가격이 있는 게시물로 계산합니다.</p>
      <div><SourceLink href={usedFallback ? TRADE_FALLBACK_URL : TRADE_URL}>실거래 · {usedFallback ? '부동산투데이' : '스탯노스'}(국토부 공개 자료)</SourceLink><SourceLink href={TYPED_LISTING_URL}>84㎡ 매물·호가 · 부톡</SourceLink><SourceLink href={LISTING_URL}>평형별 매물·호가 · 리치고</SourceLink><SourceLink href={NOTICE_URL}>최초 입주자모집공고</SourceLink></div>
    </footer>
  </div>;
}
