import { useState } from 'react';
import { Plus } from 'lucide-react';
import { HOME_ITEM_CATEGORIES } from '../shared/project.js';
import { Money, RowActions, dateLabel } from './ui.jsx';

const filters = { all: '전체', ...HOME_ITEM_CATEGORIES };

export function HomeItems({ items, editHomeItem, removeHomeItem, toggleHomeItem }) {
  const [filter, setFilter] = useState('all');
  const visibleItems = items.filter(({ category }) => filter === 'all' || category === filter);
  const total = visibleItems.reduce((sum, { amountWon }) => sum + (amountWon ?? 0), 0) / 10_000;

  return <>
    <div className="page-heading">
      <h1>가구·가전</h1>
      <button className="button primary" type="button" onClick={() => editHomeItem(undefined, filter === 'all' ? undefined : filter)}>
        <Plus size={18} aria-hidden="true" /> 품목 추가
      </button>
    </div>
    <section className="ledger" aria-label="가구·가전 구매 목록">
      <div className="schedule-toolbar">
        <div className="filters" aria-label="품목 구분 필터">
          {Object.entries(filters).map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key}
            onClick={() => setFilter(key)}>{label}</button>)}
        </div>
      </div>
      <div className="table-scroll" tabIndex={0} aria-label="가구·가전 표">
        <table className="data-table home-items-table">
          <thead><tr><th scope="col">품목</th><th scope="col" className="align-right">금액</th>
            <th scope="col" className="align-right">구매 상태</th><th scope="col" className="align-right">편집</th></tr></thead>
          <tbody>
            {visibleItems.map((item) => <tr key={item.id}>
              <th scope="row" className="item-name">{item.name}<small>{HOME_ITEM_CATEGORIES[item.category]} · <time dateTime={item.date}>{dateLabel(item.date)}</time></small></th>
              <td className="align-right">{item.amount === null ? '미정' : <Money value={item.amount} exact />}</td>
              <td className="align-right">{item.amount === null ? <span className="status pending">예정</span>
                : <button type="button" className={`status status-button ${item.paid ? 'paid' : 'pending'}`} aria-pressed={item.paid}
                  aria-label={`${item.name} 구매 완료`} onClick={() => toggleHomeItem(item)}>{item.paid ? '구매 완료' : '미구매'}</button>}</td>
              <td className="home-item-actions"><RowActions label={item.name} onEdit={() => editHomeItem(item)} onRemove={() => removeHomeItem(item)} /></td>
            </tr>)}
            {visibleItems.length === 0 && <tr><td colSpan={4}>등록된 품목이 없습니다.</td></tr>}
          </tbody>
          <tfoot><tr><th scope="row">총액</th><td className="align-right"><Money value={total} exact /></td><td /><td /></tr></tfoot>
        </table>
      </div>
    </section>
  </>;
}
