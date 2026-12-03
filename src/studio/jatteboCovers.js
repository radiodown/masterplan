export const jatteboDefaultId = '394.713.39';

const textiles = {
  samsala: { name: '삼살라', weave: '와이드 웨일 코듀로이' },
  axvall: { name: '악스발', weave: '부클레' },
  johanneshov: { name: '요한네스호브', weave: '트윌 셔닐' },
};

// The left chaise and open-ended 1.5-seat module form one 2.5-seat combination.
export const jatteboCovers = [
  [jatteboDefaultId, 'samsala', '그레이베이지', 'grey-beige', '#c7b6a6'],
  ['896.176.88', 'samsala', '다크브라운', 'dark-brown', '#654938'],
  ['996.175.98', 'samsala', '다크블루', 'dark-blue', '#3e5a70'],
  ['294.694.88', 'samsala', '다크옐로-그린', 'dark-yellow-green', '#747c51'],
  ['596.175.76', 'samsala', '레드브라운', 'brown-red', '#a05648'],
  ['296.177.47', 'samsala', '옐로브라운', 'yellow-brown', '#b5893f'],
  ['996.185.31', 'axvall', '다크그레이블루', 'dark-grey-blue', '#627f8f'],
  ['296.174.17', 'axvall', '오프화이트', 'off-white', '#e5e3d6'],
  ['096.183.33', 'johanneshov', '브라운베이지', 'brown-beige', '#b2a38a'],
].map(([id, textile, shade, slug, color]) => ({
  id, textile, shade, color, family: textiles[textile].name, label: textiles[textile].name + ' ' + shade,
  weave: textiles[textile].weave, url: 'https://www.ikea.com/kr/ko/p/jaettebo-2-5-seat-mod-sofa-w-chaise-longue-left-'
    + textile + '-' + slug + '-s' + id.replaceAll('.', '') + '/',
}));

export const jatteboSize = [1900, 1600, 710];
export const jatteboModule = { armWidth: 250, seatWidth: 950, standardDepth: 950, seatDepth: 690, seatHeight: 460 };
const shortDepth = jatteboModule.standardDepth / jatteboSize[1];
// Fractions of the full bounding box, viewed from the front, with +z toward the sitter's feet.
const footprint = [
  { x: -.25, z: 0, width: .5, depth: 1 },
  { x: .25, z: (shortDepth - 1) / 2, width: .5, depth: shortDepth },
];
export const jatteboProducts = Object.fromEntries(jatteboCovers.map(cover => [cover.id, {
  brand: 'IKEA', type: 'sofa', model: 'jattebo', name: '예테보 2.5인용 모듈소파 · 왼쪽 긴 의자',
  catalogId: jatteboDefaultId, listed: cover.id === jatteboDefaultId, size: jatteboSize, footprint, cover,
  color: cover.color, finish: 'JÄTTEBO · ' + cover.label + ' · ' + cover.weave, url: cover.url,
}]));
