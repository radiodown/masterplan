import express from 'express';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculatePlan, PlanError } from '../shared/calculate.js';
import { makeDefaultPlan, MAX_PRIVATE_LOAN_AMOUNT } from '../shared/project.js';
import { createMarket } from './market.js';
import { getDevelopmentNews } from './developmentNews.js';
import { getDevelopmentPrices } from './developmentPrices.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const dataPath = resolve(process.env.FOREST_PLAN_DATA_FILE || join(root, '.data', 'plan.json'));
const market = createMarket(join(dirname(dataPath), 'market.json'));
const app = express();
const server = createServer(app);
const development = process.argv.includes('--dev');
let writes = Promise.resolve();

app.disable('x-powered-by');
app.use(express.json({ limit: '128kb' }));
app.use('/api', (_request, response, next) => {
  response.set('Cache-Control', 'no-store');
  next();
});

app.post('/api/studio/cache', (_request, response) => {
  response.set('Clear-Site-Data', '"cache"').status(204).end();
});

app.get('/api/plan', async (_request, response) => {
  let plan;
  try {
    plan = JSON.parse(await readFile(dataPath, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    plan = makeDefaultPlan();
  }
  const savedPrivateAmount = plan?.repayment?.privateAmount;
  if (Number.isSafeInteger(savedPrivateAmount) && savedPrivateAmount > MAX_PRIVATE_LOAN_AMOUNT) {
    plan.repayment.privateAmount = MAX_PRIVATE_LOAN_AMOUNT;
  }
  response.json({ plan, summary: calculatePlan(plan) });
});

app.put('/api/plan', async (request, response) => {
  if (!request.is('application/json')) {
    response.status(415).json({ error: 'JSON 형식으로 보내 주세요.' });
    return;
  }
  const plan = request.body;
  const summary = calculatePlan(plan);
  const save = writes.then(async () => {
    await mkdir(dirname(dataPath), { recursive: true });
    const temporaryPath = `${dataPath}.tmp`;
    await writeFile(temporaryPath, JSON.stringify(plan, null, 2), { mode: 0o600 });
    await rename(temporaryPath, dataPath);
  });
  writes = save.catch(() => {});
  await save;
  response.json({ plan, summary });
});

app.get('/api/market', async (request, response) => {
  const date = request.query.date;
  if (date !== undefined && (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date))) {
    response.status(400).json({ error: '기록 날짜를 확인해 주세요.' });
    return;
  }
  response.json(await market.get(date));
});

app.post('/api/market/refresh', async (request, response) => {
  if (!request.is('application/json')) {
    response.status(415).json({ error: 'JSON 형식으로 보내 주세요.' });
    return;
  }
  response.json(await market.refresh());
});

app.get('/api/developments/news', async (_request, response) => {
  response.json(await getDevelopmentNews());
});

app.get('/api/developments/prices', async (_request, response) => {
  response.json(await getDevelopmentPrices(market));
});

app.use('/api', (_request, response) => response.status(404).json({ error: '요청한 API를 찾을 수 없습니다.' }));
if (development) {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    root,
    // Node's watch mode restarts when Vite removes its bundled config file.
    configLoader: 'native',
    server: { middlewareMode: true, hmr: { server } },
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(join(root, 'dist')));
}
app.use((error, _request, response, _next) => {
  if (error instanceof PlanError || error.status === 400) {
    response.status(400).json({ error: error instanceof PlanError ? error.message : '입력 형식을 확인해 주세요.' });
    return;
  }
  console.error(error.message);
  response.status(500).json({ error: '서버에서 계획을 처리하지 못했습니다.' });
});

const port = Number(process.env.FOREST_PLAN_PORT || (development ? 5174 : 4174));
server.listen(port, '127.0.0.1', () => console.log(`포레스트 플랜 · http://127.0.0.1:${port}`));
