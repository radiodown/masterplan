import { useCallback, useEffect, useRef } from 'react';
import {
  Armchair, ArrowUpRight, Box, Building2, CalendarDays, ChartNoAxesCombined, ChevronRight, CircleCheck,
  Cloud, CloudOff, FolderClosed, House, Landmark, LayoutDashboard, Menu, Newspaper, PanelsTopLeft, X,
} from 'lucide-react';
import ThemeToggle from './ThemeToggle.jsx';

const groups = [
  { label: '자금 계획', pages: [
    { key: 'overview', label: '개요', icon: LayoutDashboard },
    { key: 'schedule', label: '납부 일정', icon: CalendarDays },
    { key: 'interest', label: '중도금 이자', icon: ChartNoAxesCombined },
    { key: 'repayment', label: '대출 상환', icon: Landmark },
  ] },
  { label: '공간 계획', pages: [
    { key: 'furnishings', label: '가구·가전', icon: Armchair },
    { key: 'floorPlan', label: '3D 평면', icon: Box },
  ] },
  { label: '시장 분석', pages: [
    { key: 'market', label: '집값 분석기', icon: House },
    { key: 'developments', label: '호재 분석기', icon: Newspaper },
  ] },
];
const pages = new Map(groups.flatMap(group => group.pages.map(page => [page.key, { ...page, group: group.label }])));

export function getPage() {
  const key = location.hash.slice(1);
  return pages.has(key) ? key : 'overview';
}

function Navigation({ page, close }) {
  const studioHref = new URLSearchParams(location.search).get('finish') === 'basic' ? '/studio/?finish=basic' : '/studio/';
  return <>
    <div className="sidebar-brand">
      <a className="brand" href="#overview" onClick={close} aria-label="포레스트 플랜 개요">
        <span className="brand-icon"><Building2 size={20} aria-hidden="true" /></span>포레스트 플랜
      </a>
      {close && <button className="icon-button" type="button" aria-label="메뉴 닫기" onClick={close}><X size={18} /></button>}
    </div>
    <nav className="project-nav" aria-label="프로젝트 메뉴">
      {groups.map(group => <div className="nav-group" key={group.label}>
        <h2>{group.label}</h2>
        {group.pages.map(({ key, label, icon: Icon }) =>
          <a href={`#${key}`} key={key} onClick={close} aria-current={page === key ? 'page' : undefined}>
            <Icon size={17} strokeWidth={1.65} aria-hidden="true" />{label}
          </a>)}
      </div>)}
    </nav>
    <div className="sidebar-footer"><a href={studioHref} target="_blank" rel="noopener" aria-label="내 집 편집기 (새 탭)" onClick={close}><PanelsTopLeft size={16} aria-hidden="true" />
      내 집 편집기<ArrowUpRight size={14} aria-hidden="true" /></a></div>
  </>;
}

const saveStates = {
  initial: { label: '로컬 저장', icon: Cloud }, saving: { label: '저장 중', icon: Cloud },
  saved: { label: '저장 완료', icon: CircleCheck }, error: { label: '저장 재시도', icon: CloudOff },
};

export function WorkspaceHeader({ page, saveState, retrySave }) {
  const drawer = useRef(null);
  const close = useCallback(() => drawer.current?.close(), []);
  const { group, label } = pages.get(page);
  const { label: saveLabel, icon: SaveIcon } = saveStates[saveState];

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 901px)');
    function onResize() { if (desktop.matches) close(); }
    desktop.addEventListener('change', onResize);
    window.addEventListener('hashchange', close);
    return () => {
      desktop.removeEventListener('change', onResize);
      window.removeEventListener('hashchange', close);
    };
  }, [close]);

  return <>
    <aside className="sidebar"><Navigation page={page} /></aside>
    <dialog className="nav-drawer" ref={drawer} aria-label="프로젝트 탐색"
      onClick={event => { if (event.target === drawer.current) close(); }}>
      <div className="drawer-content"><Navigation page={page} close={close} /></div>
    </dialog>
    <header className="topbar">
      <button className="menu-button icon-button" type="button" aria-label="프로젝트 메뉴 열기" aria-haspopup="dialog"
        onClick={() => drawer.current.showModal()}><Menu size={20} /></button>
      <div className="workspace-path"><FolderClosed size={15} aria-hidden="true" />
        <span>포레스트 플랜</span><ChevronRight size={12} aria-hidden="true" />
        <span className="path-group">{group}</span><ChevronRight className="path-group" size={12} aria-hidden="true" />
        <strong>{label}</strong>
      </div>
      <div className="topbar-actions"><div role="status">
        {saveState === 'error' ? <button className="save-pill save-error" type="button" onClick={retrySave}><SaveIcon size={14} />{saveLabel}</button>
          : <span className={`save-pill ${saveState}`}><SaveIcon size={14} aria-hidden="true" />{saveLabel}</span>}
      </div><ThemeToggle /></div>
    </header>
  </>;
}
