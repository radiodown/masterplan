import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Box, ChevronDown, Layers3, MapPin, Mouse, RotateCcw, Ruler, Scan, ZoomIn, ZoomOut } from 'lucide-react';
import { architecturalDrawing, areaEstimate, areaReviewDrawings, bathrooms, doors, interiorCeilingHeight, measureRoom, publishedExclusiveArea, roomName, rooms, structure } from './floorPlan84b.js';
import { mountFloorPlan } from './floorPlanScene.js';
import { loadFloorPlanSpace, workspaceStorageKey } from './studio/workspaces.js';
import { INDUCTION_OPTION } from '../shared/project.js';
import { finishes84b, finishSampleUrl, roomFinishes } from './finishSchedule84b.js';
import './floorPlan.css';

const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const millimeters = (meters) => (meters * 1000).toLocaleString('ko-KR', { maximumFractionDigits: 0 });
const measurement = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const estimatedArea = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const finishListUrl = new URL('../materials_84B.pdf', import.meta.url).href;
const renderViews = { living: 'living', kitchen: 'kitchen', 'primary-bath': 'bathroom', 'bedroom-1': 'bedroom' };
const shelfNotes = {
  'pantry-1': '현관 쪽으로 열리는 두 문 안에 ㄱ자 선반이 있습니다. 선반 높이와 간격은 참고 사진을 기준으로 잡았습니다.',
  'pantry-2': '복도에서 보이는 앞벽과 왼쪽 벽에 ㄱ자 선반이 이어집니다. 앞벽 아래는 큰 짐을 놓도록 비웠고, 선반 높이는 현관 팬트리를 참고했습니다.',
  'bedroom-1-dressing': '84B 확장형 도면 A1-1208에는 창 없는 끝벽을 따라 ㄷ자 선반이 배치됩니다. 선반 단수와 행거봉 높이는 참고 사진을 바탕으로 추정했습니다.',
  'bedroom-2-dressing': 'ㄷ자 선반 안쪽 양옆에 긴 옷용 행거와 2단 행거를 배치했습니다. 봉과 선반 높이는 안방 드레스룸을, 문 마감은 침실특화 사양을 참고했습니다.',
};

function RoomFinishList({ room }) {
  const { wall, floor, accent } = roomFinishes(room);
  const still = renderViews[room.id];
  const rows = [['바닥', floor], [room.id === 'kitchen' ? '식당 쪽 벽' : '벽', wall]];
  if (accent) rows.push([accent === 'art' ? '아트월' : '조리대 벽', accent]);
  const powder = room.id === 'powder';
  const shelfNote = shelfNotes[room.id];
  const storageDoor = doors.find(door => door.roomId === room.id);
  const entry = room.id === 'entry';
  if (powder) rows.push(['화장대 하부 수납장', 'cabinetPet'], ['화장대 상판', 'entryStone']);
  if (entry) rows.push(['붙박이 신발장 문 · PET 시트', 'cabinetPet']);
  if (storageDoor) rows.push([storageDoor.name + ' · PET 시트', 'cabinetPet']);
  if (shelfNote) rows.push(['시스템 선반 · PVC 시트', 'trim']);
  const sources = powder ? [[3, '가구 마감표 3쪽'], [7, '상판 마감표 7쪽']] : [[6, '마감표 6–9쪽']];
  if (entry || shelfNote) sources.push([3, room.id === 'bedroom-1-dressing' ? '선반 마감표 3쪽' : '가구 마감표 3쪽']);
  return <section className="floor-finishes" aria-label="기본 마감">
    <h3>{roomName(room)} 기본 마감</h3>
    <ul>{rows.map(([part, key]) => {
      const { label, color, sample } = finishes84b[key];
      return <li key={part}>
        <span className="finish-swatch" aria-hidden="true" style={{ backgroundColor: color,
          backgroundImage: sample ? `url("${finishSampleUrl(sample)}")` : undefined }} />
        <span><small>{part}</small>{label}</span>
      </li>;
    })}</ul>
    {room.id === 'kitchen' && <p className="floor-sheet-note">선택 옵션 · {INDUCTION_OPTION.title}</p>}
    {powder && <p className="floor-sheet-note">화장대 치수와 수납장의 서랍·문짝 분할은 도면과 참고 사진을 바탕으로 추정했습니다.</p>}
    {entry && <p className="floor-sheet-note">팬트리 1 맞은편에는 천장까지 이어지는 네 짝 신발장이 있습니다.</p>}
    {shelfNote && <p className="floor-sheet-note">{shelfNote}</p>}
    {still && <a className="floor-render" href={`/renders/84B-${still}.png`} target="_blank" rel="noopener">
      <img src={`/renders/84B-${still}-preview.webp`} alt="" width="480" height="300" loading="lazy" />
      <span>{room.name} 렌더 원본 <ArrowUpRight size={14} aria-hidden="true" /></span>
    </a>}
    <div className="finish-links">
      <a href={`/studio/?finish=basic&view=walk&room=${room.id}`} target="_blank" rel="noopener">기본형 1인칭 보기 <ArrowUpRight size={13} aria-hidden="true" /></a>
      {sources.map(([page, label]) => <a key={page} href={`${finishListUrl}#page=${page}`} target="_blank" rel="noopener">{label} <ArrowUpRight size={13} aria-hidden="true" /></a>)}
    </div>
  </section>;
}

export default function FloorPlan() {
  const viewport = useRef(null);
  const roomLabel = useRef(null);
  const rulerOverlay = useRef(null);
  const viewer = useRef(null);
  const [mode, setMode] = useState('orbit');
  const [fullHeight, setFullHeight] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [showAreaReview, setShowAreaReview] = useState(false);
  const [rulerEnabled, setRulerEnabled] = useState(false);
  const [rulerReading, setRulerReading] = useState(null);
  const [layoutName, setLayoutName] = useState('');
  const selectedRoom = rooms.find(({ id }) => id === selectedId);
  const selectedBath = bathrooms[selectedId];
  const dimensions = selectedRoom && measureRoom(selectedRoom);
  const distance = rulerReading?.distance == null ? '' : `${measurement.format(rulerReading.distance)} m`;

  useEffect(() => {
    try {
      const scene = mountFloorPlan(viewport.current, roomLabel.current, rulerOverlay.current, {
        onPickRoom: setSelectedId,
        onMeasure: setRulerReading,
      });
      viewer.current = scene;
      return () => {
        viewer.current = null;
        scene.dispose();
      };
    } catch (error) {
      console.error('84B 3D 뷰어를 시작하지 못했습니다.', error);
      setUnavailable(true);
    }
  }, []);

  useEffect(() => {
    function syncLayout() {
      const { name, items } = loadFloorPlanSpace();
      viewer.current?.setItems(items);
      setLayoutName(name);
    }
    function onStorage(event) {
      if (event.key === workspaceStorageKey || event.key === null) syncLayout();
    }
    window.addEventListener('storage', onStorage);
    syncLayout();
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    viewer.current?.highlightRoom(selectedId);
  }, [selectedId]);

  function changeView(nextMode) {
    setMode(nextMode);
    viewer.current?.setView(nextMode);
  }

  function toggleRuler() {
    setRulerEnabled(!rulerEnabled);
    viewer.current?.setRulerEnabled(!rulerEnabled);
  }

  function handleKeys(event) {
    const direction = arrows[event.key];
    if (direction) viewer.current?.move(...direction);
    else if (event.key === '+' || event.key === '=') viewer.current?.zoom(1.2);
    else if (event.key === '-') viewer.current?.zoom(1 / 1.2);
    else if (event.key === 'Home') viewer.current?.resetView();
    else if (rulerEnabled && event.key === 'Escape') viewer.current?.clearRuler();
    else if (rulerEnabled && (event.key === 'Enter' || event.key === ' ')) {
      if (!event.repeat) viewer.current?.pickRulerAtCenter();
    }
    else if (!rulerEnabled && (event.key.toLowerCase() === 'e' || event.code === 'KeyE') &&
      !event.altKey && !event.ctrlKey && !event.metaKey) {
      if (!event.repeat) viewer.current?.toggleDoorAtCenter();
    }
    else return;
    event.preventDefault();
  }

  return <section aria-labelledby="floor-plan-title">
    <header className="page-heading floor-plan-heading">
      <div>
        <h1 id="floor-plan-title">84B 3D 평면</h1>
        <p>운정 아이파크 포레스트 <span aria-hidden="true">·</span> {architecturalDrawing.building} {architecturalDrawing.floor} 도면 기준
          {layoutName && <> <span aria-hidden="true">·</span> {layoutName}</>}
        </p>
      </div>
      <a className="button primary studio-link" href={new URLSearchParams(location.search).get('finish') === 'basic' ? '/studio/?finish=basic' : '/studio/'} target="_blank" rel="noopener">내 집 편집기 <ArrowUpRight size={16} aria-hidden="true" /><span className="studio-link-note">새 탭</span></a>
    </header>
    <div className="floor-plan-layout">
      <section className="floor-viewer" aria-label="84B 평면 뷰어">
        <div className="floor-toolbar">
          <div className="floor-tools">
            <div className="floor-modes" role="group" aria-label="보기 방식">
              <button type="button" aria-pressed={mode === 'orbit'} onClick={() => changeView('orbit')} disabled={unavailable}>
                <Box size={16} aria-hidden="true" /> 3D
              </button>
              <button type="button" aria-pressed={mode === 'plan'} onClick={() => changeView('plan')} disabled={unavailable}>
                <Scan size={16} aria-hidden="true" /> 위에서 보기
              </button>
            </div>
            <button className="floor-ruler-button" type="button" aria-pressed={rulerEnabled} onClick={toggleRuler} disabled={unavailable}>
              <Ruler size={16} aria-hidden="true" /> 줄자
            </button>
            <button className="floor-area-button" type="button" aria-pressed={showAreaReview} disabled={unavailable} onClick={() => {
              setShowAreaReview(!showAreaReview);
              viewer.current?.setAreaReview(!showAreaReview);
            }}>
              <Layers3 size={16} aria-hidden="true" /> 전용면적 범위
            </button>
          </div>
          <div className="floor-toggles">
            <label><input type="checkbox" checked={fullHeight} disabled={unavailable} onChange={(event) => {
              setFullHeight(event.target.checked);
              viewer.current?.setFullHeight(event.target.checked);
            }} />전체 벽 높이 {millimeters(interiorCeilingHeight)} mm</label>
          </div>
        </div>
        <div className="floor-measurements">
          <label className="floor-room-picker">
            <MapPin size={17} aria-hidden="true" />
            <select aria-label="측정할 공간" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
              <option value="">공간 선택</option>
              {rooms.map((room) => <option key={room.id} value={room.id}>{roomName(room)}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
          <div className="floor-room-values" role="status" aria-label={selectedRoom && roomName(selectedRoom)}>
            {dimensions ? <>
              <span>가로 × 세로 <strong>{measurement.format(dimensions.width)} m × {measurement.format(dimensions.depth)} m</strong></span>
              <span>바닥 면적 <strong>{measurement.format(dimensions.area)} ㎡</strong></span>
              {selectedBath && <span>{selectedBath.fixture === 'tub' ? '욕조' : '샤워'} 구획 <strong>
                {measurement.format(Math.abs(selectedBath.oppositeX - selectedBath.wetWallX))} m × {measurement.format(selectedBath.stepZ - selectedBath.backZ)} m
              </strong></span>}
            </> : <>
              <span>전용면적 검산 <strong>약 {measurement.format(areaEstimate.exclusive)} ㎡</strong></span>
              <span>확장형 도면 실내 <strong>약 {measurement.format(areaEstimate.interior)} ㎡</strong></span>
              <span>3D 부속공간 포함 <strong>약 {estimatedArea.format(areaEstimate.withAccessorySpaces)} ㎡</strong></span>
            </>}
          </div>
          {selectedBath && !unavailable && <button type="button" className="button secondary floor-bath-focus"
            onClick={() => viewer.current?.focusBathroom(selectedId)}><ZoomIn size={15} aria-hidden="true" />욕실 확대</button>}
        </div>
        {rulerEnabled && <div className="floor-ruler-controls">
          <div id="floor-ruler-status" role="status">
            {distance ? <>{rulerReading.axis === 'x' ? '가로 거리' : '세로 거리'} <strong>{distance}</strong></>
              : rulerReading ? '끝점을 찍으면 가로·세로로 맞춥니다.'
                : '가로·세로 거리를 잴 시작점을 선택하세요.'}
          </div>
          <button className="floor-ruler-clear" type="button" disabled={!rulerReading} onClick={() => {
            viewer.current?.clearRuler();
            viewport.current?.focus({ preventScroll: true });
          }}>지우기</button>
        </div>}
        <div className="floor-stage" data-ruler={rulerEnabled || undefined}>
          <div ref={viewport} className="floor-viewport" role="group" aria-label="84B 3D 모델"
            aria-describedby={['floor-controls-hint', rulerEnabled && 'floor-ruler-status', showAreaReview && 'floor-area-legend'].filter(Boolean).join(' ')}
            tabIndex={unavailable ? undefined : 0} onKeyDown={handleKeys} />
          {showAreaReview && <ul className="floor-area-legend" id="floor-area-legend" aria-label="전용면적 범례">
            <li data-area="interior">기본형 실내</li>
            <li data-area="balcony">발코니 포함 구간</li>
            <li data-area="service">설비 제외 구간</li>
          </ul>}
          <span ref={roomLabel} className="floor-room-label" aria-hidden="true" hidden />
          <div ref={rulerOverlay} className="floor-ruler-overlay" aria-hidden="true" hidden={!rulerReading}>
            <span className="floor-ruler-start" />
            {distance && <>
              <span className="floor-ruler-line" />
              <span className="floor-ruler-end" />
              <span className="floor-ruler-distance">{distance}</span>
            </>}
          </div>
          {!unavailable && <div className="floor-camera" role="group" aria-label="카메라 조작">
            <button type="button" className="icon-button" title="확대" aria-label="확대" onClick={() => viewer.current?.zoom(1.2)}><ZoomIn size={18} aria-hidden="true" /></button>
            <button type="button" className="icon-button" title="축소" aria-label="축소" onClick={() => viewer.current?.zoom(1 / 1.2)}><ZoomOut size={18} aria-hidden="true" /></button>
            <button type="button" className="icon-button" title="시점 초기화" aria-label="시점 초기화" onClick={() => viewer.current?.resetView()}><RotateCcw size={17} aria-hidden="true" /></button>
          </div>}
          {unavailable && <p className="floor-error" role="status">이 브라우저에서 3D 화면을 시작할 수 없습니다. WebGL 2를 지원하는 브라우저에서 열어 주세요.</p>}
        </div>
        <p className="floor-hint" id="floor-controls-hint"><Mouse size={15} aria-hidden="true" />
          {mode === 'orbit' ? '드래그로 회전 · 휠로 확대·축소 · 화면 클릭 후 WASD로 중심 이동' : '드래그로 이동 · 휠로 확대·축소'}
          {!rulerEnabled && ' · 문을 눌러 여닫기'}
          <span className="floor-key-hint">{rulerEnabled ? '방향키로 조준 · Enter로 점 선택 · Esc로 지우기' : '방향키와 + / − 키로도 조작할 수 있어요.'}</span>
        </p>
      </section>
      <aside className="floor-sheet" aria-labelledby="floor-sheet-title">
        <h2 id="floor-sheet-title"><Layers3 size={17} aria-hidden="true" /> 도면 기준</h2>
        <p className="floor-sheet-reference">{architecturalDrawing.number} · {architecturalDrawing.building} 건축평면도</p>
        <RoomFinishList room={selectedRoom ?? rooms.find(room => room.id === 'living')} />
        <dl>
          <div><dt>구조 그리드</dt><dd>{structure.grid.map(millimeters).join(' × ')} mm</dd></div>
          <div><dt>실내 천장고</dt><dd>{millimeters(interiorCeilingHeight)} mm</dd></div>
          <div><dt>구조 층고</dt><dd>{millimeters(structure.storey)} mm</dd></div>
          <div><dt>일반 / 욕실 슬래브</dt><dd>{millimeters(structure.slab)} / {millimeters(structure.bathroomSlab)} mm</dd></div>
          <div><dt>모집공고 전용면적</dt><dd>{publishedExclusiveArea.toFixed(4)} ㎡</dd></div>
        </dl>
        <p className="floor-sheet-note">벽과 바닥은 건축평면도의 마감선에 맞췄습니다. 외곽 골조와 층고는 {structure.drawing} 구조도를 참고했습니다. 거실과 주방은 외벽이 꺾이는 선에서 나눴습니다.</p>
        <p className="floor-sheet-note">공용욕실(욕실 1) 주변의 PS·TPS/EPS 설비 공간은 욕실과 세대 면적 계산에서 제외했습니다.</p>
        <p className="floor-sheet-note">욕실 기구와 출입문 배치는 {areaReviewDrawings.expanded} 확장형 평면도 기준입니다. 색상과 무늬는 마감표 견본을 따랐습니다. 마루는 95 × 800 mm 판으로 가정했고, 아트월은 안방(침실 1) 쪽 거실 벽을 따라 큰 창 쪽 모서리까지 적용했습니다.</p>
        <p className="floor-sheet-note">마감표에 별도 표기가 없는 현관·복도·식당 벽은 거실 벽지, 파우더룸 벽은 안방 벽지, 다용도실·실외기실은 발코니 마감을 준용했습니다.</p>
        <p className="floor-sheet-note">전용면적 검산에는 {areaReviewDrawings.basic} 기본형 실내 {measurement.format(areaEstimate.basicInterior)} ㎡에 발코니 일부 {measurement.format(areaEstimate.balconyArea)} ㎡를 더하고, 욕실 2 옆 설비 구획 {measurement.format(areaEstimate.serviceArea)} ㎡를 뺐습니다.</p>
      </aside>
    </div>
  </section>;
}
