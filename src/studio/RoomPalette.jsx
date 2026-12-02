import { useMemo } from 'react';
import { ChevronDown, Palette } from 'lucide-react';
import { roomName } from '../floorPlan84b.js';
import { currentRoomPalette, livingSchemes } from './roomPalette.js';
import { presetFurniture, presets } from './layout.js';

function ColorBand({ colors, compact = false }) {
  return <span className={'studio-color-band' + (compact ? ' compact' : '')} aria-hidden="true">
    {colors.map(({ color, percent }) => <span key={color} style={{ backgroundColor: color, flexGrow: percent }} />)}
  </span>;
}

export default function RoomPalette({ room, items, basicKitchen, view, setView }) {
  const choices = [
    ['current', '현재 배치'],
    ...Object.entries(presets).filter(([, preset]) => preset.room === room.id).map(([key, preset]) => [key, preset.name + ' 예시']),
    ...(room.id === 'living' ? Object.entries(livingSchemes).map(([key, scheme]) => [key, scheme.title]) : []),
  ];
  const scheme = choices.some(([key]) => key === view) ? view : 'current';
  const preset = presets[scheme];
  const actual = useMemo(() => currentRoomPalette(room, preset ? presetFurniture(preset) : items, basicKitchen), [room, items, basicKitchen, preset]);
  const target = livingSchemes[scheme];
  const colors = target ? target.colors.map(([color, label, percent, source]) =>
    ({ color, label, percent, sources: [source] })) : actual;
  const title = roomName(room) + ' 색상 팔레트';

  return <section className="studio-palette" aria-label={title}>
    <button type="button" id="studio-palette-toggle" className="studio-palette-toggle" aria-expanded={view !== null} aria-controls="studio-palette-detail"
      onClick={() => setView(view === null ? 'current' : null)}>
      <Palette size={17} aria-hidden="true" /><strong>{title}</strong>
      <ColorBand colors={colors} compact /><ChevronDown size={16} aria-hidden="true" />
    </button>
    <div id="studio-palette-detail" className="studio-palette-body" hidden={view === null}>
      {choices.length > 1 && <div className="studio-palette-schemes" role="group" aria-label={roomName(room) + ' 배색 비교'}>
        {choices.map(([key, name]) => <button key={key} type="button"
          aria-pressed={scheme === key} onClick={() => setView(key)}>{name}</button>)}
      </div>}
      <ColorBand colors={colors} />
      <ul key={scheme} className="studio-palette-colors" data-target={Boolean(target)} aria-label={target ? '제안 색상별 목표 비율' : '배치 색상별 추정 비율'}>
        {colors.map(({ color, label, percent, sources }) =>
          <li key={color}><details>
            <summary><span className="studio-color-chip" style={{ backgroundColor: color }} />
              <span>{label}</span><strong>{percent || '<0.1'}%</strong><ChevronDown size={12} aria-hidden="true" />
            </summary>
            <div className="studio-color-info"><code>{color.toUpperCase()}</code>
              {sources.map(source => <span key={source}>{source}</span>)}
            </div>
          </details></li>)}
      </ul>
      {target ? <p className="studio-palette-note">커튼·러그, 소파, 목재 가구와 쿠션에 제안하는 목표 비율이에요.</p>
        : <details className="studio-palette-method"><summary>{preset ? '배치 예시' : '현재 배치'}의 면적 추정 기준</summary>
          <p>도면의 바닥·벽 마감과 붙박이 상판·수납장, 배치한 가구의 대표 면적을 합산해요.
            가구는 중심이 놓인 공간에 속하고, 앞면과 윗면 중 큰 면을 사용해요. 냉장고 세트는 도어별 전면 색을 써요.
            바닥과 벽은 가구에 가려진 부분도 포함해요.</p>
        </details>}
    </div>
  </section>;
}
