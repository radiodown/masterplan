import { useRef, useState } from 'react';
import { CalendarDays, Coins, Landmark, Pencil, PiggyBank, Plus, Wallet } from 'lucide-react';
import { PURCHASE_PRICE } from '../shared/project.js';
import { AmountSlider } from './AmountSlider.jsx';
import { Money, RowActions, UnitField, dateLabel } from './ui.jsx';
import { GaugeTrack } from './GaugeTrack.jsx';
import { useGaugeEntrance } from './useGaugeEntrance.js';

function FundingGauge({ summary }) {
  const { fill, entrance } = useGaugeEntrance();
  const {
    totalExpense, extraExpense, funded, plannedFunds, totalAdditionalFunding, closingGap, earlyFunding,
    paidAmount, assetsUsed, savingsUsed, prepaymentTotal,
  } = summary;
  const { privateForClosing } = summary.repayment;
  const showFinancing = earlyFunding > 0 || privateForClosing > 0;
  const share = (amount) => amount / totalExpense * 100;
  const progress = totalAdditionalFunding > 0
    ? Math.min(99.9, Math.round(share(funded + plannedFunds) * 10) / 10)
    : 100;
  const displayedProgress = entrance < 1 ? Math.floor(progress * entrance * 10) / 10 : progress;
  const sources = [
    { id: 'paid', label: '납부 완료', amount: paidAmount, tone: 'paid' },
    { id: 'assets', label: '보유자산', amount: assetsUsed, tone: 'assets' },
    { id: 'savings', label: '월저축 반영액', amount: savingsUsed, tone: 'planned' },
    { id: 'prepayment', label: '중도금 상환', amount: prepaymentTotal, tone: 'prepayment' },
  ];
  const segments = [...sources,
    { id: 'shortfall', label: '입주 전 부족한 현금', amount: earlyFunding, tone: 'shortfall' },
    { id: 'closing', label: privateForClosing > 0 ? '입주일 부족 금액' : '입주 시 필요 주담대', amount: closingGap, tone: 'uncovered' },
  ].map((segment) => ({ ...segment, share: share(segment.amount) }));
  return <>
    <section className="funding-summary panel" aria-labelledby="funding-title" style={{ '--purchase-share': `${share(PURCHASE_PRICE)}%` }}>
      <h2 id="funding-title"><Wallet size={17} aria-hidden="true" />전체 필요 금액</h2>
      <Money value={totalExpense} className="gauge-amount" />
      <dl className="funding-costs" aria-label="전체 필요 금액 구성">
        <div><dt>분양대금</dt><dd><Money value={PURCHASE_PRICE} /><small>{share(PURCHASE_PRICE).toFixed(1)}%</small></dd></div>
        <div><dt>기타 비용</dt><dd><Money value={extraExpense} /><small>{share(extraExpense).toFixed(1)}%</small></dd></div>
      </dl>
      <div className="funding-progress"><span>자금 확보율</span><strong>{displayedProgress}<small>%</small></strong></div>
      <GaugeTrack {...{ fill, segments, progress }} label="전체 필요 금액 대비 확보율" className="funding-track" />
      <div className="gauge-scale" aria-hidden="true"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div>
      {earlyFunding > 0 && <p className="gauge-note gauge-shortfall-label">
        {dateLabel(summary.firstShortfall)}부터 입주 전 현금 <Money value={earlyFunding} /> 필요
      </p>}
    </section>
    <dl className="gauge-legend funding-legend panel" aria-label="자금 구성">
      {sources.map(({ id, label, amount, tone }) => <div key={id}>
        <dt><i className={`dot-${tone}`} aria-hidden="true" />{label}</dt><dd><Money value={amount} /></dd>
      </div>)}
      <div className="gauge-remaining">
        <dt><i aria-hidden="true" />추가 필요 금액</dt>
        <dd><Money value={totalAdditionalFunding} />
          {!showFinancing && <span className="gauge-loan-label">입주 시 필요 주담대</span>}
        </dd>
      </div>
    </dl>
  </>;
}

function AssetsPane({ plan, summary, editAsset, removeAsset }) {
  return <section className="plan-pane assets-pane" aria-labelledby="assets-title">
    <div className="pane-heading">
      <div><h2 id="assets-title"><Coins size={17} aria-hidden="true" />보유자산</h2><p>{dateLabel(plan.asOf)} 기준</p></div>
      <button className="button subtle" type="button" onClick={() => editAsset()}><Plus size={16} /> 자산 추가</button>
    </div>
    {plan.assets.length === 0 ? <p className="pane-empty">예금, 적금 등 입주에 사용할 자산을 추가하세요.</p> : <>
      <ul className="item-list">
        {plan.assets.map((asset) => <li key={asset.id}>
          <span className="item-name">{asset.name}</span><Money value={asset.amount} />
          <RowActions label={asset.name} onEdit={() => editAsset(asset)} onRemove={() => removeAsset(asset)} />
        </li>)}
      </ul>
      <p className="pane-total">합계 <Money value={summary.assets} /></p>
    </>}
  </section>;
}

const SAVINGS_SLIDER_MAX = 1000;
const SAVINGS_SLIDER_STEP = 100;

function SavingsPane({ plan, summary, commit }) {
  const [amount, setAmount] = useState(plan.savings.amount ? String(plan.savings.amount) : '');
  const [firstDate, setFirstDate] = useState(plan.savings.firstDate);
  const dateInput = useRef(null);

  function changeAmount(value, valid) {
    setAmount(value);
    if (valid && Number(value) !== plan.savings.amount) {
      commit((current) => ({ ...current, savings: { ...current.savings, amount: Number(value) } }));
    }
  }

  function changeDate(event) {
    const { value, validity } = event.target;
    setFirstDate(value);
    if (validity.valid && value !== plan.savings.firstDate) {
      commit((current) => ({ ...current, savings: { ...current.savings, firstDate: value } }));
    }
  }

  const sliderAmount = Math.min(SAVINGS_SLIDER_MAX, Math.round(plan.savings.amount / SAVINGS_SLIDER_STEP) * SAVINGS_SLIDER_STEP);
  return <section className="plan-pane savings-pane" aria-labelledby="savings-title">
    <div className="pane-heading plan-control-heading"><h2 id="savings-title"><PiggyBank size={17} aria-hidden="true" />월 저축</h2>
      <p>입주일까지 {summary.savingsCount}회 · <Money value={summary.savings} /></p>
    </div>
    <AmountSlider caption="월 저축액" label="월 저축액 빠른 조정" value={sliderAmount} readout={plan.savings.amount}
      max={SAVINGS_SLIDER_MAX} step={SAVINGS_SLIDER_STEP}
      onChange={(event) => changeAmount(event.target.value, true)}
      amountPrefix={<div className="savings-date">
        <button type="button" aria-label="첫 저축일 수정" title="첫 저축일 수정" onClick={() => dateInput.current.focus()}>
          <time dateTime={plan.savings.firstDate}>{dateLabel(plan.savings.firstDate)}</time><Pencil size={11} aria-hidden="true" />
        </button>
        <input ref={dateInput} aria-label="첫 저축일" tabIndex={-1} type="date" required min={plan.asOf} max="2099-12-31"
          value={firstDate} onChange={changeDate} onBlur={() => setFirstDate(plan.savings.firstDate)} />
      </div>}
      amountField={<UnitField label="월 저축액" min="0" step="1" placeholder="0" value={amount}
        onChange={(event) => changeAmount(event.target.value, event.target.validity.valid)}
        onBlur={() => setAmount(plan.savings.amount ? String(plan.savings.amount) : '')} />} />
  </section>;
}

const PREPAYMENT_SNAP_PIXELS = 12;

function PrepaymentsPane({ plan, summary, commit, editPrepayment, removePrepayment }) {
  const { slider, prepaymentTotal } = summary;
  const pointerAdjustment = useRef(false);
  const stops = slider.tranches.filter(({ balance }) => balance > 0).map(({ title, through }) => ({
    amount: through, text: title.split(' ')[0], label: `${title}까지 추가 상환`,
  }));
  const orderedPayments = [...plan.prepayments].sort((a, b) => a.date.localeCompare(b.date));

  function setSlider(amount) {
    if (amount !== slider.amount) commit((current) => ({ ...current, prepaymentSlider: amount }));
  }

  function changeSlider(event) {
    const input = event.currentTarget;
    const amount = Number(input.value);
    if (!pointerAdjustment.current) {
      setSlider(amount);
      return;
    }
    const nearest = stops.reduce((closest, stop) =>
      Math.abs(stop.amount - amount) < Math.abs(closest - amount) ? stop.amount : closest, 0);
    const distance = Math.abs(nearest - amount) / slider.limit * input.getBoundingClientRect().width;
    setSlider(distance <= PREPAYMENT_SNAP_PIXELS ? nearest : amount);
  }

  return <section className="plan-pane prepayments-pane" aria-labelledby="prepayments-title">
    <div className="pane-heading plan-control-heading"><h2 id="prepayments-title"><Landmark size={17} aria-hidden="true" />중도금 조기상환</h2>
      {orderedPayments.length > 0 && <p>상환 계획 합계 <Money value={prepaymentTotal} /></p>}
    </div>
    {slider.limit > 0 && <AmountSlider id="prepayment-slider" caption="1차부터 순서대로 추가 상환" label="1차부터 순서대로 추가 상환"
      max={slider.limit} value={slider.amount} stops={stops} onSelect={setSlider}
      onPointerDown={() => { pointerAdjustment.current = true; }}
      onKeyDown={() => { pointerAdjustment.current = false; }}
      onBlur={() => { pointerAdjustment.current = false; }} onChange={changeSlider} />}
    {orderedPayments.length > 0 && <details className="reference-details prepayment-history">
      <summary>직접 입력한 상환 내역 ({orderedPayments.length}건)</summary>
      <ul className="item-list">
        {orderedPayments.map((payment) => {
          const tranches = summary.allocations[payment.id].map(({ title }) => title).join(' · ');
          return <li key={payment.id}>
            <span className="item-name">{dateLabel(payment.date)}<small>{tranches}</small></span>
            <Money value={payment.amount} />
            <RowActions label={`${dateLabel(payment.date)} ${tranches} 조기상환`} onEdit={() => editPrepayment(payment)} onRemove={() => removePrepayment(payment)} />
          </li>;
        })}
      </ul>
    </details>}
  </section>;
}

export function Overview({ model, commit, editAsset, removeAsset, editPrepayment, removePrepayment }) {
  const { plan, summary } = model;
  return <>
    <div className="page-heading overview-heading">
      <div><h1>입주 자금 개요</h1><p>운정 아이파크 포레스트 · 84B</p></div>
      <span className="overview-date"><CalendarDays size={14} aria-hidden="true" />
        <time dateTime={plan.asOf}>{dateLabel(plan.asOf)}</time> 기준</span>
    </div>
    <FundingGauge summary={summary} />
    <section className="plan-controls overview-controls" aria-label="자금 계획 조정">
      <SavingsPane {...{ plan, summary, commit }} />
      <PrepaymentsPane {...{ plan, summary, commit, editPrepayment, removePrepayment }} />
      <AssetsPane {...{ plan, summary, editAsset, removeAsset }} />
    </section>
  </>;
}
