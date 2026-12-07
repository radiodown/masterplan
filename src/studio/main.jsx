import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Box, Building2, Check, ChevronDown, CircleAlert, Copy,
  Eraser, Expand, Eye, Grip, Layers, List, LocateFixed, Minus, Pencil, Plus, Power, Redo2, RotateCcw, RotateCw, Scan, Trash2, Undo2,
} from 'lucide-react';
import { architecturalDrawing, dishwasherBayPose, interiorCeilingHeight, measureRoom, roomName, rooms } from '../floorPlan84b.js';
import { PlanCanvas } from './PlanCanvas.jsx';
import { ColorSwatches, FurnitureAddPanel, FurnitureIcon, LampSizeSelect, PlacedFurnitureList, WasherColorSelect } from './FurniturePanel.jsx';
import { addFurniture, frameSurfaceOptions, fridgeBayPose, fridgeBaySize, furnitureRoom, itemRange, lampSizePatch, limits, mountingOf, patchFurniture, pendantDrop, placementWarnings, pointInBoundary, speakerStandPatch, wallCenterHeight, wallCenterRange } from './layout.js';
import { activeSpace, createSpace, editSpace, loadWorkspaces, nameLimit, redoSpace, removeSpace, renameSpace, saveWorkspaces, stepSpace, switchSpace, templates, undoSpace } from './workspaces.js';
import { furnishingColor, furnishingTypes, listedProductEntries, modelPatch, onebodyColorOptions, productDimensions, productOf, products, roundRugId, rugToneOf, rugTones } from './productCatalog.js';
import { jatteboCovers } from './jatteboCovers.js';
import { doorColor, fridgeColumns, fridgeSetId } from './bespokeColumns.js';
import FridgePanels from './FridgePanels.jsx';
import RoomPalette from './RoomPalette.jsx';
import ThemeToggle from '../ThemeToggle.jsx';
import './studio.css';
import './fridge.css';

const Preview = lazy(() => import('./Preview.jsx'));
const FridgeShowroom = lazy(() => import('./FridgeShowroom.jsx'));
const views = { plan: ['평면', Scan], orbit: ['3D', Box], walk: ['1인칭', Eye] };
const controls = {
  plan: '바닥을 눌러 공간 선택 · 가구 드래그로 이동 · 빈 곳 드래그로 평면 이동 · 휠로 확대·축소',
  orbit: '바닥을 눌러 공간 선택 · 문을 눌러 여닫기 · 드래그로 회전 · 오른쪽 버튼 드래그 또는 WASD로 이동 · 휠로 확대·축소',
  walk: '화면을 누른 뒤 WASD 또는 방향키로 이동 · 드래그로 시선 조절 · 가까운 문을 누르거나 화면 중앙에 맞추고 E로 여닫기',
};
const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const bound = (value, [min, max]) => Math.min(max, Math.max(min, value));
const mm = (value) => value.toLocaleString('ko-KR');
const sizeLabel = (size) => `${size.map(mm).join(' × ')} mm`;
const cacheLabels = { idle: '캐시 정리', pending: '캐시 정리 중', done: '캐시 정리 완료', error: '캐시 정리 다시 시도' };

function IconButton({ label, icon: Icon, ...props }) {
  return <button type="button" className="studio-icon-button" title={label} aria-label={label} {...props}><Icon size={17} aria-hidden="true" /></button>;
}

function InspectorField({ label, value, onCommit, range, unit }) {
  const [draft, setDraft] = useState(null);
  function apply() {
    if (draft !== null && draft.trim()) {
      if (!range) onCommit(draft.trim());
      else if (Number.isFinite(Number(draft))) onCommit(bound(Math.round(Number(draft)), range));
    }
    setDraft(null);
  }

  return <label className="studio-field">
    <span>{label}</span>
    <span className="studio-field-value">
      <input type={range ? 'number' : 'text'} min={range?.[0]} max={range?.[1]} maxLength={range ? undefined : 50}
        value={draft ?? value} onChange={(event) => setDraft(event.target.value)} onBlur={apply}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
          if (event.key === 'Escape') setDraft(null);
        }} />
      {unit && <span aria-hidden="true">{unit}</span>}
    </span>
  </label>;
}

function Inspector({ item, items, commit, duplicate, remove }) {
  const [showProduct, setShowProduct] = useState(false);
  useEffect(() => {
    function handleDeleteKey(event) {
      if (event.key !== 'Backspace' && event.key !== 'Delete') return;
      if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target.isContentEditable || event.target.closest?.('input, textarea, select, dialog, [role="menu"], .studio-add-panel')) return;
      event.preventDefault();
      remove();
    }
    window.addEventListener('keydown', handleDeleteKey);
    return () => window.removeEventListener('keydown', handleDeleteKey);
  }, [remove]);

  const warnings = placementWarnings(item, items);
  const product = productOf(item);
  const wallArt = product?.mount === 'wall';
  const movableFrame = product?.canRestOnSurface;
  const isRoundRug = product?.model === roundRugId;
  const support = product?.mount === 'surface' ? mountingOf(item, items).support : undefined;
  const frameSurfaces = movableFrame ? frameSurfaceOptions(item, items) : [];
  const candidates = listedProductEntries.filter(([, candidate]) => candidate.type === item.type);
  const isOnebody = product?.model === 'bespoke-onebody';
  const catalogId = isOnebody ? onebodyColorOptions[0].id : product?.catalogId ?? item.productId;
  const productDetail = isRoundRug ? rugToneOf(item).label : product?.columns ? 'BESPOKE 키친핏' : product?.sku ?? item.productId;
  const currentIsListed = candidates.some(([id]) => id === catalogId);
  const customDimensions = product && ['width', 'depth', 'height'].some((key, index) => item[key] !== product.size[index]);
  const bayExcess = item.type === 'fridge' && [item.width, item.depth, item.height].map((size, index) => Math.max(0, size - fridgeBaySize[index]));
  const dimensions = product?.shape === 'round'
    ? [['지름', 'width'], [isRoundRug ? '두께' : '높이', 'height']]
    : [['가로', 'width'], ['깊이', 'depth'], ['높이', 'height']];
  const positionFields = wallArt ? [['벽을 따라 이동 Z', 'z', 'mm']] : [['좌우 X', 'x', 'mm'], ['상하 Z', 'z', 'mm'], ['회전', 'rotation', '°']];
  const rotate = (degrees) => commit({ rotation: (item.rotation + degrees + 360) % 360 });

  return <>
    <div className="studio-selected">
      <FurnitureIcon type={item.type} shape={product?.shape} color={furnishingColor(item)} size={21} />
      <div><strong>{item.name}</strong><span>{product ? `${product.brand} · ${productDetail}` : furnishingTypes[item.type].name}</span></div>
    </div>
    {product && <div className="studio-product-spec">
      <span>{product.finish}</span>
      <div><strong>{isRoundRug ? `Ø${mm(product.size[0])} × ${product.size[2]} mm` : sizeLabel(product.size)}</strong>{product.url && <a href={product.url} target="_blank" rel="noopener">{movableFrame ? '미술관 작품 정보' : product.columns ? '삼성 설치 가이드' : '공식 제품 정보'} <ArrowUpRight size={13} aria-hidden="true" /></a>}</div>
      {product.modelFile && <a href={product.modelFile} download>기본 크기 3D 모델 저장 (.glb)</a>}
    </div>}
    <div className="studio-properties">
      {product?.columns && <>
        <FridgePanels item={item} commit={commit} />
        <button type="button" className="fridge-inspect" onClick={() => setShowProduct(true)}><Expand size={15} />제품 크게 보기</button>
        {showProduct && <FridgeDialog item={item} commit={commit} close={() => setShowProduct(false)} />}
      </>}
      {candidates.length > (currentIsListed ? 1 : 0) && <label className="studio-field">
        <span>제품 바꾸기</span>
        <select value={currentIsListed ? catalogId : ''} onChange={(event) => commit({
          ...(product?.stand && { standOn: undefined }),
          ...modelPatch(event.target.value), ...(item.type === 'lamp' && { drop: undefined }),
          ...(product?.columns && { panelColors: undefined }),
          ...(product?.removableGrille && { grilleOn: undefined }),
        })}>
          {!currentIsListed && <option value="" disabled>제품 선택</option>}
          {candidates.map(([id, candidate]) => <option key={id} value={id}>{candidate.catalogName ?? candidate.name} · {id === roundRugId ? `Ø${mm(candidate.size[0])} mm` : candidate.columns ? candidate.finish : candidate.sku ?? id}</option>)}
        </select>
      </label>}
      {isOnebody && <WasherColorSelect value={item.productId} onChange={productId => commit({
        productId,
        name: item.name === product.name ? products[productId].name : item.name,
      })} />}
      {product?.sizeFamily && <LampSizeSelect family={product.sizeFamily} value={item.productId}
        onChange={productId => commit(lampSizePatch(item, productId))} />}
      {product?.cover && <ColorSwatches covers options={jatteboCovers} label="배치한 예테보 커버 색상" value={item.productId}
        onChange={productId => commit({ productId })} />}
      {isRoundRug && <ColorSwatches options={rugTones} label="배치한 러그 색상" value={rugToneOf(item).id} onChange={rugTone => commit({ rugTone })} />}
      <InspectorField label="이름" value={item.name} onCommit={(name) => commit({ name })} />
      {product?.removableGrille && <label className="studio-field">
        <span>전면 그릴</span>
        <select value={item.grilleOn === false ? 'off' : 'on'} onChange={event => commit({ grilleOn: event.target.value === 'on' })}>
          <option value="on">장착</option>
          <option value="off">분리</option>
        </select>
      </label>}
      {product?.stand && <label className="studio-field">
        <span>전용 받침대</span>
        <select value={item.standOn === true ? 'on' : 'off'} onChange={event => commit(speakerStandPatch(item, items, event.target.value === 'on'))}>
          <option value="on">장착</option>
          <option value="off">분리</option>
        </select>
      </label>}
      {product?.mount && <div className="studio-lamp-settings">
        {movableFrame ? <label className="studio-field">
          <span>그림 배치</span>
          <select value={wallArt ? 'wall' : support ? `surface:${support.id}` : ''} onChange={event => {
            const value = event.target.value;
            if (value === 'wall') commit({ frameMount: 'wall' });
            else {
              const choice = frameSurfaces.find(({ host }) => value === `surface:${host.id}`);
              if (choice?.patch) commit(choice.patch);
            }
          }}>
            <option value="wall">거실 아트월에 걸기</option>
            {!wallArt && !support && <option value="" disabled>바닥</option>}
            {frameSurfaces.map(({ host }) => {
              const room = furnitureRoom(host, items);
              return <option key={host.id} value={`surface:${host.id}`}>
                {`${host.name} 위${room ? ` · ${roomName(room)}` : ''}`}
              </option>;
            })}
            {!frameSurfaces.length && <option disabled>올려둘 수 있는 선반이나 상판이 없어요</option>}
          </select>
        </label> : <div><span>{product.mount === 'ceiling' ? '천장' : support ? `${support.name} 상판` : '바닥'}</span>
          {item.type === 'lamp' && <button type="button" aria-label="조명 전원" aria-pressed={item.lightOn !== false}
            onClick={() => commit({ lightOn: item.lightOn === false })}>
            <Power size={14} aria-hidden="true" />{item.lightOn !== false ? '켜짐' : '꺼짐'}
          </button>}
        </div>}
        {product.mount === 'ceiling' && <InspectorField label="천장에서 조명 하단까지" unit="mm" value={pendantDrop(item)}
          range={[item.height, Math.max(item.height, product.maxDrop)]} onCommit={drop => commit({ drop })} />}
        {wallArt && <InspectorField label="바닥에서 그림 중심까지" unit="mm" value={wallCenterHeight(item)}
          range={wallCenterRange(item)} onCommit={centerHeight => commit({ centerHeight })} />}
      </div>}
      <div className="studio-property-group"><div className="studio-property-title"><h3>{movableFrame ? '크기 · 그림 비율 유지' : '크기'}</h3>
        {customDimensions && <button type="button" onClick={() => commit(productDimensions(product.size))}>{isRoundRug || movableFrame ? '기본 치수 적용' : '공식 치수 적용'}</button>}
      </div><div className="studio-fields">
        {dimensions.map(([label, key]) => <InspectorField key={key} label={label} value={item[key]}
          onCommit={(value) => commit({ [key]: value })} range={itemRange(item.type, key)} unit="mm" />)}
      </div></div>
      <div className="studio-property-group">
        <h3>{wallArt ? '아트월 설치 위치' : '중심 위치 · 방향'}</h3>
        <div className="studio-fields">
          {positionFields.map(([label, key, unit]) => <InspectorField key={key} label={label} value={item[key]}
            onCommit={(value) => commit({ [key]: value })} range={limits[key]} unit={unit} />)}
        </div>
        {!wallArt && <div className="studio-item-actions studio-rotation-actions" role="group" aria-label="가구 회전">
          <button type="button" aria-label="반시계 방향으로 1도 회전" onClick={() => rotate(-1)}><RotateCcw size={16} aria-hidden="true" /> −1°</button>
          <button type="button" aria-label="시계 방향으로 1도 회전" onClick={() => rotate(1)}><RotateCw size={16} aria-hidden="true" /> +1°</button>
          <button type="button" onClick={() => rotate(90)}><RotateCw size={16} aria-hidden="true" /> 90° 회전</button>
        </div>}
      </div>
    </div>
    <div className="studio-item-actions" role="group" aria-label="가구 편집 도구">
      <button type="button" onClick={duplicate}><Copy size={16} aria-hidden="true" /> 복제</button>
      <IconButton label="가구 삭제" icon={Trash2} className="studio-delete" onClick={remove}
        title="가구 삭제 (Backspace / Delete)" aria-keyshortcuts="Backspace Delete" />
    </div>
    <div className={`studio-placement ${warnings.length ? 'warning' : ''}`} role="status">
      {warnings.length ? <><CircleAlert size={17} aria-hidden="true" /><ul>{warnings.map((message) => <li key={message}>{message}</li>)}</ul></>
        : <><Check size={17} aria-hidden="true" /> 배치 겹침 없음</>}
    </div>
    {bayExcess && <div className="studio-bay">
      <div><h3>냉장고장 공간</h3><button type="button" onClick={() => commit(fridgeBayPose(item.depth, Boolean(product?.columns)))}>냉장고장에 놓기</button></div>
      <p>{sizeLabel(fridgeBaySize)} <span>· 84B 모델 기준</span></p>
      {bayExcess.some(Boolean) && <p className="studio-bay-warning">
        {bayExcess.map((size, index) => size && `${['가로', '깊이', '높이'][index]} ${mm(size)} mm`).filter(Boolean).join(' · ')} 초과
      </p>}
      <a href="https://www.samsung.com/sec/buying-guide/" target="_blank" rel="noopener">삼성 설치 가이드 <ArrowUpRight size={13} aria-hidden="true" /></a>
    </div>}
    {item.type === 'dishwasher' && <div className="studio-bay">
      <div><h3>싱크볼 왼쪽 하부장</h3><button type="button" onClick={() => commit(dishwasherBayPose(item.depth))}>설치 자리에 놓기</button></div>
    </div>}
  </>;
}

function SpaceTab({ space, active, editing, setEditing, select, rename }) {
  if (editing) {
    return <input className="studio-space-name" autoFocus defaultValue={space.name} maxLength={nameLimit} aria-label="배치안 이름"
      onFocus={(event) => event.currentTarget.select()}
      onBlur={(event) => { rename(event.currentTarget.value); setEditing(false); }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
        if (event.key === 'Escape') { event.currentTarget.value = space.name; event.currentTarget.blur(); }
      }} />;
  }
  return <button type="button" role="tab" className="studio-space-tab" aria-selected={active} onClick={select}
    onDoubleClick={() => setEditing(true)} title={active ? '두 번 눌러 이름 바꾸기' : space.name}>
    <span>{space.name}</span><small aria-label={`가구 ${space.items.length}개`}>{space.items.length}</small>
  </button>;
}

function TemplateMenu({ create, close }) {
  const menu = useRef(null);
  useEffect(() => {
    const outside = (event) => { if (!menu.current?.parentElement.contains(event.target)) close(); };
    const escape = (event) => { if (event.key === 'Escape') close(); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    menu.current?.querySelector('button')?.focus();
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [close]);
  const option = (key, name, summary, Icon = Layers) => <button key={key} type="button" role="menuitem" onClick={() => create(key)}>
    <Icon size={16} aria-hidden="true" />
    <span><strong>{name}</strong><small>{summary}</small></span>
  </button>;
  return <div ref={menu} className="studio-template-menu" role="menu" aria-label="새 배치안 만들기">
    {option('copy', '지금 배치안 복제', '현재 탭의 가구를 그대로 복사해 다른 안을 시험해요.', Copy)}
    <p>템플릿에서 시작</p>
    {Object.entries(templates).map(([key, template]) => option(key, template.name, template.summary))}
  </div>;
}

// 배치안 탭. 탭을 바꿔도 보고 있던 방과 카메라는 그대로라 같은 자리에서 여러 안을 비교할 수 있다.
function SpaceBar({ book, setBook }) {
  const [editing, setEditing] = useState('');
  const [menu, setMenu] = useState(false);
  const closeMenu = useCallback(() => setMenu(false), []);
  const active = activeSpace(book);
  function create(template) {
    setMenu(false);
    setBook(current => createSpace(current, template));
  }
  function remove() {
    if (window.confirm(`'${active.name}' 배치안을 삭제할까요? 삭제하면 되돌릴 수 없어요.`)) setBook(current => removeSpace(current, active.id));
  }
  return <nav className="studio-spaces" aria-label="배치안">
    <span className="studio-spaces-label"><Layers size={16} aria-hidden="true" /> 배치안</span>
    <div className="studio-space-tabs" role="tablist" aria-label="배치안 목록">
      {book.order.map(id => <SpaceTab key={id} space={book.spaces[id]} active={id === book.activeId} editing={editing === id}
        setEditing={(on) => setEditing(on ? id : '')} select={() => setBook(current => switchSpace(current, id))}
        rename={(name) => setBook(current => renameSpace(current, id, name))} />)}
    </div>
    <div className="studio-space-actions">
      <span className="studio-space-hint"><kbd>[</kbd><kbd>]</kbd> 전환</span>
      <IconButton label="배치안 이름 바꾸기" icon={Pencil} onClick={() => setEditing(active.id)} />
      <IconButton label="배치안 복제" icon={Copy} onClick={() => create('copy')} />
      <IconButton label="배치안 삭제" icon={Trash2} disabled={book.order.length < 2} onClick={remove} />
      <div className="studio-space-new">
        <button type="button" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(open => !open)}>
          <Plus size={15} aria-hidden="true" /> 새 배치안
        </button>
        {menu && <TemplateMenu create={create} close={closeMenu} />}
      </div>
    </div>
  </nav>;
}

function ViewControls({ mode, height, setHeight, fov, setFov, daylightBrightness, setDaylightBrightness, scene, walkReady }) {
  const walking = mode === 'walk';
  return <div className="studio-view-settings" inert={walking && !walkReady}>
    {walking && <>
      <label>눈높이 <span aria-hidden="true">{height} cm</span><input type="range" min="90" max="200" step="1" value={height} aria-valuetext={`${height} cm`}
        onChange={(event) => setHeight(Number(event.target.value))} /></label>
      <label>시야각 <span aria-hidden="true">{fov}°</span><input type="range" min="45" max="95" step="1" value={fov} aria-valuetext={`${fov}°`}
        onChange={(event) => setFov(Number(event.target.value))} /></label>
    </>}
    <label>외부 밝기 <span aria-hidden="true">{daylightBrightness}%</span><input type="range" min="0" max="150" step="1" value={daylightBrightness}
      aria-valuetext={`${daylightBrightness}%`} onChange={(event) => setDaylightBrightness(Number(event.target.value))} /></label>
    {walking && <div className="studio-movement" role="group" aria-label="1인칭 이동">
      <IconButton label="왼쪽 보기" icon={RotateCcw} onClick={() => scene.current?.turn(-Math.PI / 12)} />
      <IconButton label="왼쪽으로 이동" icon={ArrowLeft} onClick={() => scene.current?.step(-1, 0)} />
      <IconButton label="앞으로 이동" icon={ArrowUp} onClick={() => scene.current?.step(0, 1)} />
      <IconButton label="뒤로 이동" icon={ArrowDown} onClick={() => scene.current?.step(0, -1)} />
      <IconButton label="오른쪽으로 이동" icon={ArrowRight} onClick={() => scene.current?.step(1, 0)} />
      <IconButton label="오른쪽 보기" icon={RotateCw} onClick={() => scene.current?.turn(Math.PI / 12)} />
    </div>}
  </div>;
}

function App() {
  const params = new URLSearchParams(location.search);
  const initialWalk = params.get('view') === 'walk';
  const [book, setBook] = useState(loadWorkspaces);
  const [saveError, setSaveError] = useState(book.error);
  const [cacheStatus, setCacheStatus] = useState('idle');
  const space = activeSpace(book);
  const [selectedId, setSelectedId] = useState(() => {
    const wanted = params.get('select');
    return (wanted && space.items.find(item => item.productId === wanted)?.id) || '';
  });
  const [showPlacedList, setShowPlacedList] = useState(false);
  const [roomId, setRoomId] = useState(() => rooms.find(room => room.id === params.get('room'))?.id ?? 'living');
  const [paletteOpen, setPaletteOpen] = useState(() => params.has('palette'));
  const [mode, setMode] = useState(initialWalk ? 'walk' : 'plan');
  const [previewOpened, setPreviewOpened] = useState(initialWalk);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, z: 0 });
  const [height, setHeight] = useState(160);
  const [fov, setFov] = useState(65);
  const [daylightBrightness, setDaylightBrightness] = useState(100);
  const [unavailable, setUnavailable] = useState(false);
  const [walkStatus, setWalkStatus] = useState('');
  const [walkReady, setWalkReady] = useState(false);
  const scene = useRef(null);
  const furnitureTools = useRef(null);
  const { items } = space;
  const selected = items.find(({ id }) => id === selectedId);
  const ToolsIcon = showPlacedList ? List : Scan;
  const room = rooms.find(({ id }) => id === roomId);
  const dimensions = measureRoom(room);

  useEffect(() => {
    if (!book.edited) return;
    try {
      saveWorkspaces(book);
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }, [book]);

  // 배치안을 바꾸면 같은 가구가 없을 때만 선택을 푼다. 방과 카메라는 그대로 두어 같은 자리에서 비교할 수 있다.
  useEffect(() => {
    if (selectedId && !items.some(item => item.id === selectedId)) setSelectedId('');
  }, [items, selectedId]);

  useEffect(() => {
    function cycle(event) {
      if (event.key !== '[' && event.key !== ']') return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.('input, select, textarea, [contenteditable="true"]')) return;
      event.preventDefault();
      setBook(current => stepSpace(current, event.key === ']' ? 1 : -1));
    }
    window.addEventListener('keydown', cycle);
    return () => window.removeEventListener('keydown', cycle);
  }, []);

  function change(transform) {
    setBook(current => editSpace(current, transform));
  }

  function undo() {
    setBook(undoSpace);
  }

  function redo() {
    setBook(redoSpace);
  }

  function update(id, patch) {
    change(existing => patchFurniture(existing, id, patch));
    if (patch.frameMount === 'wall') setRoomId('living');
    if (patch.frameMount === 'surface') {
      const room = furnitureRoom({ ...selected, ...patch }, items);
      if (room) setRoomId(room.id);
    }
  }

  function add(productId, { copy, rugTone } = {}) {
    const source = copy && rooms.find(({ boundary }) => pointInBoundary(copy.x / 1000, copy.z / 1000, boundary));
    const item = addFurniture(productId, source?.id ?? roomId, items, copy, selectedId);
    if (productOf(item)?.mount === 'wall') setRoomId('living');
    if (productId === roundRugId && rugTone) item.rugTone = rugTone;
    change(existing => [...existing, item]);
    selectItem(item.id);
  }

  function selectItem(id) {
    setSelectedId(id);
    if (id) setShowPlacedList(false);
  }

  function selectFromList(id) {
    selectItem(id);
    furnitureTools.current?.focus({ preventScroll: true });
    if (window.matchMedia('(max-width: 560px)').matches) {
      furnitureTools.current?.scrollIntoView({ block: 'start' });
    }
  }

  const pickRoom = useCallback((id) => {
    setRoomId(id);
  }, []);

  function selectRoom(id) {
    pickRoom(id);
    if (mode === 'plan') selectItem('');
  }

  function changePaletteOpen(open) {
    setPaletteOpen(open);
    if (!open && params.has('palette')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('palette');
      window.history.replaceState(window.history.state, '', url);
    }
  }

  function changeView(next) {
    if (next !== 'plan') setPreviewOpened(true);
    if (next === 'walk' && mode !== 'walk') setWalkStatus('');
    setMode(next);
  }

  const zoomPlan = useCallback((factor) => setZoom((current) => bound(current * factor, [.8, 5])), []);
  function magnify(factor) {
    if (mode === 'plan') zoomPlan(factor);
    else scene.current?.shiftView(factor);
  }

  function resetView() {
    if (mode === 'plan') {
      setZoom(1);
      setPan({ x: 0, z: 0 });
    } else {
      scene.current?.reset();
    }
  }

  async function clearCache() {
    setCacheStatus('pending');
    try {
      const response = await fetch('/api/studio/cache', { method: 'POST', cache: 'no-store' });
      setCacheStatus(response.status === 204 ? 'done' : 'error');
    } catch {
      setCacheStatus('error');
    }
  }

  function editOnPlan(event) {
    if (mode !== 'plan' || event.target.tagName !== 'CANVAS' || !selected || event.metaKey || event.ctrlKey || event.altKey) return;
    const direction = arrows[event.key];
    if (!direction) return;
    event.preventDefault();
    const step = event.shiftKey ? 10 : 50;
    update(selected.id, { x: bound(selected.x + step * direction[0], limits.x), z: bound(selected.z + step * direction[1], limits.z) });
  }

  return <>
    <header className="studio-header">
      <div className="studio-header-inner">
        <span className="studio-brand"><span><Building2 size={20} aria-hidden="true" /></span> 포레스트 플랜</span>
        <a href={params.get('finish') === 'basic' ? '/?finish=basic#floorPlan' : '/#floorPlan'}><ArrowLeft size={16} aria-hidden="true" /> 3D 평면으로</a>
        <span className={`studio-save ${saveError ? 'error' : ''}`} role="status">
          {saveError ? <><CircleAlert size={16} aria-hidden="true" /> 브라우저 저장을 확인해 주세요</> : <><Check size={16} aria-hidden="true" /> 이 브라우저에 자동 저장</>}
        </span>
        <button type="button" className="studio-furniture-action" title="저장된 배치와 설정을 유지하고 사이트 캐시를 정리해요"
          disabled={cacheStatus === 'pending'} onClick={clearCache}>
          {cacheStatus === 'done' ? <Check size={14} aria-hidden="true" /> : <Eraser size={14} aria-hidden="true" />}
          <span aria-live="polite">{cacheLabels[cacheStatus]}</span>
        </button>
        <ThemeToggle />
      </div>
    </header>
    <main className="studio-main">
      <div className="studio-heading">
        <div><h1>내 집 편집기</h1><p>운정 아이파크 포레스트 <span>·</span> 84B 확장형</p></div>
        <div className="studio-reference"><Grip size={18} aria-hidden="true" /><div><strong>{architecturalDrawing.number} 도면 기준</strong><span>실내 천장고 {mm(interiorCeilingHeight * 1000)} mm</span></div></div>
      </div>
      <SpaceBar book={book} setBook={setBook} />
      <div className="studio-workspace">
        <FurnitureAddPanel key={space.id} {...{ items, room, add }} />

        <section className="studio-view" aria-label="84B 가구 배치 보기">
          <div className="studio-toolbar">
            <div className="studio-modes" role="group" aria-label="보기 방식">
              {Object.entries(views).map(([kind, [label, Icon]]) => <button key={kind} type="button" aria-pressed={mode === kind}
                onClick={() => changeView(kind)} disabled={unavailable && mode !== 'plan' && kind !== 'plan'}><Icon size={16} aria-hidden="true" /> {label}</button>)}
            </div>
            <div className="studio-view-tools">
              <label className="studio-room"><LocateFixed size={16} aria-hidden="true" /><select aria-label="공간" value={roomId}
                onChange={(event) => selectRoom(event.target.value)}>{rooms.map((space) => <option value={space.id} key={space.id}>{roomName(space)}</option>)}</select><ChevronDown size={13} aria-hidden="true" /></label>
              <div className="studio-history" role="group" aria-label="편집 기록">
                <IconButton label="실행 취소" icon={Undo2} disabled={!space.past.length} onClick={undo} />
                <IconButton label="다시 실행" icon={Redo2} disabled={!space.future.length} onClick={redo} />
              </div>
            </div>
          </div>
          <RoomPalette key={roomId} room={room} items={items} basicKitchen={params.get('finish') === 'basic'}
            open={paletteOpen} setOpen={changePaletteOpen} />
          <div className="studio-stage" data-view={mode} onKeyDown={editOnPlan}>
            {mode === 'plan' && <PlanCanvas {...{ items, roomId, selectedId, zoom, pan, setPan, zoomPlan, selectRoom }}
              selectItem={selectItem} commitMove={({ id, x, z }) => update(id, { x, z })} />}
            {previewOpened && !unavailable && <Suspense fallback={mode === 'orbit' && <p className="studio-stage-message" role="status">3D 화면을 준비하고 있어요.</p>}>
              <Preview {...{ scene, mode, items, height, fov, daylightBrightness, setUnavailable, setWalkStatus, walkReady, setWalkReady }}
                room={roomId} selected={selectedId} onPickRoom={pickRoom} />
            </Suspense>}
            {mode === 'walk' && !walkReady && !unavailable && <p className="studio-stage-message studio-walk-loading" role="status">실내 재질과 조명을 준비하고 있어요.</p>}
            {mode === 'walk' && walkReady && !unavailable && <span className="studio-walk-crosshair" aria-hidden="true" />}
            {mode !== 'plan' && unavailable && <div className="studio-stage-message" role="status">
              <p>이 브라우저에서 3D를 열 수 없어요. 3D와 1인칭에는 WebGL 2가 필요합니다.</p>
              <button type="button" onClick={() => changeView('plan')}>평면으로 돌아가기</button>
            </div>}
            <div className="studio-camera" role="group" aria-label="화면 조절">
              {mode !== 'walk' && <>
                <IconButton label="확대" icon={Plus} onClick={() => magnify(1.2)} disabled={mode !== 'plan' && unavailable} />
                <IconButton label="축소" icon={Minus} onClick={() => magnify(1 / 1.2)} disabled={mode !== 'plan' && unavailable} />
              </>}
              <IconButton label="시점 초기화" icon={Expand} onClick={resetView} disabled={(mode !== 'plan' && unavailable) || (mode === 'walk' && !walkReady)} />
            </div>
            {mode === 'walk' && walkStatus && !unavailable && <p className="studio-walk-status" role="status">{walkStatus}</p>}
          </div>
          {mode !== 'plan' && !unavailable && <ViewControls {...{ mode, height, setHeight, fov, setFov, daylightBrightness, setDaylightBrightness, scene, walkReady }} />}
          <footer className="studio-view-footer">
            <span id="view-help">{controls[mode]}</span>
            {mode === 'plan' && <span className="studio-room-measure" title="공간의 최대 가로와 세로 치수">
              {mm(Math.round(dimensions.width * 1000))} × {mm(Math.round(dimensions.depth * 1000))} mm
            </span>}
          </footer>
        </section>

        <aside ref={furnitureTools} tabIndex={-1} className="studio-inspector" aria-labelledby="inspector-title">
          <div className="studio-panel-heading studio-furniture-tools-heading">
            <ToolsIcon size={18} aria-hidden="true" /><h2 id="inspector-title">{showPlacedList ? '배치 목록' : '배치 상세'}</h2>
            <button type="button" className="studio-furniture-action" aria-controls="placed-furniture-list"
              aria-expanded={showPlacedList} onClick={() => setShowPlacedList(open => !open)}>
              {showPlacedList ? '배치 상세' : '배치 목록'}
            </button>
          </div>
          <div id="placed-furniture-list" hidden={!showPlacedList}>
            <PlacedFurnitureList key={space.id} {...{ items, selectedId }} select={selectFromList} clear={() => change(() => [])} />
          </div>
          <div hidden={showPlacedList}>
            {selected ? <Inspector key={selected.id} item={selected} items={items} commit={(patch) => update(selected.id, patch)}
              duplicate={() => add(null, { copy: selected })} remove={() => change(existing => existing.filter(({ id }) => id !== selected.id))} />
              : <div className="studio-furniture-empty"><Box size={25} aria-hidden="true" /><p>평면에서 가구를 선택하면 상세를 편집할 수 있어요.</p></div>}
          </div>
        </aside>
      </div>
    </main>
  </>;
}

function FridgeDialog({ item, commit, close }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={dialog} className="fridge-dialog" aria-label="비스포크 1도어 제품 보기" onCancel={close}>
    <Suspense fallback={<p role="status">3D 모델을 준비하고 있어요.</p>}>
      <FridgeShowroom item={item} commit={commit} close={close} />
    </Suspense>
  </dialog>;
}

function StandaloneFridge() {
  const [item, setItem] = useState(() => {
    const params = new URLSearchParams(location.search);
    return { ...modelPatch(fridgeSetId), panelColors: Object.fromEntries(fridgeColumns.map(c => [c.key, params.get(c.key)])) };
  });
  function commit(patch) {
    const next = { ...item, ...patch }, url = new URL(location.href);
    for (const column of fridgeColumns) {
      const value = doorColor(next, column);
      if (value === column.color) url.searchParams.delete(column.key);
      else url.searchParams.set(column.key, value);
    }
    window.history.replaceState(null, '', url);
    setItem(next);
  }
  return <main className="fridge-page"><title>비스포크 키친핏 1도어 3종 세트 | 포레스트 플랜</title><Suspense fallback={<p role="status">3D 모델을 준비하고 있어요.</p>}>
    <FridgeShowroom item={item} commit={commit} />
  </Suspense></main>;
}

createRoot(document.getElementById('root')).render(new URLSearchParams(location.search).get('product') === fridgeSetId
  ? <StandaloneFridge /> : <App />);
