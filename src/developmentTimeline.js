export const REVIEWED_DATE = '2026-12-10';

export const DEVELOPMENT_STATUS = {
  rail: {
    stage: '공청회 계획안 반영',
    detail: '일산선 연장이 제5차 국가철도망 공청회 계획안의 본사업에 포함됐습니다.',
    next: '제5차 계획 최종 고시와 후속 타당성 절차',
  },
  hospital: {
    stage: '우선협상대상자 선정',
    detail: '서패동 종합병원 공모에서 조선대가 선정됐으며, 500병상은 조선대의 제안 규모입니다.',
    next: '사업협약 체결과 신규 병상 확보',
  },
  samsung: {
    stage: '무정차 통과 지연',
    detail: '보강 시 2027년 상반기 무정차 통과 전망. 삼성역 승하차를 포함한 완전 개통은 기존 2028년 목표입니다.',
    next: '최종 공법 선정과 삼성역 정차 일정 발표',
  },
};

export const DEVELOPMENT_TIMELINE = [
  {
    id: 'rail-plan-draft', date: '2026-12-04', topic: 'rail', impact: 'positive', stage: '계획안 반영',
    title: '3호선 파주 연장, 제5차 국가철도망 계획안에 포함',
    summary: '파주시는 국토교통부 공청회에서 공개한 계획안에 일산선 연장이 본사업으로 포함됐다고 발표했습니다. 최종 계획 고시와 후속 사업 절차가 남아 있어 세부 역 위치와 개통 시점은 미정입니다.',
    sources: [
      { name: '파주시 보도자료', url: 'https://www.paju.go.kr/news/user/board/BD_board.view.do?bbsCd=1023&q_ctgCds=5226%2C5227%2C5229&seq=20261204165626533' },
      { name: '연합뉴스', url: 'https://www.yna.co.kr/view/AKR20261204106800060?section=local%2Fall' },
      { name: '대한민국 정책브리핑', url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148977224&pWise=main&pWiseMain=L4' },
    ],
  },
  {
    id: 'hospital-national-university-transition', date: '2026-12-02', topic: 'hospital', impact: 'negative', stage: '국립대 전환 추진위 출범',
    title: '조선대 국립화 논의, 파주병원 신규 투자와 차입에 변수',
    summary: '조선대 국립대학법인 전환 추진위가 출범했습니다. 8월 조선대 이사회에서 정채웅 이사(현 전환 추진위원장)는 파주병원의 재정 부담을 우려했고, 이사장은 광주 새병원과 파주병원을 동시에 감당하는 데 부담이 크다고 지적했습니다. 조선대 측 조달액으로 거론된 약 4,000억 원을 국비·자체 자금·차입 등 어떤 재원으로 마련할지, 차입한다면 누가 무엇으로 상환할지가 국립화 재정계획에서 쟁점이 될 수 있습니다. 재원과 상환계획이 불명확하면 전환 결정 전부터 파주 투자가 광주 본원 투자에 밀릴 수 있어 약한 악재로 봅니다. 2027년 3월 병원 타당성 용역과 5월 전환 재정운영계획, 6~7월 병원 사업협약 목표가 주요 확인 일정입니다.',
    sources: [
      { name: '조선대 이사회 회의록', url: 'https://www3.chosun.ac.kr/sites/chosun/files/found/%ED%95%99%EA%B5%90%EB%B2%95%EC%9D%B8%EC%A1%B0%EC%84%A0%EB%8C%80%ED%95%99%EA%B5%90_2026%EB%85%84_%EC%A0%9C10%EC%B0%A8_%EC%9D%B4%EC%82%AC%ED%9A%8C_%2820260820%29_%ED%9A%8C%EC%9D%98%EB%A1%9D%EC%88%98%EC%A0%95_%EA%B3%B5%EA%B0%9C%EC%9A%A9.pdf#page=27' },
      { name: '조대신문', url: 'https://scho.chosun.ac.kr/magazine/chnews/184/setupFileDownload.do#page=7' },
      { name: '메디컬투데이', url: 'https://www.mdtoday.co.kr/news/articleView.html?idxno=624213' },
      { name: '파주시의회 회의록', url: 'https://www.pajucouncil.go.kr/minutes/xcom/web/minutesViewer.php?id=3889' },
    ],
  },
  {
    id: 'rail-prime-minister-request', date: '2026-11-19', topic: 'rail', impact: 'watch', stage: '정부에 건의',
    title: '파주시, 3호선 파주 연장을 국무총리에게 건의',
    summary: '파주시는 제5차 국가철도망 구축계획 공청회를 앞두고 3호선 연장 추진을 국무총리에게 건의했다고 발표했습니다.',
    sources: [
      { name: '파주시 보도자료', url: 'https://www.paju.go.kr/news/user/board/BD_board.view.do?bbsCd=1023&q_ctgCds=5226%2C5227%2C5229&seq=20261119085630601' },
    ],
  },
  {
    id: 'hospital-bed-allocation', date: '2026-11-17', topic: 'hospital', impact: 'watch', stage: '병상 확보 건의',
    title: '파주시·시의회, 단독 중진료권과 신규 병상 확보 건의',
    summary: '파주·고양을 하나의 진료권으로 묶는 방안이 검토되자, 시와 시의회가 파주를 별도 진료권으로 두고 300병상 이상을 병상수급계획에 반영해 달라는 공동건의문을 채택했습니다. 정부 계획에 병상이 반영되는지가 관건입니다.',
    sources: [
      { name: '파주시 보도자료', url: 'https://tour.paju.go.kr/news/user/board/BD_board.view.do?bbsCd=1023&q_ctgCds=5226%2C5227%2C5229&seq=20261119084908491' },
      { name: '뉴시스', url: 'https://mobile.newsis.com/view/NISX20261118_0003873429' },
    ],
  },
  {
    id: 'hospital-feasibility', date: '2026-11-11', topic: 'hospital', impact: 'watch', stage: '사업성 검토',
    title: '조선대, 파주 종합병원 타당성·기본계획 검토',
    summary: '메디컬투데이는 조선대가 건립비 조달과 운영 가능성, 병상 규모 등을 검토하는 용역을 진행 중이라고 보도했습니다. 용역 결과와 이사회 승인, 사업협약 체결이 후속 단계입니다.',
    sources: [
      { name: '메디컬투데이', url: 'https://www.mdtoday.co.kr/news/articleView.html?idxno=624213' },
      { name: '파주시의회 회의록', url: 'https://www.pajucouncil.go.kr/minutes/xcom/web/minutesViewer.php?id=3889' },
    ],
  },
  {
    id: 'samsung-through-service-delay', date: '2026-11-03', topic: 'samsung', impact: 'negative', stage: '무정차 통과 지연',
    title: '삼성역 무정차 통과, 보강 시 2027년 상반기 전망',
    summary: '국토교통부는 올해 안에 삼성역 구간의 보강 또는 재시공 방안을 결정할 계획이라고 밝혔습니다. 보강안을 선택하면 공사와 시운전을 거쳐 운정중앙~동탄 직결 운행이 2027년 상반기에 가능할 것으로 봤습니다. 이 단계에서는 삼성역 승하차가 불가능합니다.',
    sources: [
      { name: '국토교통부 보도자료', url: 'https://www.molit.go.kr/USR/NEWS/m_71/dtl.jsp?id=95092551' },
      { name: '연합뉴스', url: 'https://www.yna.co.kr/view/AKR20261103052800003' },
    ],
  },
  {
    id: 'samsung-august-delay-confirmed', date: '2026-09-17', topic: 'samsung', impact: 'negative', stage: '8월 일정 지연',
    title: '서울시, 8월 목표였던 삼성역 무정차 통과 지연 확인',
    summary: '서울시는 당초 8월로 예정했던 무정차 통과 일정이 늦어졌다고 밝혔습니다. 운정중앙~동탄 직결 운행이 미뤄지면서 GTX-A 두 구간의 분리 운행이 이어졌습니다.',
    sources: [
      { name: '서울시 입장문', url: 'https://mediahub.seoul.go.kr/archives/2019413' },
    ],
  },
  {
    id: 'rail-petition', date: '2026-09-14', topic: 'rail', impact: 'watch', stage: '주민 청원',
    title: '3호선 파주 연장 도민청원 1만 명 동의',
    summary: '국가철도망 반영과 조속한 착공을 요구한 경기도민 청원이 1만 명 이상의 동의를 얻었습니다.',
    sources: [
      { name: '파주시 보도자료', url: 'https://tour.paju.go.kr/news/user/board/BD_board.view.do?bbsCd=1023&q_ctgCds=5226%2C5227%2C5229&seq=20260914083338822' },
      { name: '한국경제', url: 'https://www.hankyung.com/article/202610202817O' },
    ],
  },
  {
    id: 'hospital-timeline-proposal', date: '2026-09-01', topic: 'hospital', impact: 'watch', stage: '제안 일정',
    title: '조선대, 2029년 말 착공·2032년 말 개원 목표 제안',
    summary: '파주시의회 행정사무감사에서 500병상, 25개 진료과목 계획이 공개됐습니다. 사업성 검토, 자금조달 계획과 이사회 승인 후 사업협약을 체결할 계획입니다.',
    sources: [
      { name: '파주시의회 회의록', url: 'https://www.pajucouncil.go.kr/minutes/xcom/web/minutesViewer.php?id=3889' },
      { name: '뉴스타운', url: 'https://m.newstown.co.kr/news/articleView.html?idxno=722823' },
    ],
  },
  {
    id: 'rail-private-review', date: '2026-08-31', topic: 'rail', impact: 'negative', stage: '민자 검토 중단',
    title: '기존 3호선 연장 민자적격성 조사 중단 상태 확인',
    summary: '파주시는 시의회에서 기존 민간투자 제안에 대한 KDI 민자적격성 조사가 경제성 보완 방안을 마련하기 위해 중단된 상태라고 설명했습니다.',
    sources: [
      { name: '파주시의회 회의록', url: 'https://www.pajucouncil.go.kr/minutes/xcom/web/minutesViewer.php?id=3875' },
      { name: '인천일보', url: 'https://www.incheonilbo.com/news/articleView.html?idxno=1338606' },
    ],
  },
  {
    id: 'hospital-mayor-meeting', date: '2026-08-26', topic: 'hospital', impact: 'watch', stage: '건립 협의',
    title: '파주시장과 조선대병원장, 파주 종합병원 건립 논의',
    summary: '손배찬 파주시장이 최남규 조선대병원장과 만나 종합병원 건립을 논의했다고 밝혔습니다. 시의회 보고에 따르면 사업협약을 위한 세부 협의가 진행 중이었습니다.',
    sources: [
      { name: '이코노미세계', url: 'https://economyworld.kr/amp/1065577950194410' },
      { name: '파주시의회 회의록', url: 'https://www.pajucouncil.go.kr/minutes/xcom/web/minutesViewer.php?id=3889' },
    ],
  },
  {
    id: 'hospital-preferred', date: '2026-07-23', topic: 'hospital', impact: 'positive', stage: '우선협상대상자 선정',
    title: '파주메디컬클러스터 종합병원 우선협상대상자로 조선대 선정',
    summary: '사업시행자가 서패동 일대 종합병원 사업계획을 평가해 학교법인 조선대학교를 선정했습니다. 파주시는 이튿날 결과를 발표했고, 이후 사업협약 조건 협의가 이어졌습니다.',
    sources: [
      { name: '파주시 보도자료', url: 'https://www.paju.go.kr/news/user/board/BD_board.view.do?bbsCd=1023&q_ctgCds=5226%2C5227%2C5229&seq=20260724085151864' },
      { name: '연합뉴스', url: 'https://www.yna.co.kr/amp/view/AKR20260724032100060' },
    ],
  },
  {
    id: 'hospital-application', date: '2026-07-02', topic: 'hospital', impact: 'watch', stage: '공모 접수',
    title: '조선대, 파주 종합병원 공모에 사업계획서 제출',
    summary: '파주시는 조선대학교가 종합병원 유치 공모에 사업계획서를 제출했다고 밝혔습니다. 사업시행자는 평가위원회를 구성해 제안을 심사하기로 했습니다.',
    sources: [
      { name: '파주시 보도자료', url: 'https://www.paju.go.kr/news/user/board/BD_board.view.do?bbsCd=1023&q_ctgCds=5226%2C5227%2C5229&seq=20260702092554763' },
      { name: '연합뉴스', url: 'https://www.yna.co.kr/view/AKR20260702065900060' },
    ],
  },
  {
    id: 'samsung-construction-error', date: '2026-05-15', topic: 'samsung', impact: 'negative', stage: '시공 오류 확인',
    title: 'GTX-A 삼성역 승강장 구간 철근 누락 확인',
    summary: '국토교통부가 서울시로부터 삼성역 구간 철근 누락을 보고받아 긴급 조치에 착수했다고 발표했습니다. 이후 국토교통부와 행정안전부가 합동 안전점검에 나섰습니다.',
    sources: [
      { name: '국토교통부 시공오류 발표', url: 'https://www.molit.go.kr/USR/NEWS/m_71/dtl.jsp?id=95092014' },
      { name: '정부합동 안전점검', url: 'https://www.molit.go.kr/USR/NEWS/m_71/dtl.jsp?id=95092033' },
    ],
  },
  {
    id: 'hospital-ajou-withdrawal', date: '2025-07-30', topic: 'hospital', impact: 'negative', stage: '기존 유치 무산',
    title: '기존 협력기관 아주대, 종합병원 공모 참여 포기',
    summary: '앞서 병원 건립 업무협약을 맺었던 아주대가 공사비 상승과 재정 부담 등을 이유로 공모에 참여하지 않았습니다. 파주시는 다른 대학병원을 대상으로 새 공모를 추진했습니다.',
    sources: [
      { name: '연합뉴스', url: 'https://www.yna.co.kr/view/AKR20250730071600060' },
      { name: '뉴스1', url: 'https://www.news1.kr/local/gyeonggi/5863615' },
    ],
  },
  {
    id: 'samsung-full-opening-goal', date: '2025-01-21', topic: 'samsung', impact: 'watch', stage: '정차 개통 목표',
    title: '국토교통부, 삼성역 정차 포함 2028년 완전 개통 목표 제시',
    summary: '국토교통부가 삼성역 현장 점검에서 2028년 완전 개통 목표를 밝혔습니다. 기존 단계별 계획에는 2027년 2호선 삼성역 환승 임시 개통 구상도 담겼습니다. 삼성역에 정차하면 운정중앙에서 강남 삼성 업무지구까지 GTX-A로 바로 갈 수 있습니다.',
    sources: [
      { name: '연합뉴스', url: 'https://www.yna.co.kr/view/AKR20250121162800003' },
      { name: '국회예산정책처 분석', url: 'https://www.nabo.go.kr/board/file/down.do?fid=33318692#page=87' },
    ],
  },
  {
    id: 'samsung-unjeong-section-open', date: '2024-12-28', topic: 'samsung', impact: 'positive', stage: '선행 구간 개통',
    title: 'GTX-A 운정중앙~서울역 구간 개통',
    summary: '운정중앙에서 서울역까지 GTX-A 운행이 시작됐습니다. 삼성역 공사가 남아 운정중앙~서울역과 수서~동탄은 따로 운행했습니다.',
    sources: [
      { name: '국토교통부 개통 발표', url: 'https://www.molit.go.kr/USR/NEWS/m_71/dtl.jsp?id=95090542' },
      { name: '국가철도공단 사업현황', url: 'https://www.kr.or.kr/sub/info.do?m=05010402' },
    ],
  },
  {
    id: 'rail-fourth-plan', date: '2021-07-05', topic: 'rail', impact: 'positive', stage: '계획 고시',
    title: '대화~금릉 일산선 연장, 제4차 국가철도망 구축계획에 반영',
    summary: '제4차 국가철도망 구축계획에 일산선 대화~금릉 연장 구간이 담겼습니다. 이후 민자적격성 조사 등 사업을 구체화하는 절차가 이어졌습니다.',
    sources: [
      { name: '국토교통부 고시', url: 'https://www.molit.go.kr/USR/I0204/m_45/dtl.jsp?gubun=&idx=16937&lcmspage=1' },
      { name: '파주시 보도자료', url: 'https://www.paju.go.kr/news/user/board/BD_board.view.do?bbsCd=1023&q_ctgCds=5226%2C5227%2C5229&seq=20210711174754393' },
    ],
  },
];
