import { fridgeColumns, fridgeSetId, fridgeSetSize } from './bespokeColumns.js';
import { tizioProducts } from './tizioSizes.js';
import { tolomeoProducts } from './tolomeoSizes.js';
import { jatteboProducts } from './jatteboCovers.js';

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
  dishwasher: { name: '식기세척기', color: '#e7e7e4' },
  speaker: { name: '스피커', color: '#34363a' },
  amplifier: { name: '앰프', color: '#835d46' },
  rug: { name: '러그', color: '#cfc0a3' },
  art: { name: '액자', color: '#c9a46a' },
  plant: { name: '화분', color: '#6f7d4f' },
  custom: { name: '사용자 가구', color: '#a88979' },
};

export const customSize = [1000, 600, 800];

export const roundRugId = 'round-pile-rug';
export const rugTones = [
  { id: 'milk', label: '밀크 화이트', color: '#f3eee5' },
  { id: 'oatmeal', label: '오트밀 베이지', color: '#d7c4a8', hint: '월넛 가구에 추천하는 따뜻한 베이지' },
  { id: 'greige', label: '웜 그레이지', color: '#b8afa4' },
  { id: 'sage', label: '세이지 그린', color: '#a5af98' },
];

export function rugToneOf(item) {
  return rugTones.find(tone => tone.id === item.rugTone) ?? rugTones[0];
}

export const onebodyColorOptions = [
  { id: 'WH90F2522BBHW', label: '화이트' },
  { id: 'WH90F2522AAHS', label: '다크스틸' },
];

const lintonCabinet = {
  brand: 'Wharfedale', type: 'speaker', model: 'linton-85', name: '와피데일 린톤 85 월넛',
  size: [300, 360, 565], cabinet: [300, 330, 565], color: '#754c39', mount: 'surface', baseOffsetZ: 15,
  removableGrille: true, finish: 'Linton 85th Anniversary · 월넛 무늬목 · 3웨이 · 본체 1통',
  url: 'https://www.wharfedale.co.uk/products/linton?variant=49337422381404',
  stand: { size: [300, 330, 437], url: 'https://www.wharfedale.co.uk/products/linton-stands?variant=49337436012892' },
};

const cereshomeOak = '#c5a077';

// 제조사 제품 페이지에 표기된 외형 치수를 가로 × 깊이 × 높이(mm) 순서로 기록합니다.
export const products = {
  '694.828.31': {
    brand: 'IKEA', type: 'sofa', model: 'kivik', listed: false, name: '쉬비크 3인 소파', size: [2280, 950, 830], color: '#596063',
    finish: '트레순드 앤트러싸이트', url: 'https://www.ikea.com/kr/ko/p/kivik-3-seat-sofa-tresund-anthracite-s69482831/',
  },
  '194.405.94': {
    brand: 'IKEA', type: 'sofa', model: 'kivik', listed: false, name: '쉬비크 2인 소파', size: [1900, 950, 830], color: '#a89c8c',
    finish: '티블레뷔 베이지/그레이', url: 'https://www.ikea.com/kr/ko/p/kivik-2-seat-sofa-tibbleby-beige-grey-s19440594/',
  },
  ...jatteboProducts,
  '890.052.64': {
    brand: 'IKEA', type: 'bed', model: 'malm', name: '말름 침대 프레임', size: [1660, 2090, 1000], color: '#ede7db',
    finish: '화이트 · 150 × 200 cm 매트리스용', url: 'https://www.ikea.com/kr/ko/p/malm-bed-frame-high-white-s89005264/',
  },
  '803.657.17': {
    brand: 'IKEA', type: 'table', model: 'lisabo', listed: false, name: '리사보 4인 식탁', size: [1400, 780, 740], color: '#c6a375',
    finish: '물푸레무늬목', url: 'https://www.ikea.com/kr/ko/p/lisabo-table-ash-veneer-80365717/',
  },
  '604.678.87': {
    brand: 'IKEA', type: 'table', model: 'stenared', name: '스테나레드 4인 식탁', size: [1400, 750, 740], color: '#f1efeb',
    finish: '스톤 효과 석영 상판 · 투명 래커 마감 대나무 프레임',
    url: 'https://www.ikea.com/kr/ko/p/stenared-dining-table-stone-effect-quartz-bamboo-60467887/',
  },
  '704.499.06': {
    brand: 'IKEA', type: 'table', model: 'lack', name: '라크 커피테이블', size: [900, 550, 450], color: '#f0ebe2',
    finish: '화이트', url: 'https://www.ikea.com/kr/ko/p/lack-coffee-table-white-70449906/',
  },
  '005.865.53': {
    brand: 'IKEA', type: 'table', model: 'stockholm-glass-table', shape: 'round', name: '스톡홀름 2025 커피테이블',
    size: [970, 970, 380], color: '#d4b17e', finish: 'STOCKHOLM 2025 · 참나무무늬목 · 강화유리',
    url: 'https://www.ikea.com/kr/ko/p/stockholm-2025-coffee-table-oak-veneer-glass-00586553/',
  },
  '005.414.23': {
    brand: 'IKEA', type: 'table', model: 'holmerud', name: '홀메루드 보조테이블', size: [805, 305, 520], color: '#d9ba94',
    finish: 'HOLMERUD · 참나무무늬 포일 · 오픈 선반',
    url: 'https://www.ikea.com/kr/ko/p/holmerud-side-table-oak-effect-00541423/',
  },
  P0000FLU000A: {
    brand: '세레스홈', type: 'table', model: 'bene-console', shape: 'capsule', name: '베네 오크 슬림테이블 1400',
    size: [1400, 340, 730], color: cereshomeOak, finish: '타원형 · 화이트 오크 천연 무늬목 · 자작나무',
    pedestal: { diameter: 210, centers: [-450, 450], topThickness: 22 },
    url: 'https://www.cereshome.co.kr/product/detail.html?product_no=3686&item_code=P0000FLU000A',
    modelFile: '/models/CERESHOME-Bene-Oak-Slim-Table-1400.glb',
  },
  '803.542.76': {
    brand: 'IKEA', type: 'desk', model: 'micke', name: '미케 책상', size: [1050, 500, 750], color: '#edeee8',
    finish: '화이트', url: 'https://www.ikea.com/kr/ko/p/micke-desk-white-80354276/',
  },
  '104.079.28': {
    brand: 'IKEA', type: 'closet', model: 'brimnes', listed: false, name: '브림네스 3도어 옷장', size: [1170, 500, 1900], color: '#ece8df',
    finish: '화이트', url: 'https://www.ikea.com/kr/ko/p/brimnes-wardrobe-with-3-doors-white-10407928/',
  },
  '902.945.26': {
    brand: 'IKEA', type: 'console', model: 'besta', listed: false, name: '베스토 TV장', size: [1800, 400, 380], color: '#eae6df',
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
  '106.243.33': {
    brand: 'IKEA', type: 'chair', model: 'ekenaset', name: '에케네세트 암체어', size: [650, 740, 750],
    color: '#d6cbbf', frameColor: '#b99a70', finish: 'EKENÄSET · 참나무무늬 자작나무 · 실란다 라이트베이지',
    modelFile: '/models/IKEA-EKENASET-106.243.33.glb',
    url: 'https://www.ikea.com/kr/ko/p/ekenaeset-armchair-oak-effect-kilanda-light-beige-10624333/',
  },
  P0000FKH000D: {
    brand: '세레스홈', type: 'chair', model: 'esel-stool', shape: 'round', name: '에셀 오크 스툴의자',
    size: [300, 300, 430], color: cereshomeOak, finish: '원형 좌판 · 화이트 오크 천연 무늬목 · E0 MDF',
    pedestal: { diameter: 220, centers: [0], topThickness: 26 },
    url: 'https://www.cereshome.co.kr/product/detail.html?product_no=3647&item_code=P0000FKH000D',
    modelFile: '/models/CERESHOME-Esel-Oak-Stool.glb',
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
    brand: 'IKEA', type: 'shelf', model: 'billy', listed: false, name: '빌리 책장', size: [800, 280, 2020], color: '#ebe7df',
    finish: '화이트 · 높이 조절 선반', url: 'https://www.ikea.com/kr/ko/p/billy-bookcase-white-00522047/',
  },
  '404.735.49': {
    brand: 'IKEA', type: 'drawers', model: 'alex', listed: false, name: '알렉스 5단 서랍장', size: [360, 580, 700], color: '#e6e7df',
    finish: '화이트 · 손잡이 홈이 있는 서랍', url: 'https://www.ikea.com/kr/ko/p/alex-drawer-unit-white-40473549/',
  },
  '0039070A': {
    brand: 'Artemide', type: 'lamp', model: 'nessino', name: '네시노 테이블 램프', size: [320, 320, 223], color: '#f17425',
    mount: 'surface', baseDiameter: 125, finish: 'Nessino · 오렌지 폴리카보네이트',
    url: 'https://www.artemide.com/en/subfamily/23264/nessino',
  },
  LH65MAP: {
    brand: 'Lexon', type: 'lamp', model: 'mina-l', name: '렉슨 미나 L', shape: 'round',
    size: [140, 140, 170], mount: 'surface', baseDiameter: 88, color: '#dfe1e3',
    finish: 'Mina L · 실버 알루미늄 · 유백색 ABS', url: 'https://lexon-design.com/kr/mina-l',
    lights: [{ position: [0, 133 / 170, 0], color: 0xffdf9b, intensity: 1.3, reach: 1.2 }],
  },
  ...tolomeoProducts,
  ...tizioProducts,
  '1640W10APP': {
    brand: 'Artemide', type: 'lamp', model: 'ilio', listed: false, name: '일리오 플로어 램프', size: [300, 300, 1750], color: '#ad3f35',
    mount: 'floor', finish: 'Ilio · 레드 · 상향 간접광', url: 'https://www.artemide.com/en/subfamily/1548185/ilio',
  },
  '1053010A': {
    brand: 'Artemide', type: 'lamp', model: 'castore', name: '카스토레 25 펜던트', size: [250, 250, 720], color: '#f4ede0',
    mount: 'ceiling', maxDrop: 2220, finish: 'Castore 25 · 화이트 블로운 글라스', url: 'https://www.artemide.com/en/subfamily/24759/castore-sospensione',
  },
  '904.597.15': {
    brand: 'IKEA', type: 'lamp', model: 'isjakt', name: '이샥트 플로어스탠드·독서등', size: [500, 240, 1800], color: '#c8c3ba',
    mount: 'floor', baseDiameter: 240, baseOffsetX: -105, finish: 'ISJAKT · 니켈 도금 · 상향등과 독서등 · 2700 K',
    url: 'https://www.ikea.com/kr/ko/p/isjakt-led-floor-uplighter-reading-lamp-dimmable-nickel-plated-90459715/',
    // 제품 사진의 기본 자세를 기준으로 한 발광면 중심과 지름(mm), 독서등 기울기(°).
    heads: { upper: { x: -140, diameter: 220 }, reading: { x: 200, diameter: 100, height: 1015, tilt: -10 } },
  },
  // 기존 배치에도 쓰이는 가구. 실제 제품은 공식 치수를, '제안' 품목은 추천 크기를 기록합니다.
  '604.927.83': {
    brand: 'IKEA', collection: 'library', type: 'shelf', model: 'billy', listed: false, bodyFinish: 'wood', books: true,
    name: '빌리 책장 · 오크무늬', size: [800, 280, 2020], color: '#b38b5f',
    finish: '오크무늬 · 높이 연장 없이 2.3 m 천장에 맞춤', url: 'https://www.ikea.com/kr/ko/search/?q=billy%20oak',
  },
  '904.773.85': {
    brand: 'IKEA', collection: 'library', type: 'shelf', model: 'billy', listed: false, bodyFinish: 'wood', books: true,
    name: '빌리 낮은 책장 · 오크무늬', size: [800, 280, 1060], color: '#b38b5f',
    finish: '오크무늬 · 조절 선반 2개 · 위에 스피커를 올림', url: 'https://www.ikea.com/kr/ko/search/?q=billy%20oak',
  },
  '603.958.76': {
    brand: 'IKEA', collection: 'library', type: 'shelf', model: 'kallax', bodyFinish: 'wood', books: true,
    sku: '903.074.92',
    name: '칼락스 2단 책장 · 오크무늬', size: [1470, 390, 770], color: '#b9925f',
    finish: '오크무늬 · 77 × 147 cm 유닛을 가로로 눕혀 2단 4칸', url: 'https://www.ikea.com/fr/fr/files/pdf/01/3c/013c5a88/fy23_kallax_hfb02_r1_004.pdf#page=2',
  },
  LS50META: {
    brand: 'KEF', collection: 'library', type: 'speaker', model: 'monitor', listed: false, name: 'KEF LS50 Meta',
    size: [200, 278, 302], color: '#2f3133', cabinet: [200, 278, 302], mount: 'surface', baseDiameter: 200,
    finish: '카본 블랙 · 책장이나 상판 위에 올림', url: 'https://us.kef.com/products/ls50-meta',
  },
  'LS50META-STAND': {
    brand: 'KEF', collection: 'library', type: 'speaker', model: 'monitor-stand', listed: false, name: 'KEF LS50 Meta + 스탠드',
    size: [240, 300, 1002], color: '#2f3133', cabinet: [200, 278, 302],
    finish: '카본 블랙 · 스피커 200 × 278 × 302 mm · 스탠드 700 mm', url: 'https://us.kef.com/products/ls50-meta',
  },
  'W-DEN85-WAL': {
    brand: 'Wharfedale', type: 'speaker', model: 'denton-85', name: '와피데일 덴톤 85 월넛',
    size: [240, 287, 340], cabinet: [240, 275, 340], color: '#865c3a', mount: 'surface', baseOffsetZ: 6,
    removableGrille: true, finish: 'Denton 85th Anniversary · 앤티크 월넛 무늬목 · 1통',
    url: 'https://www.wharfedale.co.uk/products/denton-85?variant=49337350586716',
  },
  'W-LIN85-WAL': {
    ...lintonCabinet, mount: 'floor', withoutStand: lintonCabinet,
    size: [300, 360, lintonCabinet.size[2] + lintonCabinet.stand.size[2]],
    finish: 'Linton 85th Anniversary · 월넛 무늬목 · 1통 · 전용 받침대 포함',
  },
  LEKIASTR130WLN: {
    brand: 'LEAK', type: 'amplifier', model: 'leak-stereo-130', name: 'LEAK Stereo 130 월넛',
    size: [326, 276, 146], cabinet: [326, 256, 133], baseOffsetZ: 3, mount: 'surface', color: '#754b37',
    finish: '스테레오 인티앰프 · 월넛 무늬목 · 실버 알루미늄 전면',
    vent: { width: 266, depth: 84, z: -23, columns: 4, rows: 12, columnPitch: 63, rowPitch: 5.5, slotWidth: 54, slotDepth: 2.8 },
    url: 'https://leak-hifi.co.uk/products/stereo-130?variant=49669761335560',
  },
  'library-sofa': {
    brand: '제안', collection: 'library', type: 'sofa', model: 'lowback', listed: false, bodyFinish: 'leather',
    name: '코냑 가죽 로우백 3인 소파', size: [2300, 950, 760], color: '#8b5330',
    finish: '제안 품목 · 천연가죽 코냑 · 등받이 높이 760 mm',
  },
  'library-table': {
    brand: '제안', collection: 'library', type: 'table', model: 'walnut', name: '월넛 원목 커피테이블',
    size: [1200, 600, 420], color: '#5f4130', finish: '제안 품목 · 월넛 오일 마감',
  },
  'library-lounge': {
    brand: '제안', collection: 'library', type: 'chair', model: 'poang', bodyFinish: 'leather', frameColor: '#6a4a33',
    name: '가죽 라운지 체어', size: [680, 830, 1000], color: '#4e3426', finish: '제안 품목 · 월넛 프레임 · 다크 브라운 가죽',
  },
  'library-ottoman': {
    brand: '제안', collection: 'library', type: 'chair', model: 'ottoman', bodyFinish: 'leather', frameColor: '#6a4a33',
    name: '가죽 오토만', size: [560, 450, 420], color: '#4e3426', finish: '제안 품목 · 라운지 체어와 같은 가죽',
  },
  'library-reading-lamp': {
    brand: '제안', collection: 'library', type: 'lamp', model: 'reading-arm', listed: false, mount: 'floor', name: '브라스 리딩 플로어 램프',
    size: [540, 280, 1340], color: '#b08d57', baseOffsetX: -130,
    finish: '제안 품목 · 브라스 · 아래로 비추는 갓 · 2700K',
  },
  'library-art-large': {
    brand: '제안', collection: 'library', type: 'art', model: 'leaning-frame', listed: false, mount: 'surface', name: '기대어 두는 액자 · 대',
    size: [700, 70, 900], color: '#5f4130', art: ['#e9e0cd', '#c58a4a', '#6f7d4f', '#2f3a3a'],
    finish: '제안 품목 · 월넛 프레임 · 추상화 프린트',
  },
  'library-art-small': {
    brand: '제안', collection: 'library', type: 'art', model: 'leaning-frame', listed: false, mount: 'surface', name: '기대어 두는 액자 · 소',
    size: [500, 60, 650], color: '#2b2b2b', art: ['#efe8da', '#8b5330', '#cdbd9f', '#3d4a5c'],
    finish: '제안 품목 · 블랙 프레임 · 드로잉 프린트',
  },
  W1276: {
    brand: '클로드 모네', type: 'art', model: 'monet-w1276', mount: 'wall', canRestOnSurface: true, centerHeight: 1450,
    name: '모네 〈건초더미, 눈 내린 아침〉', size: [1250, 50, 825], color: '#79513b',
    finish: '1891 · 게티 미술관 소장 · 캔버스 프린트 · 월넛 프레임',
    url: 'https://www.getty.edu/art/collection/object/103RK8', modelFile: '/models/Monet-W1276-Wheatstacks.glb',
  },
  'library-olive': {
    brand: '제안', collection: 'library', type: 'plant', model: 'olive-tree', listed: false, name: '올리브나무 화분',
    size: [600, 600, 1700], color: '#6f7d4f', finish: '제안 품목 · 테라코타 화분 · 높이 1.7 m',
  },
  'tabletop-olive': {
    brand: '제안', type: 'plant', model: 'tabletop-olive', shape: 'round', name: '올리브나무 · 소형 탁자용',
    size: [320, 320, 450], mount: 'surface', baseDiameter: 124, color: '#758665',
    finish: '탁자용 · 테라코타 화분',
  },
  'pilea-peperomioides': {
    brand: '제안', type: 'plant', model: 'pilea-peperomioides', shape: 'round', name: '필레아 페페로미오이데스 · 소형 탁자용',
    size: [260, 260, 300], mount: 'surface', baseDiameter: 118, color: '#54813d',
    finish: '탁자용 · 아이보리 화분',
  },
  'ficus-elastica': {
    brand: '제안', type: 'plant', model: 'ficus-elastica', shape: 'round', name: '인도고무나무 · 대형',
    size: [650, 650, 1550], mount: 'floor', baseDiameter: 285, color: '#36553b',
    finish: '바닥용 · 차콜 화분',
  },
  aglaonema: {
    brand: '제안', type: 'plant', model: 'aglaonema', shape: 'round', name: '아글라오네마 · 탁자용',
    size: [380, 380, 360], mount: 'surface', baseDiameter: 145, color: '#66825b',
    finish: '탁자용 · 웜그레이 화분',
  },
  'library-rug': {
    brand: '제안', collection: 'library', type: 'rug', model: 'wool', listed: false, name: '울 러그 200 × 300',
    size: [3000, 2000, 12], color: '#cdbd9f', finish: '제안 품목 · 오트밀 울 · 소파 앞다리만 올림',
  },
  [roundRugId]: {
    brand: '스튜디오', type: 'rug', model: roundRugId, shape: 'round', name: '소프트 원형 러그',
    size: [1600, 1600, 28], color: rugTones[0].color, finish: '긴 컷 파일 · 둥글게 마감한 테두리',
  },
  [fridgeSetId]: {
    brand: '삼성전자', type: 'fridge', model: fridgeSetId, name: '비스포크 1도어 3종 세트',
    size: fridgeSetSize, color: fridgeColumns[0].color, finish: '냉장 · 냉동 · 김치', columns: fridgeColumns,
    url: 'https://www.samsung.com/sec/kimchi-refrigerators/',
  },
  RF60DB9KF201: {
    brand: '삼성전자', type: 'fridge', model: 'bespoke-kitchen-fit', listed: false, name: '비스포크 키친핏 615L', size: [912, 683, 1853], color: '#e6e3da',
    finish: '코타 화이트 · 본체 규격', url: 'https://www.samsung.com/sec/support/model/RF60DB9KF201/',
  },
  RF85C90F101: {
    brand: '삼성전자', type: 'fridge', listed: false, name: '비스포크 4도어 875L', size: [912, 930, 1853], color: '#e6e3da',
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
  WH90F2522BBHW: {
    brand: '삼성전자', type: 'laundry', model: 'bespoke-onebody', tower: true, name: '비스포크 AI 원바디 25/22kg · 화이트', size: [686, 875, 1890], color: '#f4f4f3',
    catalogName: '비스포크 AI 원바디 25/22kg',
    bodyFinish: 'powderCoat', finish: '화이트 · 177.8 mm LCD · 상하 결합형', url: 'https://www.samsung.com/sec/support/model/WH90F2522BBHW/',
  },
  WH90F2522AAHS: {
    brand: '삼성전자', type: 'laundry', model: 'bespoke-onebody', listed: false, tower: true, name: '비스포크 AI 원바디 25/22kg · 다크스틸', size: [686, 875, 1890], color: '#545757',
    finish: '다크스틸 · 177.8 mm LCD · 상하 결합형', url: 'https://www.samsung.com/sec/support/model/WH90F2522AAHS/',
  },
  VR7MD97716G: {
    brand: '삼성전자', type: 'robot', model: 'bespoke-steam', name: '비스포크 AI 스팀 로봇청소기', size: [445, 510, 547], color: '#b8aca0',
    finish: '새틴 그레이지 · 본체와 스테이션 포함', url: 'https://www.samsung.com/sec/support/model/VR7MD97716G/',
  },
  DW90F79P1USWS: {
    brand: '삼성전자', type: 'dishwasher', model: 'bespoke-dishwasher', name: '비스포크 AI 식기세척기 빌트인 14인용',
    size: [595, 572, 815], color: '#e7e7e4', finish: '새틴 화이트 · 컵 맞춤 세척',
    url: 'https://www.samsung.com/sec/dishwashers/built-in-dw90f79p1usws-d2c/DW90F79P1USWS/',
  },
};

export const listedProductEntries = Object.entries(products).filter(([, product]) => product.listed !== false);

export function productOf({ productId, type, standOn, frameMount }) {
  const product = products[productId];
  if (!product || product.type !== type) return undefined;
  // 받침대 설정이 생기기 전에 저장한 린톤은 본체 치수와 선반 배치를 유지한다.
  if (product.withoutStand && standOn !== true) return product.withoutStand;
  if (product.canRestOnSurface && frameMount === 'surface') return { ...product, mount: 'surface' };
  return product;
}

export function furnitureModelKey(item, product) {
  if (!product) return item.type;
  if (product.model === 'holmerud' && item.shelfSet === 'keepsakes') return item.productId + '/keepsakes';
  return product.cover ? product.catalogId : item.productId;
}

export function furnishingColor(item) {
  const product = productOf(item);
  return product?.model === roundRugId ? rugToneOf(item).color : product?.color ?? furnishingTypes[item.type].color;
}

export function productDimensions([width, depth, height]) {
  return { width, depth, height };
}

export function modelPatch(productId) {
  const { type, name, size, stand } = products[productId];
  return { productId, type, name, ...productDimensions(size), ...(stand && { standOn: true }) };
}
