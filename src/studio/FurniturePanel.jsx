import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Archive, Armchair, BedDouble, Bot, Box, Check, ChevronDown, Circle, DoorClosed, Image as ImageIcon,
  Lamp, LampDesk, Library, LocateFixed, Pencil, Plus, RadioReceiver, RectangleHorizontal, Refrigerator, Search, Sofa, Speaker,
  Sprout, Table2, TvMinimal, Utensils, WashingMachine, X,
} from 'lucide-react';
import { roomName, rooms } from '../floorPlan84b.js';
import { furnitureRoom } from './layout.js';
import { furnishingColor, furnishingTypes, listedProductEntries, onebodyColorOptions, productOf, products, roundRugId, rugToneOf, rugTones } from './productCatalog.js';
import { tizioDefaultId } from './tizioSizes.js';
import { tolomeoDefaultId } from './tolomeoSizes.js';
import { jatteboCovers, jatteboDefaultId } from './jatteboCovers.js';

const icons = {
  sofa: Sofa, bed: BedDouble, table: Table2, desk: LampDesk, closet: DoorClosed, console: TvMinimal,
  chair: Armchair, shelf: Library, drawers: Archive, lamp: Lamp, fridge: Refrigerator,
  laundry: WashingMachine, robot: Bot, dishwasher: Utensils, speaker: Speaker, amplifier: RadioReceiver,
  rug: RectangleHorizontal, art: ImageIcon, plant: Sprout, custom: Box,
};

const categories = [
  { id: 'appliances', label: '가전', types: ['fridge', 'laundry', 'robot', 'dishwasher', 'speaker', 'amplifier'] },
  { id: 'chairs', label: '의자', types: ['chair'] },
  { id: 'sofas-beds', label: '소파·침대', types: ['sofa', 'bed'] },
  { id: 'tables-desks', label: '테이블·책상', types: ['table', 'desk'] },
  { id: 'storage', label: '수납', types: ['closet', 'console', 'shelf', 'drawers'] },
  { id: 'lighting', label: '조명', types: ['lamp'] },
  { id: 'decor', label: '소품', types: ['rug', 'art', 'plant'] },
  { id: 'custom', label: '직접 입력', types: ['custom'] },
];
const categoryByType = Object.fromEntries(categories.flatMap(category => category.types.map(type => [type, category])));
const roomOptions = [...rooms.map(room => ({ id: room.id, label: roomName(room) })), { id: 'unassigned', label: '공간 미지정' }];
const labelsByRoom = Object.fromEntries(roomOptions.map(({ id, label }) => [id, label]));
const collator = new Intl.Collator('ko-KR', { numeric: true });
const defaultWasherColorId = onebodyColorOptions[0].id;
const catalogChairModels = new Set(['lisabo-chair', 'ekenaset', 'esel-stool']);
const catalogAliases = {
  [jatteboDefaultId]: ['JÄTTEBO', 'Jattebo', 'Jaettebo', '왼쪽 카우치', '좌형 코너소파', '모듈식 소파', ...jatteboCovers.flatMap(c => [c.id, c.label, c.weave, c.textile])],
  [roundRugId]: ['원형 러그', '라운드 러그', '샤기 러그', '장모 러그', '부드러운 러그', '아이보리', '흰색', '카펫', 'round rug', ...rugTones.map(tone => tone.label)],
  [defaultWasherColorId]: onebodyColorOptions.flatMap(({ id, label }) => [id, label]),
  [tizioDefaultId]: ['Tizio Mini', '티지오 마이크로'],
  [tolomeoDefaultId]: ['톨로메오 클래식', '톨로메오 기본형', 'Tolomeo Classic', 'Tolomeo Tavolo'],
};
const listedRows = listedProductEntries
  .map(([id, product]) => ({
    id, productId: id, name: product.catalogName ?? product.name, type: product.type, product,
    aliases: [...(catalogAliases[id] ?? []), ...(product.sizeFamily?.options ?? []).flatMap(option =>
      [option.id, option.label, product.sizeFamily.english + ' ' + option.english, products[option.id].name])],
  }))
  .sort((a, b) => collator.compare(a.name, b.name));
const normalize = (value) => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const brandNames = { IKEA: '이케아', Artemide: '아르떼미데 아르떼미떼 아르테미데', LEAK: '리크', 삼성전자: 'Samsung' };

function matchesSearch(query, { name, type, productId, product, location, aliases = [] }) {
  if (!query.length) return true;
  const fields = [name, furnishingTypes[type].name, categoryByType[type].label, location,
    productId, product?.name, product?.brand, brandNames[product?.brand], product?.model, product?.finish, ...aliases];
  const searchable = fields.filter(value => typeof value === 'string').map(normalize);
  return query.every(term => searchable.some(field => field.includes(term)));
}

function searchTerms(query) {
  return query.trim().split(/\s+/u).map(normalize).filter(Boolean);
}

function groupRows(rows, groups, getGroupId) {
  return groups.map(group => ({ ...group, rows: rows.filter(row => getGroupId(row) === group.id) }))
    .filter(group => group.rows.length);
}

function placedRows(items) {
  const counts = new Map();
  const rows = items.map(item => {
    const roomId = furnitureRoom(item, items)?.id ?? 'unassigned';
    const matchingName = `${roomId}:${item.name}`;
    const number = (counts.get(matchingName) ?? 0) + 1;
    counts.set(matchingName, number);
    return { ...item, roomId, matchingName, number };
  });
  return rows.map(({ matchingName, number, ...item }) => {
    const location = labelsByRoom[item.roomId];
    const subtitle = counts.get(matchingName) > 1 ? `${location} · ${number}번` : location;
    const product = productOf(item);
    const tone = product?.cover ?? (product?.model === roundRugId ? rugToneOf(item) : undefined);
    if (tone) {
      return { ...item, location, subtitle: subtitle + ' · ' + tone.label, product, aliases: [tone.label, tone.textile] };
    }
    return { ...item, location, subtitle, product };
  });
}

export function FurnitureIcon({ type, color, shape, size = 18 }) {
  const Icon = shape === 'round' ? Circle : icons[type];
  return <span className="studio-object-icon" style={{ '--object-color': color }}><Icon size={size} aria-hidden="true" /></span>;
}

export function ColorSwatches({ options, value, onChange, label, covers = false }) {
  const group = useId();
  return <fieldset className={'studio-color-options' + (covers ? ' studio-cover-options' : '')} aria-label={label}>
    <legend>{covers ? '커버 색상 · ' + options.find(tone => tone.id === value).label : '색상'}</legend>
    <div>{options.map(tone => <label key={tone.id} title={tone.hint ?? tone.label}>
      <input type="radio" name={group} aria-label={tone.label} value={tone.id} checked={value === tone.id} onChange={() => onChange(tone.id)} />
      <span className="studio-color-swatch" style={{ backgroundColor: tone.color }} aria-hidden="true">
        {!covers && value === tone.id && <Check size={11} strokeWidth={3} />}
      </span>{!covers && tone.label}
    </label>)}</div>
  </fieldset>;
}

export function WasherColorSelect({ value, onChange, label }) {
  return <label className="studio-field">
    <span>색상</span>
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
      {onebodyColorOptions.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
    </select>
  </label>;
}

export function LampSizeSelect({ family, value, onChange, label = '사이즈' }) {
  return <label className="studio-field">
    <span>사이즈</span>
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
      {family.options.map(({ id, label: sizeName }) => <option key={id} value={id}>{sizeName}</option>)}
    </select>
  </label>;
}

function FurnitureSearch({ label, query, setQuery }) {
  const input = useRef(null);
  return <div className="studio-furniture-search">
    <Search size={17} aria-hidden="true" />
    <input ref={input} type="search" aria-label={label} placeholder="이름, 브랜드, 제품번호" value={query}
      onChange={event => setQuery(event.target.value)} />
    {query && <button type="button" aria-label="검색어 지우기" onClick={() => { setQuery(''); input.current.focus(); }}>
      <X size={15} aria-hidden="true" />
    </button>}
  </div>;
}

function CategoryFilters({ category, setCategory, options }) {
  return <div className="studio-furniture-categories" role="group" aria-label="가구 종류">
    {[{ id: 'all', label: '전체' }, ...options].map(({ id, label }) => <button key={id} type="button"
      aria-pressed={id === category} onClick={() => setCategory(id)}>{label}</button>)}
  </div>;
}

function FurnitureGroups({ groups, label, renderRow }) {
  return groups.map(({ id, label: groupLabel, rows }) => <div className="studio-furniture-group" key={id}>
    {groupLabel && <h3>{groupLabel} <span>{rows.length}</span></h3>}
    <ul aria-label={groupLabel ? `${groupLabel} ${label}` : label}>{rows.map(row => <li key={row.id}>{renderRow(row)}</li>)}</ul>
  </div>);
}

export function PlacedFurnitureList({ items, selectedId, select, clear }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [roomFilter, setRoomFilter] = useState('all');
  const [sort, setSort] = useState('category');
  const results = useRef(null);
  const lastSelected = useRef(selectedId);
  const terms = searchTerms(query);
  const rows = useMemo(() => placedRows(items), [items]);
  const occupiedCategories = categories.filter(({ id }) => id === category || rows.some(row => categoryByType[row.type].id === id));
  const occupiedRooms = roomOptions.filter(({ id }) => id === roomFilter || rows.some(row => row.roomId === id));
  const filtered = rows.filter(row => (roomFilter === 'all' || roomFilter === row.roomId) &&
    (category === 'all' || category === categoryByType[row.type].id) && matchesSearch(terms, row));
  const sorted = sort === 'recent' ? filtered.reverse() : filtered.sort((a, b) => collator.compare(a.name, b.name));
  const groups = sort === 'category' ? groupRows(sorted, categories, row => categoryByType[row.type].id)
    : sort === 'room' ? groupRows(sorted, roomOptions, row => row.roomId)
    : [{ id: sort, rows: sorted }];
  const filtering = category !== 'all' || roomFilter !== 'all' || terms.length > 0;

  useEffect(() => {
    if (results.current) results.current.scrollTop = 0;
  }, [query, category, roomFilter, sort]);

  useEffect(() => {
    if (lastSelected.current === selectedId) return;
    lastSelected.current = selectedId;
    const list = results.current;
    const button = list?.querySelector('button[aria-pressed="true"]');
    if (!button) return;
    const bounds = list.getBoundingClientRect();
    const row = button.getBoundingClientRect();
    if (row.top < bounds.top) list.scrollTop += row.top - bounds.top - 4;
    else if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom + 4;
  }, [selectedId]);

  function resetFilters() {
    setQuery('');
    setCategory('all');
    setRoomFilter('all');
  }

  return <div className="studio-placed-list">
    <div className="studio-furniture-filters">
      <FurnitureSearch label="배치한 가구 검색" {...{ query, setQuery }} />
      <CategoryFilters {...{ category, setCategory }} options={occupiedCategories} />
      <div className="studio-furniture-options">
        <label>공간 <span><select value={roomFilter} onChange={event => setRoomFilter(event.target.value)}>
          <option value="all">모든 공간</option>
          {occupiedRooms.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select><ChevronDown size={13} aria-hidden="true" /></span></label>
        <label>정렬 <span><select value={sort} onChange={event => setSort(event.target.value)}>
          <option value="category">종류별</option>
          <option value="room">공간별</option>
          <option value="name">이름순</option>
          <option value="recent">최근 추가순</option>
        </select><ChevronDown size={13} aria-hidden="true" /></span></label>
      </div>
    </div>
    <div className="studio-furniture-summary">
      <span role="status">{filtering ? `${filtered.length} / ${items.length}개` : `총 ${items.length}개`}</span>
      {filtering && <button type="button" onClick={resetFilters}>필터 초기화</button>}
    </div>
    <div className="studio-furniture-results" ref={results}>
      {filtered.length > 0 ? <FurnitureGroups groups={groups} label="배치 가구" renderRow={item =>
        <button type="button" className="studio-furniture-row" aria-pressed={item.id === selectedId}
          onClick={() => select(item.id)} title={`${item.name} · ${item.location} · X ${item.x}, Z ${item.z} mm`}>
          <FurnitureIcon type={item.type} shape={item.product?.shape} color={furnishingColor(item)} />
          <span className="studio-furniture-text"><strong>{item.name}</strong><small>{item.subtitle}</small></span>
          {item.id === selectedId && <Check size={16} aria-hidden="true" />}
        </button>
      } /> : <div className="studio-furniture-empty">
        {items.length ? <Search size={23} aria-hidden="true" /> : <Box size={23} aria-hidden="true" />}
        <p>{items.length ? '조건에 맞는 가구가 없어요.' : '배치한 가구가 없어요.'}</p>
      </div>}
    </div>
    {items.length > 0 && <div className="studio-furniture-footer">
      <button type="button" aria-label="가구 배치 모두 비우기" onClick={clear}>전체 배치 비우기</button>
    </div>}
  </div>;
}

export function FurnitureAddPanel({ items, room, add }) {
  const results = useRef(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [washerColorId, setWasherColorId] = useState(defaultWasherColorId);
  const [variantIds, setVariantIds] = useState({});
  const [rugTone, setRugTone] = useState(rugTones[0].id);
  const catalogRows = useMemo(() => {
    const placedChairIds = new Set(items.filter(item => item.type === 'chair').map(item => item.productId));
    return listedRows.filter(row =>
      row.type !== 'chair' || catalogChairModels.has(row.product.model) || placedChairIds.has(row.id));
  }, [items]);
  const modelCategories = categories.filter(({ id, types }) => id === category || catalogRows.some(row => types.includes(row.type)));
  const terms = searchTerms(query);
  const filtering = category !== 'all' || terms.length > 0;
  const rows = catalogRows.filter(row => (category === 'all' || category === categoryByType[row.type].id) && matchesSearch(terms, row));
  const groups = groupRows(rows, modelCategories, row => categoryByType[row.type].id);

  useEffect(() => {
    results.current.scrollTop = 0;
  }, [query, category]);

  return <aside className="studio-library studio-add-panel" aria-labelledby="add-furniture-title">
    <div className="studio-panel-heading">
      <Plus size={18} aria-hidden="true" /><h2 id="add-furniture-title">가구 목록</h2>
    </div>
    <div className="studio-furniture-filters">
      <div className="studio-add-destination">
        <span title="현재 선택한 공간"><LocateFixed size={15} aria-hidden="true" />{roomName(room)}</span>
        <button type="button" className="studio-furniture-action" onClick={() => add(null)}>
          <Pencil size={14} aria-hidden="true" /> 직접 입력
        </button>
      </div>
      <FurnitureSearch label="추가할 모델 검색" {...{ query, setQuery }} />
      <CategoryFilters {...{ category, setCategory }} options={modelCategories} />
    </div>
    <div className="studio-furniture-summary">
      <span role="status">{filtering ? `${rows.length} / ${catalogRows.length}개` : `추가 가능 ${catalogRows.length}개`}</span>
      {filtering && <button type="button" onClick={() => { setQuery(''); setCategory('all'); }}>필터 초기화</button>}
    </div>
    <div className="studio-furniture-results" ref={results}>
      {rows.length > 0 ? <FurnitureGroups groups={groups}
        label="추가할 모델" renderRow={({ id, name, type }) => {
          const isWasher = id === defaultWasherColorId;
          const selectedId = isWasher ? washerColorId : variantIds[id] ?? id;
          const chooseVariant = value => setVariantIds(current => ({ ...current, [id]: value }));
          const product = products[selectedId];
          const isRug = id === roundRugId;
          const button = <button type="button" className="studio-furniture-row" aria-label={`${name} 추가`} onClick={() => add(selectedId, isRug ? { rugTone } : undefined)}>
            <FurnitureIcon type={type} shape={product.shape} color={isRug ? rugToneOf({ rugTone }).color : product.color} />
            <span className="studio-furniture-text"><strong>{name}</strong><small>{product.brand} · {product.shape === 'round' ? 'Ø' + product.size[0] + ' × ' + product.size[2] : product.size.join(' × ')} mm</small></span>
            <span className="studio-add-model-icon"><Plus size={16} aria-hidden="true" /></span>
          </button>;
          if (isRug) return <div className="studio-catalog-variant-row">{button}
            <ColorSwatches options={rugTones} label="추가할 러그 색상" value={rugTone} onChange={setRugTone} />
          </div>;
          if (product.cover) return <div className="studio-catalog-variant-row">{button}
            <ColorSwatches covers options={jatteboCovers} label="추가할 예테보 커버 색상" value={selectedId} onChange={chooseVariant} />
          </div>;
          return isWasher || product.sizeFamily ? <div className="studio-catalog-variant-row">
            {button}
            {product.sizeFamily ? <LampSizeSelect family={product.sizeFamily} label={`추가할 ${product.sizeFamily.name} 사이즈`} value={selectedId}
              onChange={chooseVariant} />
              : <WasherColorSelect label="추가할 세탁기 색상" value={washerColorId} onChange={setWasherColorId} />}
          </div> : button;
        }} /> : <div className="studio-furniture-empty">
          <Search size={23} aria-hidden="true" />
          <p>조건에 맞는 모델이 없어요.</p>
        </div>}
    </div>
  </aside>;
}
