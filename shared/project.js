const DAY = 86_400_000;

export const MOVE_IN = '2028-12-07';
export const LAST_PREPAYMENT_DATE = new Date(Date.parse(MOVE_IN) - DAY).toISOString().slice(0, 10);
export const PURCHASE_PRICE = 62_950;
export const REFERENCE_TOTAL = 65_646;
export const REFERENCE_CLOSING = 28_087;
export const REFERENCE_INTEREST = 2_833;
export const REFERENCE_BALANCE = 22_032;
export const REFERENCE_TAX = 794;
export const PRIVATE_LOAN_MONTHS = 60;
export const MAX_MORTGAGE_RATE = 30;
export const MAX_MORTGAGE_YEARS = 99;
export const DEFAULT_REPAYMENT = Object.freeze({ mortgageAmount: null, annualRate: 4, years: 30, privateAmount: 0, firstExtra: 0, laterExtra: 0 });
export const DEFAULT_TAX_SETTINGS = Object.freeze({ vatIncluded: false, firstHome: false });
export const HOUSING_BOND_EXPENSE_ID = 'housing-bond';
export const BOND_RATE_DATE = '2026-11-30';
export const DEFAULT_BOND_SETTINGS = Object.freeze({ joint: false, customerRate: 13.909 });
export const DEFAULT_EXPENSES = [
  { id: HOUSING_BOND_EXPENSE_ID, name: '국민주택채권 할인비용', date: MOVE_IN, amountWon: null, paid: false },
  { id: 'management-deposit', name: '관리비예치금', date: MOVE_IN, amountWon: 400_000, paid: false },
  { id: 'law-firm-fee', name: '법무법인 비용', date: MOVE_IN, amountWon: 150_000, paid: false },
  { id: 'purchase-stamp-tax', name: '분양계약 인지세 (납부 확인)', date: '2026-09-11', amountWon: 75_000, paid: true },
  { id: 'extension-stamp-tax', name: '발코니 확장계약 인지세 (납부 확인)', date: '2026-08-15', amountWon: 10_000, paid: true },
  { id: 'interim-guarantee-fee', name: '중도금대출 보증료', date: '2026-12-07', amountWon: 850_000, paid: true },
  { id: 'interim-stamp-tax', name: '중도금대출 인지세', date: '2026-12-07', amountWon: 75_000, paid: true },
  { id: 'mortgage-stamp-tax', name: '잔금대출 인지세 (예상)', date: MOVE_IN, amountWon: 75_000, paid: false },
  { id: 'mortgage-housing-bond', name: '잔금대출 근저당 설정용 채권 할인비용 (예상)', date: MOVE_IN, amountWon: 320_000, paid: false },
  { id: 'moving', name: '이사 비용', date: MOVE_IN, amountWon: 400_000, paid: false },
  { id: 'inspection', name: '사전점검 업체', date: MOVE_IN, amountWon: 300_000, paid: false },
  { id: 'bake-out', name: '베이크아웃', date: MOVE_IN, amountWon: 300_000, paid: false },
];

export const HOME_ITEM_CATEGORIES = { appliance: '가전', furniture: '가구' };
export const DEFAULT_HOME_ITEMS = [
  { id: 'refrigerator', name: '냉장고', category: 'appliance' },
  { id: 'washer', name: '삼성 비스포크 AI 원바디 세탁기 25kg (화이트 · WF90F25BBW)', category: 'appliance' },
  { id: 'dryer', name: '건조기', category: 'appliance' },
  { id: 'robot-vacuum', name: '로봇청소기', category: 'appliance' },
  { id: 'bed', name: '침대', category: 'furniture' },
  { id: 'dining-table', name: '식탁', category: 'furniture' },
].map((item) => ({ ...item, date: MOVE_IN, amountWon: null, paid: false }));

const OPTION_DEPOSIT = { id: 'option-deposit', date: '2026-10-01', title: '옵션 계약금', amount: 100, category: 'option' };
export const OPTION_DEPOSIT_CREDIT = {
  id: 'option-deposit-credit', date: MOVE_IN, title: '옵션 계약금 차감', amount: -OPTION_DEPOSIT.amount, category: OPTION_DEPOSIT.category,
};

export const CONTRACT_PAYMENTS = [
  { id: 'reservation', date: '2026-08-15', title: '가계약금', amount: 1000, category: 'purchase' },
  { id: 'extension-deposit', date: '2026-08-15', title: '발코니 확장 계약금', amount: 170, category: 'option' },
  { id: 'contract', date: '2026-09-11', title: '계약금', amount: 2147, category: 'purchase' },
  OPTION_DEPOSIT,
];

export const TRANCHES = [
  { id: 'loan-1', date: '2026-12-07', title: '1차 중도금', share: 20, amount: 12_590 },
  { id: 'loan-2', date: '2027-05-07', title: '2차 중도금', share: 10, amount: 6295 },
  { id: 'loan-3', date: '2027-09-07', title: '3차 중도금', share: 10, amount: 6295 },
  { id: 'loan-4', date: '2027-12-07', title: '4차 중도금', share: 10, amount: 6295 },
  { id: 'loan-5', date: '2028-06-07', title: '5차 중도금', share: 10, amount: 6295 },
];

export const INTERIM_PRINCIPAL = TRANCHES.reduce((total, { amount }) => total + amount, 0);
export const MAX_PRIVATE_LOAN_AMOUNT = TRANCHES.slice(0, 3).reduce((total, { amount }) => total + amount, 0);
export const PURCHASE_DEPOSIT = CONTRACT_PAYMENTS.reduce((total, { amount, category }) =>
  category === 'purchase' ? total + amount : total, 0);

export const INDUCTION_OPTION = { id: 'induction', title: 'LG 인덕션(검정색)', amount: 105, category: 'option' };

export const CLOSING_PAYMENTS = [
  { id: 'balance', title: '분양 잔금', amount: PURCHASE_PRICE - PURCHASE_DEPOSIT - INTERIM_PRINCIPAL, category: 'purchase' },
  { id: 'extension', title: '발코니 확장 잔금', amount: 1530, category: 'option' },
  { id: 'air-conditioner', title: '에어컨', amount: 782, category: 'option' },
  INDUCTION_OPTION,
  { id: 'ventilation', title: '힘펠', amount: 110, category: 'option' },
  { id: 'tax', title: '예상 취득세', amount: REFERENCE_TAX, category: 'other' },
].map((payment) => ({ ...payment, date: MOVE_IN }));

export const OPTION_PAYMENTS = CLOSING_PAYMENTS.filter(({ id, category }) => category === 'option' && id !== 'extension');
export const DIRECT_PAYMENTS = [...CONTRACT_PAYMENTS, ...CLOSING_PAYMENTS];
export const ORIGINAL_CLOSING = CLOSING_PAYMENTS.reduce((total, { id, amount }) =>
  total + (id === 'balance' ? REFERENCE_BALANCE : amount), REFERENCE_INTEREST);
export const ORIGINAL_TOTAL = CONTRACT_PAYMENTS.reduce((total, { amount }) =>
  total + amount, INTERIM_PRINCIPAL + ORIGINAL_CLOSING);

export const SNAPSHOT_DATES = [
  '2026-12-07', '2027-05-07', '2027-06-07', '2027-09-07', '2027-11-07', '2027-12-07',
  '2028-03-07', '2028-05-07', '2028-06-07', '2028-09-07', '2028-11-07', MOVE_IN,
];

export function daysBetween(from, to) {
  return (Date.parse(to) - Date.parse(from)) / DAY;
}

export function addMonths(date, months) {
  const [year, month, day] = date.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month + months - 1, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

export function seoulToday() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
}

export function makeDefaultPlan(today = seoulToday()) {
  const asOf = today > MOVE_IN ? MOVE_IN : today;
  return {
    asOf,
    assets: [],
    savings: { amount: 0, firstDate: addMonths(`${asOf.slice(0, 7)}-25`, 1) },
    prepayments: [],
    prepaymentSlider: 0,
    paidIds: DIRECT_PAYMENTS.filter(({ date }) => date < asOf).map(({ id }) => id),
    rates: { initialCofix: 3.62, renewalCofix: 3.87, spread: 1.55 },
    repayment: { ...DEFAULT_REPAYMENT },
    taxSettings: { ...DEFAULT_TAX_SETTINGS },
    bondSettings: { ...DEFAULT_BOND_SETTINGS },
    expenses: DEFAULT_EXPENSES.map((expense) => ({ ...expense })),
    homeItems: DEFAULT_HOME_ITEMS.map((item) => ({ ...item })),
  };
}
