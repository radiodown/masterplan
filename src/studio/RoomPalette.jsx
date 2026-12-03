import { useMemo } from 'react';
import { ChevronDown, Palette } from 'lucide-react';
import { roomName } from '../floorPlan84b.js';
import { currentRoomPalette } from './roomPalette.js';

function ColorBand({ colors, compact = false }) {
  return <span className={'studio-color-band' + (compact ? ' compact' : '')} aria-hidden="true">
    {colors.map(({ color, percent }) => <span key={color} style={{ backgroundColor: color, flexGrow: percent }} />)}
  </span>;
}

export default function RoomPalette({ room, items, basicKitchen, open, setOpen }) {
  const colors = useMemo(() => currentRoomPalette(room, items, basicKitchen), [room, items, basicKitchen]);
  const title = roomName(room) + ' 색상 팔레트';

  return <section className="studio-palette" aria-label={title}>
    <button type="button" id="studio-palette-toggle" className="studio-palette-toggle" aria-expanded={open} aria-controls="studio-palette-detail"
      onClick={() => setOpen(!open)}>
      <Palette size={17} aria-hidden="true" /><strong>{title}</strong>
      <ColorBand colors={colors} compact /><ChevronDown size={16} aria-hidden="true" />
    </button>
    <div id="studio-palette-detail" className="studio-palette-body" hidden={!open}>
      <ColorBand colors={colors} />
      <ul className="studio-palette-colors" aria-label="배치 색상별 추정 비율">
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
      <details className="studio-palette-method"><summary>현재 배치의 면적 추정 기준</summary>
        <p>도면의 바닥·벽 마감과 붙박이 상판·수납장, 배치한 가구의 대표 면적을 합산해요.
          가구는 중심이 놓인 공간에 속하고, 앞면과 윗면 중 큰 면을 사용해요. 냉장고 세트는 도어별 전면 색을 써요.
          바닥과 벽은 가구에 가려진 부분도 포함해요.</p>
      </details>
    </div>
  </section>;
}
