import { useState } from 'react';
import { Check, Pipette } from 'lucide-react';
import { doorColor, doorPalette, fridgeColumns } from './bespokeColumns.js';

export default function FridgePanels({ item, commit }) {
  const [column, setColumn] = useState(fridgeColumns[0]);
  const color = doorColor(item, column);
  function change(value) {
    if (value !== color) commit({ panelColors: { ...item.panelColors, [column.key]: value } });
  }
  return <fieldset className="fridge-panels">
    <legend>도어 패널 색상</legend>
    <div className="fridge-doors" role="group" aria-label="색상을 바꿀 도어">
      {fridgeColumns.map(spec => <button type="button" key={spec.key} aria-pressed={column === spec}
        onClick={() => setColumn(spec)}>
        <i aria-hidden="true" style={{ backgroundColor: doorColor(item, spec) }} />{spec.label}
      </button>)}
    </div>
    <div className="fridge-current" aria-live="polite">
      <strong>{doorPalette.get(color) ?? '사용자 색상'}</strong><span>{color.toUpperCase()}</span>
    </div>
    <div className="fridge-swatches" role="group" aria-label={column.label + ' 패널 색상 견본'}>
      {Array.from(doorPalette, ([hex, name]) => <button type="button" key={hex} title={name} aria-label={name}
        aria-pressed={color === hex} style={{ backgroundColor: hex }} onClick={() => change(hex)}>
        {color === hex && <Check size={14} aria-hidden="true" color={hex === '#575c62' ? 'white' : '#27362f'} />}
      </button>)}
    </div>
    <label className="fridge-custom-color">
      <Pipette size={14} aria-hidden="true" />직접 선택
      <input type="color" aria-label={column.label + ' 패널 사용자 색상'} value={color} onChange={event => change(event.target.value)} />
    </label>
  </fieldset>;
}
