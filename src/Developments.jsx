import { useEffect, useState } from 'react';
import {
  Activity, ArrowDownUp, ArrowUpRight, CalendarDays, ChartNoAxesCombined, CircleHelp, ExternalLink, FileText,
  Hospital, MapPin, Newspaper, RefreshCw, TrainFront, TrainFrontTunnel, TrendingDown, TrendingUp,
} from 'lucide-react';
import { DEVELOPMENT_PRICE_TYPE, DEVELOPMENT_START_DATE, DEVELOPMENT_TOPICS } from '../shared/developmentTopics.js';
import { TRADE_FALLBACK_URL, TRADE_URL } from '../shared/market.js';
import { DEVELOPMENT_STATUS, DEVELOPMENT_TIMELINE, REVIEWED_DATE } from './developmentTimeline.js';
import { Money } from './ui.jsx';
import './developments.css';

const topicIcons = { rail: TrainFront, hospital: Hospital, samsung: TrainFrontTunnel };
const impactOptions = {
  positive: { label: '호재', icon: TrendingUp },
  negative: { label: '악재', icon: TrendingDown },
  watch: { label: '확인 필요', icon: CircleHelp },
};
const scopedEvents = DEVELOPMENT_TIMELINE.filter(({ date }) => date >= DEVELOPMENT_START_DATE);
const priceSources = {
  statnorth: { name: '스탯노스', url: TRADE_URL },
  budongsan: { name: '부동산투데이', url: TRADE_FALLBACK_URL },
};

function displayDate(date) {
  return date.replaceAll('-', '.');
}

function TopicStatus({ topic }) {
  const { title } = DEVELOPMENT_TOPICS[topic];
  const { stage, detail, next } = DEVELOPMENT_STATUS[topic];
  const Icon = topicIcons[topic];
  return <article className={`development-status ${topic}`}>
    <div className="development-status-heading">
      <span className="development-topic-icon"><Icon size={21} aria-hidden="true" /></span>
      <h2>{title}</h2>
    </div>
    <p className="development-stage">{stage}</p>
    <p className="development-status-detail">{detail}</p>
    <p className="development-next"><ArrowUpRight size={15} aria-hidden="true" /><strong>다음 확인</strong><span>{next}</span></p>
  </article>;
}

function TimelineEvent({ event }) {
  const { date, topic, impact, stage, title, summary, sources } = event;
  const { label, icon: ImpactIcon } = impactOptions[impact];
  return <li className={`development-event ${impact}`}>
    <div className="development-event-axis">
      <span className="development-event-marker" aria-hidden="true"><ImpactIcon size={16} /></span>
      <time className="development-event-date" dateTime={date}>
        <span>{date.slice(0, 4)}</span><span>{displayDate(date.slice(5))}</span>
      </time>
    </div>
    <article className="development-event-card">
      <div className="development-event-meta">
        <span className={`development-impact ${impact}`}>{label}</span>
        <span className="development-event-topic">{DEVELOPMENT_TOPICS[topic].keyword}</span>
        <span className="development-event-stage">{stage}</span>
      </div>
      <h3>{title}</h3>
      <p>{summary}</p>
      <ul className="development-sources" aria-label="공식 자료 및 관련 기사">
        {sources.map(({ name, url }) => <li key={url}>
          <a href={url} target="_blank" rel="noreferrer"><ExternalLink size={13} aria-hidden="true" />{name}</a>
        </li>)}
      </ul>
    </article>
  </li>;
}

function MonthlyPrice({ entry }) {
  const { month, value, count, partial } = entry;
  const [year, monthNumber] = month.split('-');
  return <li className="development-price">
    <article className="development-price-card">
      <ChartNoAxesCombined className="development-price-icon" size={20} aria-hidden="true" />
      <div>
        <h3><time dateTime={month}>{year}년 {Number(monthNumber)}월</time> 집값 시세</h3>
        <p>{DEVELOPMENT_PRICE_TYPE} 분양권{count !== null && ` · ${count}건`}{partial && ' · 집계 중'}</p>
      </div>
      <strong className="development-price-value">
        {value !== null ? <Money value={value} /> : count === 0 ? '확인된 거래 없음' : '자료 없음'}
      </strong>
    </article>
  </li>;
}

function RelatedNews({ topic }) {
  const [news, setNews] = useState(null);
  const [loading, setLoading] = useState(false);
  const articles = news?.articles.filter((article) => topic === 'all' || article.topic === topic) ?? [];
  const unavailable = news?.unavailable.filter((key) => topic === 'all' || key === topic) ?? [];

  async function loadNews() {
    setLoading(true);
    try {
      const response = await fetch('/api/developments/news');
      if (!response.ok) throw new Error('Unable to load news');
      const result = await response.json();
      setNews(result);
    } catch {
      setNews((previous) => ({ articles: previous?.articles ?? [], unavailable: Object.keys(DEVELOPMENT_TOPICS) }));
    } finally {
      setLoading(false);
    }
  }

  return <aside className="development-news" aria-labelledby="development-news-heading">
    <div className="development-news-heading">
      <Newspaper size={19} aria-hidden="true" />
      <h2 id="development-news-heading">관련 기사</h2>
    </div>
    <p>Google 뉴스에서 키워드별 최신 기사를 가져옵니다. 기사 원문에서 세부 내용을 확인할 수 있습니다.</p>
    <button className="button secondary development-news-button" type="button" onClick={loadNews} disabled={loading}>
      <RefreshCw size={15} aria-hidden="true" />{loading ? '기사 불러오는 중…' : news ? '기사 다시 가져오기' : '최신 기사 가져오기'}
    </button>
    <div role="status" className="development-news-message">
      {!loading && unavailable.length > 0 && <p>{unavailable.map((key) => DEVELOPMENT_TOPICS[key].keyword).join(' · ')} 기사를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>}
      {!loading && news && unavailable.length === 0 && articles.length === 0 && <p>현재 가져온 관련 기사가 없습니다.</p>}
    </div>
    {articles.length > 0 && <ul className="development-news-list">
      {articles.map(({ url, title, date, source, topic: articleTopic }) => <li key={`${articleTopic}:${url}`}>
        <a href={url} target="_blank" rel="noreferrer">{title}<ExternalLink size={13} aria-hidden="true" /></a>
        <div>{DEVELOPMENT_TOPICS[articleTopic].keyword} · {source} · <time dateTime={date}>{displayDate(date)}</time></div>
      </li>)}
    </ul>}
  </aside>;
}

export default function Developments() {
  const [topic, setTopic] = useState('all');
  const [impact, setImpact] = useState('all');
  const [order, setOrder] = useState('latest');
  const [prices, setPrices] = useState(null);
  const [priceError, setPriceError] = useState(false);
  const [priceRequest, setPriceRequest] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function loadPrices() {
      try {
        const response = await fetch('/api/developments/prices', { signal: controller.signal });
        if (!response.ok) throw new Error('Unable to load prices');
        setPrices(await response.json());
      } catch {
        if (!controller.signal.aborted) setPriceError(true);
      }
    }
    loadPrices();
    return () => controller.abort();
  }, [priceRequest]);

  const selectedTopicEvents = scopedEvents.filter((event) => topic === 'all' || event.topic === topic);
  const counts = Object.fromEntries(Object.keys(impactOptions).map((key) => [key, selectedTopicEvents.filter((event) => event.impact === key).length]));
  const events = selectedTopicEvents.filter((event) => impact === 'all' || event.impact === impact);
  const rows = [...events, ...(prices?.months ?? [])].sort((left, right) => {
    const chronological = left.date.localeCompare(right.date) || Number(Boolean(left.month)) - Number(Boolean(right.month));
    return order === 'latest' ? -chronological : chronological;
  });
  const priceSource = priceSources[prices?.tradeSource];

  return <div className="developments">
    <header className="development-heading">
      <div>
        <p className="development-location"><MapPin size={15} aria-hidden="true" />운정 아이파크 포레스트</p>
        <h1>호재 분석기</h1>
        <p className="development-intro">3호선 파주 연장 · 조선대병원 파주 유치 · GTX-A 삼성역 개통</p>
      </div>
      <p className="development-review"><CalendarDays size={15} aria-hidden="true" />자료 확인 <time dateTime={REVIEWED_DATE}>{displayDate(REVIEWED_DATE)}</time></p>
    </header>

    <section className="development-overview" aria-label="관심 사업의 현재 단계">
      {Object.keys(DEVELOPMENT_TOPICS).map((key) => <TopicStatus key={key} topic={key} />)}
    </section>

    <div className="development-layout">
      <section className="development-history" aria-labelledby="development-timeline-heading">
        <div className="development-history-heading">
          <h2 id="development-timeline-heading"><Activity size={21} aria-hidden="true" />사업 타임라인</h2>
          <label className="development-sort">
            <ArrowDownUp size={15} aria-hidden="true" />
            <select aria-label="날짜 정렬" value={order} onChange={(event) => setOrder(event.target.value)}>
              <option value="latest">최신순</option>
              <option value="earliest">오래된순</option>
            </select>
          </label>
        </div>
        <div className="development-filters">
          <div className="development-topic-filters" role="group" aria-label="키워드">
            <button type="button" aria-pressed={topic === 'all'} onClick={() => setTopic('all')}>전체 키워드</button>
            {Object.entries(DEVELOPMENT_TOPICS).map(([key, { keyword }]) =>
              <button key={key} type="button" aria-pressed={topic === key} onClick={() => setTopic(key)}>{keyword}</button>)}
          </div>
          <div className="development-impact-filters" role="group" aria-label="호재·악재 분류">
            <button type="button" aria-pressed={impact === 'all'} onClick={() => setImpact('all')}>전체 <span>{selectedTopicEvents.length}</span></button>
            {Object.entries(impactOptions).map(([key, { label }]) =>
              <button key={key} type="button" className={key} aria-pressed={impact === key} onClick={() => setImpact(key)}>
                <span className="development-filter-dot" aria-hidden="true" />{label} <span>{counts[key]}</span>
              </button>)}
          </div>
        </div>
        <div className="development-history-note">
          <p>{displayDate(DEVELOPMENT_START_DATE)}부터 · {DEVELOPMENT_PRICE_TYPE} 분양권 월별 실거래 중간값 · 계약일 기준 · 취소 거래 제외</p>
          {prices?.asOf && <p>시세 자료 {displayDate(prices.asOf)} 기준{prices.cached && ' · 저장된 기록'}
            {priceSource && <> · <a href={priceSource.url} target="_blank" rel="noreferrer">{priceSource.name}</a></>}
          </p>}
        </div>
        {(!prices || priceError || !prices.asOf) && <div className="development-price-status" role="status">
          {priceError || (prices && !prices.asOf) ? <>
            <span>월별 시세를 불러오지 못했습니다.</span>
            <button className="button subtle" type="button" onClick={() => { setPrices(null); setPriceError(false); setPriceRequest((attempt) => attempt + 1); }}>다시 시도</button>
          </> : '월별 시세를 불러오는 중입니다.'}
        </div>}
        {events.length === 0 && <div className="development-empty" role="status"><FileText size={22} aria-hidden="true" /><p>조건에 맞는 사업 소식이 없습니다.</p></div>}
        {rows.length > 0 && <ol className="development-timeline" aria-label="사업 소식과 월별 집값 시세" role="list">
          {rows.map((row) => row.month ? <MonthlyPrice entry={row} key={row.month} /> : <TimelineEvent event={row} key={row.id} />)}
        </ol>}
      </section>
      <RelatedNews topic={topic} />
    </div>
  </div>;
}
