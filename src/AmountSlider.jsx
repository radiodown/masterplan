import { useId, useRef } from 'react';
import { Pencil } from 'lucide-react';
import { Money, number } from './ui.jsx';

export function AmountSlider({ id, caption, label, value, max, step = 1, readout = value, amountPrefix, amountField, stops, onSelect, ...rangeEvents }) {
  const generatedId = useId();
  const field = useRef(null);
  const inputId = id ?? generatedId;
  const progress = `${value / max * 100}%`;
  const markers = stops?.map(({ amount }) => amount)
    ?? (step > 1 ? Array.from({ length: Math.floor(max / step) + 1 }, (_, index) => index * step) : []);

  return <div className="amount-slider">
    <div className="amount-slider-caption">
      <label htmlFor={inputId}>{caption}</label>
      <div className="amount-slider-controls">
        {amountPrefix}
        <div className="amount-slider-amount">
          {amountField ? <>
            <button type="button" className="amount-slider-edit" aria-label={`${caption} 직접 입력`} onClick={() => {
              const input = field.current.querySelector('input');
              input.focus();
              input.select();
            }}><Money value={readout} className="amount-slider-readout" /><Pencil size={12} aria-hidden="true" /></button>
            <div ref={field} className="amount-slider-field">{amountField}</div>
          </> : <Money value={readout} className="amount-slider-readout" />}
        </div>
      </div>
    </div>
    <div className="amount-slider-bar" data-empty={value === 0 ? '' : undefined} style={{ '--slider-progress': progress }}>
      <div className="amount-slider-path">
        <div className="amount-slider-fill" aria-hidden="true" />
        {markers.map((amount) => <span className="amount-slider-marker" key={amount} aria-hidden="true"
          data-passed={amount <= value ? '' : undefined} style={{ left: `${amount / max * 100}%` }} />)}
      </div>
      <input className="amount-slider-input" id={inputId} type="range" min="0" max={max} step={step} value={value}
        aria-label={label} aria-valuetext={`${number(value)}만원`} {...rangeEvents} />
    </div>
    {stops ? <div className="amount-slider-scale amount-slider-stops">
      {stops.map(({ amount, text, label }) => <button key={amount} type="button" style={{ left: `${amount / max * 100}%` }}
        aria-label={label} aria-pressed={value === amount} onClick={() => onSelect(amount)}>{text}</button>)}
    </div> : <div className="amount-slider-scale amount-slider-ends" aria-hidden="true">
      <span>0</span><span>{number(max)}만원</span>
    </div>}
  </div>;
}
