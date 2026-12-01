// materials_84B.pdf pp. 6–9. span is the size of the entire repeating photo atlas, in metres.
// The schedule gives tile modules. The standard plank layout (95 × 800 mm) and weave scale are visual estimates.
export const finishes84b = {
  plank: { label: '기본 강마루', sample: 'standard-plank', span: [3.2, 1.14], color: '#ddddcf', roughness: .48, relief: .00065 },
  entry: { label: '리빙라인 IR VILLY WHITE · 600 × 600 mm', sample: 'ir-villy-white', span: [1.8, 1.8], color: '#dddddd', roughness: .50, relief: .0016 },
  art: { label: '리빙라인 IR ESTONA BIANCO · 600 × 1,200 mm', sample: 'ir-estona-bianco', span: [3.6, 1.2], color: '#efeae8', roughness: .47, relief: .0016 },
  kitchen: { label: '리빙라인 IR SAND IVORY · 300 × 600 mm', sample: 'ir-sand-ivory', span: [1.2, .9], color: '#e2dbd6', roughness: .58, relief: .0016 },
  bathFloor: { label: '리빙라인 IR SPO WHITE · 300 × 300 mm', sample: 'ir-spo-white', span: [1.2, 1.2], color: '#b9bcbf', roughness: .78, relief: .0019 },
  sharedBath: { label: 'H.AVENUE EL 36LG · 600 × 300 mm', sample: 'el-36lg', span: [1.2, .9], color: '#eeece5', roughness: .53, relief: .0016 },
  primaryBath: { label: 'H.AVENUE EL 7036 · 300 × 600 mm', sample: 'el-7036', span: [1.2, 1.2], color: '#e9e9e9', roughness: .56, relief: .0016 },
  balconyFloor: { label: '동서타일 NDD8454 · 200 × 200 mm', sample: 'ndd8454', span: [.6, .6], color: '#aeafa8', roughness: .88, relief: .0021 },
  livingPaper: { label: '서울 실크벽지 360-2', sample: 'seoul-360-2', span: [.16, .16], color: '#f1ebdc', roughness: .88 },
  primaryPaper: { label: 'DID 실크벽지 C5200-1', sample: 'did-c5200-1', span: [.17, .17], color: '#ecebe9', roughness: .91 },
  bedroomPaper: { label: '신한 실크벽지 10348-7', sample: 'shinhan-10348-7', span: [.14, .14], color: '#d6d3c8', roughness: .89 },
  storagePaper: { label: 'LX하우시스 실크벽지 88244-6', sample: 'lx-88244-6', span: [.20, .20], color: '#aaa8a1', roughness: .91 },
  ceilingPaper: { label: 'LX하우시스 천장지 R82187-2', sample: 'lx-r82187-2', span: [.17, .17], color: '#eceae5', roughness: .95 },
  balconyPaint: { label: '발코니 도장 · KCC YA541 참조', color: '#fbf8ef', roughness: .9 },
  balconySkirt: { label: '발코니 걸레받이 · KCC HB0180 참조', color: '#aeaaaa', roughness: .77 },
  trim: { label: '현대L&C P1MK5T', sample: 'p1mk5t', span: [.82, .35], color: '#dddfd2', roughness: .54 },
  entryStone: { label: '현관 디딤판·걸레받이 지정 천연석', sample: 'entry-stone', span: [.9, .35], color: '#e0d8c7', roughness: .42 },
  basicWorktop: { label: '라이온켐텍 LV562 브라운헤이즈 · 기본형', sample: 'lv562', span: [.92, .40], color: '#b9b0a1', roughness: .43 },
  upperCabinet: { label: '피앤데코 PN54001PUK · 다크 우드', sample: 'pn54001puk', span: [1.13, 1.42], color: '#40362e', roughness: .45 },
  cabinetPet: { label: 'LX하우시스 KAEL8-SR · PET', color: '#f0ece9', roughness: .48 },
  worktop: { label: '리빙라인 LAMINAM CALCE BIANCO · 밝은 세라믹', sample: 'calce-bianco', span: [2.1, 1.12], color: '#edeae4', roughness: .39 },
};

export function finishSampleUrl(sample) {
  if (sample === 'ir-spo-white') return new URL('./assets/bathroom/ir-spo-white.webp', import.meta.url).href;
  if (sample === 'el-7036') return new URL('./assets/bathroom/el-7036.webp', import.meta.url).href;
  return new URL(`./assets/finishes84b/${sample}.webp`, import.meta.url).href;
}

export function roomFinishes({ id, surface }) {
  if (surface === 'bath') return { floor: 'bathFloor', wall: id === 'shared-bath' ? 'sharedBath' : 'primaryBath' };
  if (surface === 'utility') return { floor: 'balconyFloor', wall: 'balconyPaint', skirt: 'balconySkirt' };
  if (surface === 'entry') return { floor: 'entry', wall: 'livingPaper', skirt: 'entryStone' };
  if (id.includes('dressing') || id.startsWith('pantry')) return { floor: 'plank', wall: 'storagePaper', skirt: 'trim' };
  if (id === 'bedroom-1' || id === 'powder') return { floor: 'plank', wall: 'primaryPaper', skirt: 'trim' };
  if (id.startsWith('bedroom')) return { floor: 'plank', wall: 'bedroomPaper', skirt: 'trim' };
  return { floor: 'plank', wall: 'livingPaper', skirt: 'trim', accent: { living: 'art', kitchen: 'kitchen' }[id] };
}
