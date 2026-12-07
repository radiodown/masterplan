import tls from 'node:tls';
import { DEVELOPMENT_START_DATE, DEVELOPMENT_TOPICS } from '../shared/developmentTopics.js';
import { dateBefore } from '../shared/market.js';

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const dateInSeoul = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });

function field(xml, name) {
  const value = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))?.[1].trim() ?? '';
  if (value.startsWith('<![CDATA[') && value.endsWith(']]>')) return value.slice(9, -3);
  return value.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(amp|lt|gt|quot|apos));/gi, (match, decimal, hex, named) => {
    if (named) return entities[named.toLowerCase()];
    const code = decimal ? Number(decimal) : Number.parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
}

async function fetchArticles(topic, query) {
  const params = new URLSearchParams({
    hl: 'ko', gl: 'KR', ceid: 'KR:ko', q: `${query} after:${dateBefore(DEVELOPMENT_START_DATE, 1)}`,
  });
  const response = await fetch(`https://news.google.com/rss/search?${params}`, {
    redirect: 'error',
    signal: AbortSignal.timeout(6500),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const xml = await response.text();
  if (!xml.includes('<channel>') || !xml.includes('</rss>')) throw new Error('Invalid RSS');

  const articles = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const source = field(item, 'source');
    const headline = field(item, 'title');
    const suffix = ` - ${source}`;
    const title = source && headline.endsWith(suffix) ? headline.slice(0, -suffix.length) : headline;
    const published = Date.parse(field(item, 'pubDate'));
    const url = field(item, 'link');
    if (!title || !source || !Number.isFinite(published) || !url.startsWith('https://news.google.com/rss/articles/')) continue;
    const date = dateInSeoul.format(published);
    if (date >= DEVELOPMENT_START_DATE) articles.push({ topic, title, source, url, published, date });
  }

  const seen = new Set();
  return articles.sort((left, right) => right.published - left.published).filter(({ title }) => {
    const key = title.replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 5);
}

let loadedTrust = false;

export async function getDevelopmentNews() {
  if (!loadedTrust && process.platform === 'win32' && tls.getCACertificates && tls.setDefaultCACertificates) {
    tls.setDefaultCACertificates([...tls.getCACertificates('default'), ...tls.getCACertificates('system')]);
    loadedTrust = true;
  }

  const topics = Object.entries(DEVELOPMENT_TOPICS);
  const results = await Promise.allSettled(topics.map(([topic, { newsQuery }]) => fetchArticles(topic, newsQuery)));
  const articles = results.flatMap((result) => result.status === 'fulfilled' ? result.value : []);
  return {
    articles: articles.sort((left, right) => right.published - left.published),
    unavailable: topics.filter((_, index) => results[index].status === 'rejected').map(([topic]) => topic),
  };
}
