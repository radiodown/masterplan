import { useState } from 'react';
import { ExternalLink, Plus } from 'lucide-react';
import { HOME_ITEM_CATEGORIES } from '../shared/project.js';
import { Money, RowActions, dateLabel } from './ui.jsx';

const filters = { all: '전체', ...HOME_ITEM_CATEGORIES };

export function HomeItems({ items, editHomeItem, removeHomeItem, toggleHomeItem }) {
  const [filter, setFilter] = useState('all');
  const visibleItems = items.filter(({ category }) => filter === 'all' || category === filter);
  const total = visibleItems.reduce((sum, { amountWon }) => sum + (amountWon ?? 0), 0) / 10_000;

  return <>
    <div className="page-heading">
      <div><h1>가구·가전</h1><p>입주 자금과 별도로 관리하는 구매 예산입니다.</p></div>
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
        <table className="data-table home-items-table" role="table">
          <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">품목</th><th scope="col" role="columnheader" className="align-right">금액</th>
            <th scope="col" role="columnheader" className="align-right">구매 상태</th><th scope="col" role="columnheader" className="align-right">편집</th></tr></thead>
          <tbody role="rowgroup">
            {visibleItems.map((item) => <tr key={item.id} role="row">
              <th scope="row" role="rowheader" className="item-name">{item.name}
                {item.model && <small className="home-item-model">{item.model}</small>}
                <small>{HOME_ITEM_CATEGORIES[item.category]}{item.quantity > 1 && ` · ${item.quantity}개`} · <time dateTime={item.date}>{dateLabel(item.date)}</time></small>
              </th>
              <td role="cell" className="align-right home-item-price">{item.amount === null ? '미정' : <Money value={item.amount} exact />}
                {item.priceSource && <small className="home-item-price-source">
                  <a href={item.priceSource.url} target="_blank" rel="noreferrer" title={`${dateLabel(item.priceSource.date)} 확인`}
                    aria-label={`${item.name} 참고 가격 · ${item.priceSource.name}`}>{item.priceSource.name}<ExternalLink size={11} aria-hidden="true" /></a>
                </small>}
              </td>
              <td role="cell" className="align-right">{item.amount === null ? <span className="status pending">예정</span>
                : <button type="button" className={`status status-button ${item.paid ? 'paid' : 'pending'}`} aria-pressed={item.paid}
                  aria-label={`${item.name} 구매 완료`} onClick={() => toggleHomeItem(item)}>{item.paid ? '구매 완료' : '미구매'}</button>}</td>
              <td role="cell" className="home-item-actions"><RowActions label={item.name} onEdit={() => editHomeItem(item)} onRemove={() => removeHomeItem(item)} /></td>
            </tr>)}
            {visibleItems.length === 0 && <tr role="row"><td role="cell" colSpan={4}>등록된 품목이 없습니다.</td></tr>}
          </tbody>
          <tfoot role="rowgroup"><tr role="row"><th scope="row" role="rowheader">총액</th><td role="cell" className="align-right"><Money value={total} exact /></td><td role="cell" /><td role="cell" /></tr></tfoot>
        </table>
      </div>
    </section>
  </>;
}
