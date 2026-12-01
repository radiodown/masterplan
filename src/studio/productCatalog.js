export const furnishingTypes = {
  sofa: { name: '소파', color: '#728b78' },
  bed: { name: '침대', color: '#b39a77' },
  table: { name: '테이블', color: '#b07e57' },
  desk: { name: '책상', color: '#a78361' },
  closet: { name: '옷장', color: '#a5a689' },
  console: { name: 'TV장', color: '#92876e' },
  chair: { name: '의자', color: '#bd9c70' },
  shelf: { name: '책장·선반', color: '#c2bdad' },
  drawers: { name: '서랍장', color: '#b8af9e' },
  lamp: { name: '조명', color: '#e8ae72' },
  fridge: { name: '냉장고', color: '#839699' },
  laundry: { name: '세탁·건조기', color: '#b6a692' },
  robot: { name: '로봇청소기', color: '#bbb0a3' },
  custom: { name: '사용자 가구', color: '#a88979' },
};

export const customSize = [1000, 600, 800];

// 제조사 제품 페이지에 표기된 외형 치수를 가로 × 깊이 × 높이(mm) 순서로 기록합니다.
export const products = {
  '694.828.31': {
    brand: 'IKEA', type: 'sofa', model: 'kivik', name: '쉬비크 3인 소파', size: [2280, 950, 830], color: '#596063',
    finish: '트레순드 앤트러싸이트', url: 'https://www.ikea.com/kr/ko/p/kivik-3-seat-sofa-tresund-anthracite-s69482831/',
  },
  '194.405.94': {
    brand: 'IKEA', type: 'sofa', model: 'kivik', name: '쉬비크 2인 소파', size: [1900, 950, 830], color: '#a89c8c',
    finish: '티블레뷔 베이지/그레이', url: 'https://www.ikea.com/kr/ko/p/kivik-2-seat-sofa-tibbleby-beige-grey-s19440594/',
  },
  '890.052.64': {
    brand: 'IKEA', type: 'bed', model: 'malm', name: '말름 침대 프레임', size: [1660, 2090, 1000], color: '#ede7db',
    finish: '화이트 · 150 × 200 cm 매트리스용', url: 'https://www.ikea.com/kr/ko/p/malm-bed-frame-high-white-s89005264/',
  },
  '803.657.17': {
    brand: 'IKEA', type: 'table', model: 'lisabo', name: '리사보 4인 식탁', size: [1400, 780, 740], color: '#c6a375',
    finish: '물푸레무늬목', url: 'https://www.ikea.com/kr/ko/p/lisabo-table-ash-veneer-80365717/',
  },
  '704.499.06': {
    brand: 'IKEA', type: 'table', model: 'lack', name: '라크 커피테이블', size: [900, 550, 450], color: '#f0ebe2',
    finish: '화이트', url: 'https://www.ikea.com/kr/ko/p/lack-coffee-table-white-70449906/',
  },
  '803.542.76': {
    brand: 'IKEA', type: 'desk', model: 'micke', name: '미케 책상', size: [1050, 500, 750], color: '#edeee8',
    finish: '화이트', url: 'https://www.ikea.com/kr/ko/p/micke-desk-white-80354276/',
  },
  '104.079.28': {
    brand: 'IKEA', type: 'closet', model: 'brimnes', name: '브림네스 3도어 옷장', size: [1170, 500, 1900], color: '#ece8df',
    finish: '화이트', url: 'https://www.ikea.com/kr/ko/p/brimnes-wardrobe-with-3-doors-white-10407928/',
  },
  '902.945.26': {
    brand: 'IKEA', type: 'console', model: 'besta', name: '베스토 TV장', size: [1800, 400, 380], color: '#eae6df',
    finish: '화이트 · 도어 미포함 프레임', url: 'https://www.ikea.com/kr/ko/p/besta-tv-bench-white-90294526/',
  },
  '804.572.36': {
    brand: 'IKEA', type: 'chair', model: 'lisabo-chair', name: '리사보 식탁 의자', size: [460, 510, 800], color: '#c8aa7c',
    finish: '물푸레나무 · 좌면 높이 450 mm', url: 'https://www.ikea.com/kr/ko/p/lisabo-chair-ash-80457236/',
  },
  '192.407.88': {
    brand: 'IKEA', type: 'chair', model: 'poang', name: '포엥 암체어', size: [680, 830, 1000], color: '#c7bba5',
    finish: '자작나무 무늬목 · 크니사 라이트베이지', url: 'https://www.ikea.com/kr/ko/p/poaeng-armchair-birch-veneer-knisa-light-beige-s19240788/',
  },
  '004.119.97': {
    brand: 'IKEA', type: 'table', model: 'gladom', name: '글라돔 트레이 테이블', size: [450, 450, 530], color: '#454741',
    finish: '블랙 · 분리형 스틸 트레이', url: 'https://www.ikea.com/kr/ko/p/gladom-tray-table-black-00411997/',
  },
  '703.518.86': {
    brand: 'IKEA', type: 'shelf', model: 'kallax', name: '칼락스 4칸 선반', size: [765, 390, 765], color: '#e6e2da',
    finish: '화이트 · 양쪽이 열린 2 × 2칸', url: 'https://www.ikea.com/kr/ko/p/kallax-shelving-unit-white-70351886/',
  },
  '005.220.47': {
    brand: 'IKEA', type: 'shelf', model: 'billy', name: '빌리 책장', size: [800, 280, 2020], color: '#ebe7df',
    finish: '화이트 · 높이 조절 선반', url: 'https://www.ikea.com/kr/ko/p/billy-bookcase-white-00522047/',
  },
  '404.735.49': {
    brand: 'IKEA', type: 'drawers', model: 'alex', name: '알렉스 5단 서랍장', size: [360, 580, 700], color: '#e6e7df',
    finish: '화이트 · 손잡이 홈이 있는 서랍', url: 'https://www.ikea.com/kr/ko/p/alex-drawer-unit-white-40473549/',
  },
  '0039070A': {
    brand: 'Artemide', type: 'lamp', model: 'nessino', name: '네시노 테이블 램프', size: [320, 320, 223], color: '#f17425',
    mount: 'surface', baseDiameter: 125, finish: 'Nessino · 오렌지 폴리카보네이트',
    url: 'https://www.artemide.com/en/subfamily/23264/nessino',
  },
  A011800: {
    brand: 'Artemide', type: 'lamp', model: 'tolomeo-micro', name: '톨로메오 마이크로 데스크 램프', size: [450, 170, 370], color: '#b5b9b8',
    mount: 'surface', baseDiameter: 170, baseOffsetX: -140, finish: 'Tolomeo Micro · 알루미늄 · 도면 기본 자세',
    url: 'https://www.artemide.com/en/subfamily/1834025/tolomeo-micro-table',
  },
  '1640W10APP': {
    brand: 'Artemide', type: 'lamp', model: 'ilio', name: '일리오 플로어 램프', size: [300, 300, 1750], color: '#ad3f35',
    mount: 'floor', finish: 'Ilio · 레드 · 상향 간접광', url: 'https://www.artemide.com/en/subfamily/1548185/ilio',
  },
  '1053010A': {
    brand: 'Artemide', type: 'lamp', model: 'castore', name: '카스토레 25 펜던트', size: [250, 250, 720], color: '#f4ede0',
    mount: 'ceiling', maxDrop: 2220, finish: 'Castore 25 · 화이트 블로운 글라스', url: 'https://www.artemide.com/en/subfamily/24759/castore-sospensione',
  },
  RF60DB9KF201: {
    brand: '삼성전자', type: 'fridge', name: '비스포크 키친핏 615L', size: [912, 683, 1853], color: '#e6e3da',
    finish: '코타 화이트 · 본체 규격', url: 'https://www.samsung.com/sec/support/model/RF60DB9KF201/',
  },
  RF85C90F101: {
    brand: '삼성전자', type: 'fridge', name: '비스포크 4도어 875L', size: [912, 930, 1853], color: '#e6e3da',
    finish: '코타 화이트 · 프리스탠딩', url: 'https://www.samsung.com/sec/support/model/RF85C90F101/',
  },
  WF25CB8890BB: {
    brand: '삼성전자', type: 'laundry', listed: false, name: '비스포크 AI 세탁기 25kg', size: [686, 875, 984], color: '#cbbba8',
    finish: '새틴 라이트베이지', url: 'https://www.samsung.com/sec/support/model/WF25CB8890BB/',
  },
  DV22DB8890BB: {
    brand: '삼성전자', type: 'laundry', listed: false, name: '비스포크 AI 건조기 22kg', size: [686, 872, 984], color: '#cbbba8',
    finish: '새틴 라이트베이지', url: 'https://www.samsung.com/sec/support/model/DV22DB8890BB/',
  },
  WF2522HDEEE: {
    brand: '삼성전자', type: 'laundry', listed: false, tower: true, name: '비스포크 AI 원바디 25/22kg', size: [686, 875, 1890], color: '#aa9f92',
    finish: '그레이지 · 직렬 구성', url: 'https://www.samsung.com/sec/support/model/WF2522HDEEE/',
  },
  WH90F2522AAHS: {
    brand: '삼성전자', type: 'laundry', tower: true, name: '비스포크 AI 원바디 25/22kg', size: [686, 875, 1890], color: '#545757',
    finish: '다크스틸 · 177.8 mm LCD · 상하 결합형', url: 'https://www.samsung.com/sec/support/model/WH90F2522AAHS/',
  },
  VR7MD97716G: {
    brand: '삼성전자', type: 'robot', name: '비스포크 AI 스팀', size: [445, 510, 547], color: '#b8aca0',
    finish: '새틴 그레이지 · 본체와 스테이션 포함', url: 'https://www.samsung.com/sec/support/model/VR7MD97716G/',
  },
};

export function productOf({ productId, type }) {
  const product = products[productId];
  return product?.type === type ? product : undefined;
}

export function furnishingColor(item) {
  return productOf(item)?.color ?? furnishingTypes[item.type].color;
}

export function productDimensions([width, depth, height]) {
  return { width, depth, height };
}

export function modelPatch(productId) {
  const { type, name, size } = products[productId];
  return { productId, type, name, ...productDimensions(size) };
}
