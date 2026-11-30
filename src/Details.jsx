import { useState } from 'react';
import { ChevronDown, ChevronRight, ChevronUp, GripVertical, Plus, Settings2 } from 'lucide-react';
import { estimateAcquisitionTax, estimateHousingBond } from '../shared/calculate.js';
import {
  BOND_RATE_DATE, DEFAULT_BOND_SETTINGS, DEFAULT_EXPENSES, DEFAULT_TAX_SETTINGS, DIRECT_PAYMENTS, HOUSING_BOND_EXPENSE_ID, MOVE_IN,
  OPTION_DEPOSIT_CREDIT, OPTION_PAYMENTS, ORIGINAL_CLOSING, ORIGINAL_TOTAL, PURCHASE_PRICE, REFERENCE_CLOSING, REFERENCE_TOTAL, TRANCHES,
} from '../shared/project.js';
import { Dialog, Money, RowActions, SelectField, UnitField, dateLabel, decimal, number, percent } from './ui.jsx';

const filters = { all: '전체', purchase: '분양대금', option: '옵션·확장', other: '이자·취득세', expense: '부대비용' };
const feeGroupKey = 'stamp-and-guarantee';
const groupedFeeIds = new Set(['extension-stamp-tax', 'purchase-stamp-tax', 'interim-guarantee-fee', 'interim-stamp-tax']);
const optionPaymentIds = new Set(OPTION_PAYMENTS.map(({ id }) => id));
const taxAmountFormat = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function TaxAmount({ value }) {
  return <span className="money">{taxAmountFormat.format(value)}<small>만원</small></span>;
}

function TaxDialog({ plan, summary, commit, onClose }) {
  const [settings, setSettings] = useState({ ...DEFAULT_TAX_SETTINGS, ...plan.taxSettings });
  const estimate = estimateAcquisitionTax(summary.options, settings);
  const paid = plan.paidIds.includes('tax');

  function update(key, value) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  return <Dialog title="예상 취득세 산출 내역" description="84B 일반세율 기준" submitLabel="적용" onClose={onClose}
    onSubmit={() => commit((current) => ({ ...current, taxSettings: settings }))}>
    <div className="tax-controls">
      <label><input type="checkbox" checked={settings.vatIncluded} onChange={(event) => update('vatIncluded', event.target.checked)} />
        확장비·유상옵션에 포함된 10% 부가세 차감</label>
      <label><input type="checkbox" checked={settings.firstHome} onChange={(event) => update('firstHome', event.target.checked)} />
        생애최초 취득세 감면 적용</label>
    </div>
    <dl className="cost-breakdown">
      <div><dt>분양가</dt><dd><Money value={PURCHASE_PRICE} /></dd></div>
      <div><dt>발코니 확장비</dt><dd><Money value={summary.extension} /></dd></div>
      <div><dt>유상옵션</dt><dd><Money value={summary.options - summary.extension} /></dd></div>
      {estimate.vat > 0 && <div><dt>부가세 차감<small>(확장비 + 유상옵션) ÷ 11</small></dt><dd>−<TaxAmount value={estimate.vat} /></dd></div>}
      <div><dt>과세표준<small>분양가 + 확장비 + 유상옵션{settings.vatIncluded && ' − 부가세'}</small></dt>
        <dd>{settings.vatIncluded ? <TaxAmount value={estimate.taxableAmount} /> : <Money value={estimate.taxableAmount} />}</dd></div>
      <div><dt>취득세율<small>(과세표준의 억원 단위 금액 × ⅔ − 3)%</small></dt><dd>{estimate.rate.toFixed(4)}%</dd></div>
      <div><dt>취득세 본세<small>과세표준 × 취득세율</small></dt><dd><TaxAmount value={estimate.acquisition} /></dd></div>
      <div><dt>지방교육세<small>공제 전 취득세 본세 × 10%</small></dt><dd><TaxAmount value={estimate.education} /></dd></div>
      {estimate.relief > 0 && <div><dt>생애최초 공제</dt><dd>−<Money value={estimate.relief} /></dd></div>}
      <div className="cost-total"><dt>예상 납부액<small>취득세 본세 + 지방교육세{settings.firstHome && ' − 생애최초 공제'}</small></dt>
        <dd><TaxAmount value={estimate.total} /></dd></div>
      {paid && <div><dt>납부 기록 금액</dt><dd><TaxAmount value={summary.tax} /></dd></div>}
    </dl>
    <p className="card-note">생애최초 감면은 본인·배우자의 주택 소유 이력 요건을 충족하고, 실거주 목적으로 2028.12.31까지 취득하는 경우에 적용됩니다.{' '}
      <a href="https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1025285313" target="_blank" rel="noreferrer">감면 요건</a></p>
  </Dialog>;
}

function BondDialog({ plan, summary, commit, onClose }) {
  const settings = { ...DEFAULT_BOND_SETTINGS, ...plan.bondSettings };
  const [joint, setJoint] = useState(settings.joint);
  const [rate, setRate] = useState(String(settings.customerRate));
  const { taxableAmount } = summary.taxEstimate;
  const estimate = estimateHousingBond(taxableAmount, { joint, customerRate: Number(rate) });
  const expense = summary.expenses.find(({ id }) => id === HOUSING_BOND_EXPENSE_ID);

  function apply() {
    commit((current) => ({
      ...current,
      bondSettings: { joint, customerRate: Number(rate) },
      expenses: (current.expenses ?? DEFAULT_EXPENSES).map((item) =>
        item.id === HOUSING_BOND_EXPENSE_ID && !item.paid ? { ...item, amountWon: null } : item),
    }));
  }

  return <Dialog title="국민주택채권 산출 내역" description="84B 소유권이전등기 · 파주시" submitLabel={expense.paid ? '설정 저장' : '계산액 적용'}
    onClose={onClose} onSubmit={apply}>
    <div className="bond-settings">
      <SelectField label="명의 방식" value={joint ? 'joint' : 'single'} onChange={(event) => setJoint(event.target.value === 'joint')}>
        <option value="single">단독명의</option>
        <option value="joint">공동명의 (50:50)</option>
      </SelectField>
      <UnitField label="고객부담률" unit="%" min="0" max="100" step=".0001" inputMode="decimal" value={rate}
        onChange={(event) => setRate(event.target.value)} required />
    </div>
    <dl className="cost-breakdown">
      <div><dt>채권 산정 기준가<small>공시가격이 없는 신축의 취득세 과세표준</small></dt><dd><Money value={taxableAmount} exact /></dd></div>
      {joint && <div><dt>1인 기준가<small>채권 산정 기준가 × 50%</small></dt><dd><Money value={estimate.ownerBasis} exact /></dd></div>}
      <div><dt>매입률<small>파주시 · {joint ? '1인 기준가 2.6억 이상 6억 미만' : '기준가 6억 이상'}</small></dt><dd>{estimate.purchaseRate}%</dd></div>
      {joint && <div><dt>1인 채권 매입액<small>1인 기준가 × 매입률 · 만원 단위 반올림</small></dt><dd><Money value={estimate.ownerBond} /></dd></div>}
      <div><dt>채권 매입액<small>{joint ? '1인 채권 매입액 × 2' : '기준가 × 매입률 · 만원 단위 반올림'}</small></dt>
        <dd><Money value={estimate.faceAmount} /></dd></div>
      <div className="cost-total"><dt>즉시매도 예상 부담금<small>채권 매입액 × 고객부담률</small></dt><dd><Money value={estimate.customerCostWon / 10_000} exact /></dd></div>
      {expense.paid && <div><dt>납부 기록 금액</dt><dd><Money value={expense.amount} exact /></dd></div>}
      {!expense.paid && expense.amountWon !== null && <div><dt>직접 입력한 금액</dt><dd><Money value={expense.amount} exact /></dd></div>}
    </dl>
    <p className="card-note">기본 고객부담률 {DEFAULT_BOND_SETTINGS.customerRate}%는 {dateLabel(BOND_RATE_DATE)} 기준입니다.{' '}
      <a href="https://wooribond.com/sub/1_2.htm?code=today&ptype=list" target="_blank" rel="noreferrer">고객부담률 조회</a></p>
  </Dialog>;
}

function paymentGroup(orderKey, title, items) {
  const amount = items.some((item) => item.amount !== null)
    ? items.reduce((sum, item) => sum + Math.round((item.amount ?? 0) * 10_000), 0) / 10_000 : null;
  return {
    id: orderKey, orderKey, title, items, category: items[0].category,
    date: items[0].date, lastDate: items.at(-1).date, amount,
    paid: items.every((item) => item.isCredit || item.paid),
  };
}

export function Schedule({ plan, summary, commit, editExpense, removeExpense, toggleHomeItem }) {
  const [filter, setFilter] = useState('all');
  const [openCalculation, setOpenCalculation] = useState(null);
  const [editingOrder, setEditingOrder] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [dragging, setDragging] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const savedOrder = new Map((plan.scheduleOrder ?? []).map((key, index) => [key, index]));
  const expenseRows = summary.expenses.map((expense) => ({
    ...expense, title: expense.name, isExpense: true, orderKey: `expense:${expense.id}`,
    category: expense.id === HOUSING_BOND_EXPENSE_ID || groupedFeeIds.has(expense.id) ? 'other' : 'expense',
  }));
  const groupedFees = expenseRows.filter(({ id }) => groupedFeeIds.has(id)).sort((a, b) => a.date.localeCompare(b.date));
  const optionItems = OPTION_PAYMENTS.map((item) => ({ ...item, orderKey: item.id, paid: plan.paidIds.includes(item.id) }));
  optionItems.push({ ...OPTION_DEPOSIT_CREDIT, orderKey: OPTION_DEPOSIT_CREDIT.id, isCredit: true });
  const optionGroup = paymentGroup('option-balance', '유상옵션 잔금', optionItems);
  const remainingOptionBalance = summary.optionBalance < optionGroup.amount && summary.optionBalance > 0 ? summary.optionBalance : null;
  const rows = [
    ...DIRECT_PAYMENTS.filter(({ id }) => !optionPaymentIds.has(id))
      .map((payment) => payment.id === 'tax' ? { ...payment, amount: summary.tax } : payment),
    { ...optionGroup, remainingBalance: remainingOptionBalance },
    ...TRANCHES.map((loan) => ({ ...loan, category: 'purchase', financed: true })),
    { id: 'interest', title: '예상 중도금 이자', category: 'other', date: MOVE_IN, amount: summary.interestPayment,
      paid: plan.paidInterimInterestWon != null },
    ...expenseRows.filter(({ id }) => !groupedFeeIds.has(id)),
    ...summary.homeItems.filter(({ amount }) => amount !== null).map((item) => ({
      ...item, title: item.name, category: 'expense', isExpense: true, homeItem: item, orderKey: `home:${item.id}`,
    })),
  ].map((row) => ({ ...row, orderKey: row.orderKey ?? row.id }));
  if (groupedFees.length > 0) {
    rows.push(paymentGroup(feeGroupKey, '인지세·보증료', groupedFees));
  }
  const position = (row) => savedOrder.get(row.orderKey) ?? (row.items
    ? Math.min(...row.items.map(({ orderKey }) => savedOrder.get(orderKey) ?? savedOrder.size)) : savedOrder.size);
  rows.sort((a, b) => position(a) - position(b) || a.date.localeCompare(b.date));
  const visibleRows = rows.filter((row) => filter === 'all' || row.category === filter);
  const visibleTotal = visibleRows.reduce((total, row) => total + (row.amount ?? 0), 0);
  const displayedRows = visibleRows.flatMap((row, index) => {
    const entry = { row, index };
    return row.items && expandedGroups[row.orderKey]
      ? [entry, ...row.items.map((item) => ({ row: item, index: null, groupKey: row.orderKey }))] : [entry];
  });

  function moveRow(source, target) {
    const keys = visibleRows.map(({ orderKey }) => orderKey);
    const from = keys.indexOf(source);
    const to = keys.indexOf(target);
    if (from < 0 || to < 0 || from === to) return;
    keys.splice(from, 1);
    keys.splice(to, 0, source);
    let nextVisible = 0;
    const scheduleOrder = rows.map(({ orderKey, category }) => filter === 'all' || category === filter ? keys[nextVisible++] : orderKey);
    commit((current) => ({ ...current, scheduleOrder }));
  }

  function clearDrag() {
    setDragging(null);
    setDropTarget(null);
  }

  function togglePaid(row, paid) {
    const { id } = row;
    if (row.homeItem) {
      toggleHomeItem(row.homeItem);
      return;
    }
    if (row.isExpense) {
      const paidAmountWon = id === HOUSING_BOND_EXPENSE_ID && row.amountWon === null
        ? { paidAmountWon: paid ? null : summary.bondEstimate.customerCostWon }
        : {};
      commit((current) => ({ ...current, expenses: (current.expenses ?? DEFAULT_EXPENSES).map((expense) =>
        expense.id === id ? { ...expense, paid: !paid, ...paidAmountWon } : expense) }));
      return;
    }
    if (id === 'interest') {
      commit((current) => ({ ...current, paidInterimInterestWon: paid ? null : Math.round(row.amount * 10_000) }));
      return;
    }
    commit((current) => ({
      ...current,
      paidIds: paid ? current.paidIds.filter((item) => item !== id) : [...current.paidIds, id],
      ...(id === 'tax' && { taxSettings: { ...current.taxSettings, paidAmountWon: paid ? null : Math.round(summary.tax * 10_000) } }),
    }));
  }

  return <>
    <div className="page-heading"><div><h1>납부 일정</h1>
      <p>{editingOrder ? '항목을 끌거나 화살표를 눌러 순서를 바꿀 수 있습니다.' : '납부 상태를 누르면 완료 여부를 바꿀 수 있습니다.'}</p></div>
      <button className="button primary" type="button" onClick={() => { setFilter('expense'); editExpense(); }}><Plus size={18} aria-hidden="true" /> 부대비용 추가</button>
    </div>
    <section className="ledger" aria-label="전체 납부 내역">
      <p className="ledger-summary">
        <span>분양가 <Money value={PURCHASE_PRICE} /></span>
        <span>추가 비용 <Money value={summary.extraExpense} /></span>
        <span>납부 완료 <Money value={summary.paidAmount} /></span>
      </p>
      <div className="schedule-toolbar">
        <div className="filters" aria-label="납부 항목 필터">
          {Object.entries(filters).map(([key, title]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{title}</button>)}
        </div>
        <div className="schedule-order-actions">
          {editingOrder && <button className="button subtle" type="button" disabled={savedOrder.size === 0}
            onClick={() => commit((current) => ({ ...current, scheduleOrder: [] }))}>날짜순 복원</button>}
          <button className="button subtle" type="button" onClick={() => setEditingOrder(!editingOrder)}>
            {editingOrder ? '순서 편집 완료' : '순서 편집'}
          </button>
        </div>
      </div>
      <div className="table-scroll" tabIndex={0} aria-label="납부 내역 표">
        <table className="data-table schedule-table" data-editing-order={editingOrder ? '' : undefined}>
          <thead><tr>{editingOrder && <th scope="col">순서</th>}<th scope="col">납부일</th><th scope="col">항목</th><th scope="col">구분</th><th scope="col" className="align-right">금액</th><th scope="col" className="align-right">납부 상태</th></tr></thead>
          <tbody>{displayedRows.map(({ row, index, groupKey }) => {
            const { isExpense } = row;
            const paid = row.paid ?? plan.paidIds.includes(row.id);
            const isTax = !isExpense && row.id === 'tax';
            const isBond = isExpense && row.id === HOUSING_BOND_EXPENSE_ID;
            const { orderKey } = row;
            const nested = groupKey !== undefined;
            const dropKey = groupKey ?? orderKey;
            return <tr key={orderKey} className={nested ? 'schedule-group-item' : undefined}
              data-dragging={dragging === orderKey ? '' : undefined} data-drop-target={dropTarget === orderKey ? '' : undefined}
              onDragOver={(event) => {
                if (!editingOrder || !dragging || dragging === dropKey) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
                setDropTarget(dropKey);
              }} onDrop={(event) => {
                if (!editingOrder || !dragging) return;
                event.preventDefault();
                moveRow(dragging, dropKey);
                clearDrag();
              }}>
              {editingOrder && <td className="schedule-order-cell">{!nested && <div className="schedule-order-controls">
                <span className="schedule-drag-handle" draggable aria-hidden="true" onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('text/plain', orderKey);
                  setDragging(orderKey);
                }} onDragEnd={clearDrag}><GripVertical size={16} /></span>
                <button className="icon-button" type="button" aria-label={`${row.title} 위로 이동`} disabled={index === 0}
                  onClick={() => moveRow(orderKey, visibleRows[index - 1]?.orderKey)}><ChevronUp size={16} aria-hidden="true" /></button>
                <button className="icon-button" type="button" aria-label={`${row.title} 아래로 이동`} disabled={index === visibleRows.length - 1}
                  onClick={() => moveRow(orderKey, visibleRows[index + 1]?.orderKey)}><ChevronDown size={16} aria-hidden="true" /></button>
              </div>}</td>}
              <td><time dateTime={row.date}>{dateLabel(row.date)}</time>
                {row.lastDate && row.lastDate !== row.date && <small className="schedule-date-range">~ <time dateTime={row.lastDate}>{dateLabel(row.lastDate)}</time></small>}</td>
              <th scope="row">{isExpense ? <div className="schedule-expense"><span>{row.title}</span>
                {!isBond && <RowActions label={row.title} onEdit={() => editExpense(row)} onRemove={() => removeExpense(row)} />}
              </div> : row.items ? <button className="schedule-group-toggle" type="button" aria-expanded={Boolean(expandedGroups[orderKey])}
                onClick={() => setExpandedGroups((current) => ({ ...current, [orderKey]: !current[orderKey] }))}>
                <ChevronRight size={15} aria-hidden="true" />{row.title}</button> : row.title}
                {row.financed && <span className="table-subtitle"> {row.share}%</span>}
                {row.remainingBalance != null && <span className="table-subtitle option-balance">남은 옵션 잔금 <Money value={row.remainingBalance} /></span>}
                {(isTax || isBond) && <button type="button" className="calculation-details-button"
                  aria-label={isBond ? '국민주택채권 산출 내역' : undefined} onClick={() => setOpenCalculation(isBond ? 'bond' : 'tax')}>산출 내역</button>}</th>
              <td><span className={`category ${row.category}`}>{filters[row.category]}</span></td>
              <td className="align-right">{row.amount === null ? '미정'
                : <Money value={row.amount} exact={row.isCredit || (isExpense && (nested || row.category !== 'other'))} />}</td>
              <td className="align-right">{row.financed ? <span className="status financed">중도금 대출</span>
                : row.amount === null ? <span className="status pending">예정</span>
                  : row.isCredit ? <span className="status pending">계약금 공제</span>
                    : row.items ? <span className={`status ${paid ? 'paid' : 'pending'}`}>
                      {paid ? '납부 완료' : row.items.some((item) => item.paid) ? '일부 납부' : '미납'}</span>
                      : <button type="button" className={`status status-button ${paid ? 'paid' : 'pending'}`} aria-pressed={paid}
                        aria-label={`${row.title} 납부 완료`} onClick={() => togglePaid(row, paid)}>{paid ? '납부 완료' : '미납'}</button>}</td>
            </tr>;
          })}{visibleRows.length === 0 && <tr><td colSpan={editingOrder ? 6 : 5}>등록된 부대비용이 없습니다.</td></tr>}</tbody>
          <tfoot><tr>
            <th scope="row" colSpan={editingOrder ? 4 : 3}>총액</th>
            <td className="align-right"><Money value={visibleTotal} exact={filter !== 'other'} /></td><td />
          </tr></tfoot>
        </table>
      </div>
    </section>
    <details className="reference-details"><summary>분양가와 납부액 기준</summary>
      <p>분양 잔금은 분양가에서 계약금 3,147만원과 중도금 3억 7,770만원을 차감한 2억 2,033만원으로 반영했습니다. 원본 잔금과 1만원 차이입니다.</p>
      <p>원본 개별 항목 합계는 <Money value={ORIGINAL_TOTAL} />, 입주일 항목 합계는 <Money value={ORIGINAL_CLOSING} />입니다. 원본 표 하단에는 각각 <Money value={REFERENCE_TOTAL} />, <Money value={REFERENCE_CLOSING} />으로 적혀 있습니다.</p>
    </details>
    {openCalculation === 'tax' && <TaxDialog {...{ plan, summary, commit }} onClose={() => setOpenCalculation(null)} />}
    {openCalculation === 'bond' && <BondDialog {...{ plan, summary, commit }} onClose={() => setOpenCalculation(null)} />}
  </>;
}

function InterestRow({ point, total = false }) {
  const date = <time dateTime={point.date}>{dateLabel(point.date)}</time>;
  return <tr>
    <th scope="row">{total ? <>총액<small>{date}</small></> : date}</th>
    {point.loans.map(({ rate, interest }, index) => <td key={TRANCHES[index].id} className="align-right">
      {interest === null ? '—' : decimal(interest)}{rate !== null && <small className="rate-tag">{percent(rate)}</small>}
    </td>)}
    <td className="align-right">{number(point.principal)}</td><td className="align-right interest-overall">{decimal(point.interest)}</td>
  </tr>;
}

export function Interest({ model, editRates }) {
  const { plan, summary } = model;
  const { rates } = plan;
  const closingSnapshot = summary.snapshots.at(-1);
  return <>
    <div className="page-heading"><div><h1>중도금 이자</h1><p>건설사 선납 · 입주일 일괄 정산</p></div>
      <button className="button primary" type="button" onClick={editRates}><Settings2 size={18} /> 금리 수정</button>
    </div>
    <section className="ledger" aria-label="회차별 이자 산정 내역">
      <p className="ledger-summary">
        <span>예상 이자 <Money value={summary.interest} detailed /></span>
        {summary.savedInterest > 0 && <>
          <span>조기상환 전 <Money value={summary.baselineInterest} detailed /></span>
          <span>절감액 <Money value={summary.savedInterest} detailed /></span>
        </>}
      </p>
      <p className="ledger-note">COFIX 첫 실행 {percent(rates.initialCofix)} · 이후 {percent(rates.renewalCofix)} · 가산 {percent(rates.spread)}</p>
      <div className="table-scroll" tabIndex={0} aria-label="회차별 이자 표">
        <table className="data-table interest-table">
          <thead><tr><th scope="col">기준일</th>{summary.loans.map((loan) => <th scope="col" className="align-right" key={loan.id}>{loan.title}<small>{number(loan.amount)}</small></th>)}<th scope="col" className="align-right">대출 잔액</th><th scope="col" className="align-right">누적 이자</th></tr></thead>
          <tbody>{summary.snapshots.slice(0, -1).map((point) => <InterestRow key={point.date} point={point} />)}</tbody>
          <tfoot><InterestRow point={closingSnapshot} total /></tfoot>
        </table>
      </div>
      <p className="ledger-note after-table">금액 단위 만원 · 회차별 6개월 갱신 · 실제 경과 일수 ÷ 365</p>
    </section>
  </>;
}
