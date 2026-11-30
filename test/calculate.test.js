import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculatePlan, PlanError } from '../shared/calculate.js';
import { makeDefaultPlan, MAX_PRIVATE_LOAN_AMOUNT, MOVE_IN } from '../shared/project.js';

const plan = () => ({ ...makeDefaultPlan('2026-11-27'), expenses: [] });
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.001, `${actual} ≈ ${expected}`);

test('확정 분양가, 직접 납부액과 회차별 원표 이자를 반영한다', () => {
  const result = calculatePlan(plan());
  assert.equal(result.paidPurchase, 3147);
  assert.equal(result.paidOptions, 270);
  assert.equal(result.options, 2697);
  assert.equal(result.extension, 1700);
  assert.equal(result.tax, 993.9941);
  assert.equal(result.principal, 37_770);
  near(result.closing - result.interest, 25_453.9941);
  assert.deepEqual(result.loans.map(({ interest }) => Number(interest.toFixed(1))), [1350.9, 542.2, 427.2, 342.1, 171.1]);
  near(result.interest, 2833.467);
  near(result.totalExpense, 69_474.462);
  near(result.mortgage, 66_057.462);
});

test('옵션 계약금은 입주 옵션 잔금에서 차감하고 납부 기록과 비용에 한 번만 반영한다', () => {
  const draft = plan();
  const baseline = calculatePlan(draft);
  assert.equal(baseline.options - baseline.extension, 997);
  assert.equal(baseline.optionBalance, 897);

  draft.paidIds = draft.paidIds.filter((id) => id !== 'option-deposit');
  const unpaidDeposit = calculatePlan(draft);
  assert.equal(unpaidDeposit.optionBalance, 897);
  assert.equal(unpaidDeposit.totalExpense, baseline.totalExpense);
  assert.equal(unpaidDeposit.earlyFunding, 100);

  draft.paidIds.push('option-deposit', 'air-conditioner', 'induction', 'ventilation');
  const paid = calculatePlan(draft);
  assert.equal(paid.optionBalance, 0);
  assert.equal(paid.paidOptions - baseline.paidOptions, 897);
  near(baseline.settlement - paid.settlement, 897);
  near(paid.funded + paid.plannedFunds + paid.totalAdditionalFunding, paid.totalExpense);
});

test('확장비와 유상옵션 총액을 기준으로 부가세 차감 및 생애최초 공제를 입주 자금에 반영한다', () => {
  const draft = plan();
  const standard = calculatePlan(draft);
  assert.equal(standard.taxEstimate.taxableAmount, 65_647);
  assert.equal(standard.taxEstimate.rate, 1.3765);
  assert.equal(standard.taxEstimate.acquisition, 903.631);
  assert.equal(standard.taxEstimate.education, 90.3631);

  draft.taxSettings = { vatIncluded: true, firstHome: true };
  const result = calculatePlan(draft);
  assert.equal(result.taxEstimate.vat, 245.1818);
  assert.equal(result.taxEstimate.taxableAmount, 65_401.8182);
  assert.equal(result.taxEstimate.rate, 1.3601);
  assert.equal(result.taxEstimate.education, 88.953);
  assert.equal(result.taxEstimate.relief, 200);
  assert.equal(result.tax, 778.4831);
  near(standard.totalExpense - result.totalExpense, 215.511);
  near(standard.settlement - result.settlement, 215.511);
  near(standard.closingGap - result.closingGap, 215.511);
});

test('납부 처리한 취득세는 기록 당시 금액으로 집계한다', () => {
  const draft = plan();
  delete draft.taxSettings;
  const unpaid = calculatePlan(draft);
  draft.paidIds.push('tax');
  const legacy = calculatePlan(draft);
  assert.equal(legacy.tax, 794);
  near(unpaid.settlement - legacy.settlement, unpaid.tax);
  near(legacy.paidAmount - unpaid.paidAmount, 794);

  draft.taxSettings = { firstHome: true, paidAmountWon: 9_939_941 };
  const paid = calculatePlan(draft);
  assert.equal(paid.tax, unpaid.tax);
  assert.equal(paid.taxEstimate.total, 793.9941);
  near(paid.totalExpense, unpaid.totalExpense);
  near(paid.paidAmount - unpaid.paidAmount, unpaid.tax);
});

test('부대비용을 저장한 적이 없는 계획에는 기본 부대비용을 적용한다', () => {
  const draft = plan();
  const baseline = calculatePlan(draft);
  delete draft.expenses;
  const result = calculatePlan(draft);
  assert.deepEqual(result.expenses, calculatePlan(makeDefaultPlan(draft.asOf)).expenses);
  assert.equal(result.expenses.length, 12);
  near(result.totalExpense - baseline.totalExpense, 532.9266);
  near(result.settlement - baseline.settlement, 431.9266);
  near(result.paidAmount - baseline.paidAmount, 101);
});

test('기본 부대비용을 수정하거나 삭제해도 저장된 편집 내용이 우선한다', () => {
  const draft = makeDefaultPlan('2026-11-27');
  draft.expenses.find(({ id }) => id === 'management-deposit').amountWon = 450_000;
  draft.expenses = draft.expenses.filter(({ id }) => id !== 'moving');

  const result = calculatePlan(draft);
  assert.equal(result.expenses.find(({ id }) => id === 'management-deposit').amount, 45);
  assert.ok(!result.expenses.some(({ id }) => id === 'moving'));
  assert.deepEqual(calculatePlan({ ...draft, expenses: [] }).expenses, []);

  const fresh = makeDefaultPlan(draft.asOf);
  assert.equal(fresh.expenses.find(({ id }) => id === 'management-deposit').amountWon, 400_000);
  assert.equal(fresh.expenses.find(({ id }) => id === 'moving').amountWon, 400_000);
});

test('국민주택채권은 지분별로 매입액을 반올림하고 취득세 과세표준과 고객부담률을 반영한다', () => {
  const draft = makeDefaultPlan('2026-11-27');
  const single = calculatePlan(draft);
  assert.equal(single.bondEstimate.faceAmount, 1707);
  assert.equal(single.bondEstimate.customerCostWon, 2_374_266);

  draft.taxSettings.vatIncluded = true;
  const withoutVat = calculatePlan(draft);
  assert.equal(withoutVat.bondEstimate.faceAmount, 1700);
  assert.equal(withoutVat.bondEstimate.customerCostWon, 2_364_530);

  draft.bondSettings.joint = true;
  const joint = calculatePlan(draft);
  assert.equal(joint.bondEstimate.ownerBond, 687);
  assert.equal(joint.bondEstimate.faceAmount, 1374);
  assert.equal(joint.bondEstimate.customerCostWon, 1_911_097);
  near(withoutVat.settlement - joint.settlement, 45.3433);
});

test('국민주택채권의 직접 입력과 납부 기록을 보존한다', () => {
  const draft = makeDefaultPlan('2026-11-27');
  const bond = draft.expenses.find(({ id }) => id === 'housing-bond');
  const amount = () => calculatePlan(draft).expenses.find(({ id }) => id === bond.id).amount;
  bond.amountWon = 2_000_000;
  assert.equal(amount(), 200);
  Object.assign(bond, { amountWon: null, paid: true, paidAmountWon: 2_377_048 });
  draft.bondSettings.customerRate = 12.5;
  const result = calculatePlan(draft);
  assert.equal(result.bondEstimate.customerCostWon, 2_133_750);
  assert.equal(amount(), 237.7048);
  near(result.paidAmount, 3518 + 237.7048);
});

test('부대비용은 납부일에 따라 입주 전 자금과 입주 시 예산에 각각 반영한다', () => {
  const draft = plan();
  const baseline = calculatePlan(draft);
  draft.expenses = [
    { id: 'inspection', name: '사전점검', date: '2026-12-01', amountWon: 410_002, paid: false },
    { id: 'cleaning', name: '입주청소', date: MOVE_IN, amountWon: 100_000, paid: false },
    { id: 'installation', name: '설치비', date: '2028-12-08', amountWon: 224_432, paid: false },
  ];
  const result = calculatePlan(draft);
  assert.equal(result.firstShortfall, '2026-12-01');
  assert.equal(result.earlyFunding, 41.0002);
  near(result.settlement - baseline.settlement, 32.4432);
  near(result.totalExpense - baseline.totalExpense, 73.4434);
  near(result.funded + result.plannedFunds + result.totalAdditionalFunding, result.totalExpense);

  draft.assets.push({ id: 'cash', name: '보유 현금', amount: 60 });
  const funded = calculatePlan(draft);
  assert.equal(funded.earlyFunding, 0);
  assert.equal(funded.cashAtClosing, 18.9998);
  draft.expenses[0].paid = true;
  const paid = calculatePlan(draft);
  near(paid.paidAmount - baseline.paidAmount, 41.0002);
  assert.equal(paid.cashAtClosing, 60);
  assert.equal(paid.totalExpense, result.totalExpense);
});

test('가구·가전은 구입일과 구매 상태에 따라 입주 자금에 한 번만 반영한다', () => {
  const draft = plan();
  delete draft.homeItems;
  const baseline = calculatePlan(draft);
  assert.equal(baseline.homeItems.length, 6);
  assert.ok(baseline.homeItems.every(({ amount }) => amount === null));

  draft.homeItems = [
    { id: 'refrigerator', name: '냉장고', category: 'appliance', date: '2028-11-01', amountWon: 1_205_000, paid: false },
    { id: 'bed', name: '침대', category: 'furniture', date: MOVE_IN, amountWon: 700_000, paid: false },
  ];
  const planned = calculatePlan(draft);
  near(planned.totalExpense - baseline.totalExpense, 190.5);
  near(planned.earlyFunding - baseline.earlyFunding, 120.5);
  near(planned.settlement - baseline.settlement, 70);

  draft.homeItems[1].paid = true;
  const paid = calculatePlan(draft);
  near(paid.paidAmount - baseline.paidAmount, 70);
  near(paid.settlement, baseline.settlement);
  near(paid.totalExpense, planned.totalExpense);
  draft.homeItems = [];
  assert.equal(calculatePlan(draft).homeItems.length, 0);
});

test('입주일 적립은 포함하고 이후 적립은 제외한다', () => {
  const draft = plan();
  draft.savings = { amount: 200, firstDate: MOVE_IN };
  assert.equal(calculatePlan(draft).savings, 200);
  draft.savings.firstDate = '2028-12-08';
  assert.equal(calculatePlan(draft).savings, 0);
});

test('별도 상환액은 보유 현금을 유지하고 원금과 이자만큼 주담대 필요액을 낮춘다', () => {
  const draft = plan();
  draft.assets.push({ id: 'cash', name: '보유 현금', amount: 1000 });
  const baseline = calculatePlan(draft);
  draft.prepayments.push({ id: 'repay', target: 'auto', date: '2026-12-07', amount: 1000 });
  const result = calculatePlan(draft);
  assert.equal(result.cashAtClosing, 1000);
  assert.equal(result.principal, 36_770);
  assert.equal(result.earlyFunding, 0);
  assert.equal(result.prepaymentTotal, 1000);
  near(result.plannedFunds, baseline.plannedFunds);
  near(baseline.mortgage - result.mortgage, 1000 + result.savedInterest);
});

test('별도 상환이 뒤에 들어오는 월저축에 영향을 주지 않는다', () => {
  const draft = plan();
  draft.savings = { amount: 200, firstDate: '2026-12-25' };
  draft.prepayments.push({ id: 'repay', target: 'auto', date: '2026-12-07', amount: 1000 });
  const result = calculatePlan(draft);
  assert.equal(result.firstShortfall, null);
  assert.equal(result.earlyFunding, 0);
  assert.equal(result.prepaymentTotal, 1000);
  assert.equal(result.cashAtClosing, 4800);
  near(result.totalAdditionalFunding, result.mortgage);
});

test('같은 날 저축은 필수 납부에 쓸 수 있으며 조기상환은 별도 자금으로 반영한다', () => {
  const draft = makeDefaultPlan('2026-12-07');
  draft.paidIds = draft.paidIds.filter((id) => id !== 'reservation');
  draft.assets.push({ id: 'cash', name: '보유 현금', amount: 800 });
  draft.savings = { firstDate: '2026-12-07', amount: 700 };
  draft.prepayments.push({ id: 'repay', target: 'loan-1', date: '2026-12-07', amount: 1500 });
  const result = calculatePlan(draft);
  assert.equal(result.prepaymentTotal, 1500);
  assert.equal(result.contractCash, 1000);
  assert.equal(result.earlyFunding, 0);
  assert.equal(result.assetsUsed, 800);
  assert.equal(result.savingsUsed, result.savings);
});

test('상환 시점의 실행 원금을 확인하고 금리가 높은 회차부터 차감한다', () => {
  const draft = plan();
  draft.prepayments.push({ id: 'repay', target: 'auto', date: '2027-05-07', amount: 9000 });
  const result = calculatePlan(draft);
  assert.deepEqual(result.allocations.repay.map(({ id, amount }) => [id, amount]), [['loan-2', 6295], ['loan-1', 2705]]);
  draft.prepayments[0].date = '2026-12-07';
  draft.prepayments[0].target = 'loan-2';
  assert.throws(() => calculatePlan(draft), PlanError);
});

test('선납 처리한 비용은 입주 정산금에서만 제외한다', () => {
  const draft = plan();
  const baseline = calculatePlan(draft);
  draft.paidIds.push('air-conditioner');
  const result = calculatePlan(draft);
  assert.equal(result.paidAmount - baseline.paidAmount, 782);
  near(baseline.settlement - result.settlement, 782);
  assert.equal(baseline.totalExpense, result.totalExpense);
});

test('중도금 이자 납부는 입주 정산금에서 빼고 기록한 금액을 유지한다', () => {
  const draft = plan();
  const unpaid = calculatePlan(draft);
  draft.paidInterimInterestWon = Math.round(unpaid.interest * 10_000);
  const paid = calculatePlan(draft);
  near(paid.paidAmount - unpaid.paidAmount, unpaid.interestPayment);
  near(unpaid.settlement - paid.settlement, unpaid.interestPayment);
  near(paid.totalExpense, unpaid.totalExpense);

  draft.rates = { initialCofix: 0, renewalCofix: 0, spread: 0 };
  const updated = calculatePlan(draft);
  assert.equal(updated.interest, 0);
  assert.equal(updated.interestPayment, paid.interestPayment);
  draft.paidInterimInterestWon = null;
  assert.equal(calculatePlan(draft).interestPayment, 0);
});

test('전체 금액 게이지에서 기존 중도금 상환과 저축을 각각 한 번만 반영한다', () => {
  const draft = makeDefaultPlan('2026-12-08');
  draft.prepayments.push({ id: 'paid-repay', target: 'loan-1', date: '2026-12-07', amount: 1000 });
  draft.savings = { amount: 200, firstDate: '2026-12-25' };
  const result = calculatePlan(draft);
  assert.equal(result.funded, 4518);
  assert.equal(result.paidAmount, 3518);
  assert.equal(result.prepaymentTotal, 1000);
  near(result.plannedFunds, 4800);
  near(result.funded + result.plannedFunds + result.totalAdditionalFunding, result.totalExpense);
  draft.assets.push({ id: 'cash', name: '보유 현금', amount: 100_000 });
  const fullyFunded = calculatePlan(draft);
  assert.equal(fullyFunded.totalAdditionalFunding, 0);
  near(fullyFunded.funded + fullyFunded.plannedFunds, fullyFunded.totalExpense);
});

test('기존 계획에 상환 설정이 없어도 잔금대출의 원리금균등 월 납부액을 계산한다', () => {
  const draft = plan();
  delete draft.repayment;
  draft.rates = { initialCofix: 0, renewalCofix: 0, spread: 0 };
  draft.assets.push({ id: 'cash', name: '보유 현금', amount: 53_224 });
  const result = calculatePlan(draft);
  near(result.mortgage, 9999.9941);
  assert.equal(result.repayment.mortgageMonths, 360);
  assert.equal(result.repayment.monthlyTotal, 477_415);
});

test('지인 차입을 입주 부족분에 적용하고 무이자 60개월 분납액을 합산한다', () => {
  const draft = plan();
  draft.rates = { initialCofix: 0, renewalCofix: 0, spread: 0 };
  draft.assets.push({ id: 'cash', name: '보유 현금', amount: 53_224 });
  draft.repayment = { annualRate: 0, years: 20, privateAmount: 6000 };
  const result = calculatePlan(draft);
  near(result.totalAdditionalFunding, 9999.9941);
  assert.equal(result.repayment.privateForClosing, 6000);
  near(result.mortgage, 3999.9941);
  assert.equal(result.repayment.mortgageMonthly, 166_666);
  assert.equal(result.repayment.privateMonthly, 1_000_000);
  assert.equal(result.repayment.monthlyTotal, 1_166_666);
  assert.equal(result.repayment.bankInterest, 0);

  draft.repayment.privateAmount = 15_000;
  const excess = calculatePlan(draft);
  near(excess.repayment.privateForClosing, 9999.9941);
  assert.equal(excess.mortgage, 0);
  assert.equal(excess.repayment.monthlyTotal, 2_500_000);
});

test('유효하지 않은 금리, 기간과 지인 차입액을 거부한다', () => {
  const draft = plan();
  for (const change of [{ annualRate: -1 }, { years: 0 }, { privateAmount: 1.5 }, { mortgageAmount: -1 }, { firstExtra: -1 }, { laterExtra: null }]) {
    const repayment = { ...draft.repayment, ...change };
    assert.throws(() => calculatePlan({ ...draft, repayment }), PlanError);
  }
});

test('지인 차입 한도는 1~3차 중도금 합계로 입주 부족분과 독립적이다', () => {
  assert.equal(MAX_PRIVATE_LOAN_AMOUNT, 25_180);
  const draft = plan();
  draft.assets.push({ id: 'cash', name: '보유 현금', amount: 65_000 });
  draft.repayment.privateAmount = MAX_PRIVATE_LOAN_AMOUNT;
  const result = calculatePlan(draft);
  assert.equal(result.repayment.privateForClosing, result.closingGap);
  assert.equal(result.repayment.privateMonthly, 4_196_667);
  draft.repayment.privateAmount++;
  assert.throws(() => calculatePlan(draft), PlanError);
});

test('슬라이더는 앞 회차 원금을 채운 다음 다음 회차를 부분 상환한다', () => {
  const draft = plan();
  draft.prepaymentSlider = 13_000;
  const result = calculatePlan(draft);
  assert.deepEqual(result.slider.payments.map(({ target, date, amount }) => [target, date, amount]), [
    ['loan-1', '2026-12-07', 12_590], ['loan-2', '2027-05-07', 410],
  ]);
  assert.equal(result.prepaymentTotal, 13_000);
  assert.equal(result.principal, 24_770);
  assert.equal(result.earlyFunding, 0);
  near(result.paidAmount + result.prepaymentTotal + result.assetsUsed + result.savingsUsed + result.totalAdditionalFunding, result.totalExpense);
});

test('슬라이더 상환은 저장된 자동 배분 원금을 보존한다', () => {
  const draft = plan();
  draft.prepayments.push({ id: 'legacy', target: 'auto', date: '2027-05-07', amount: 9000 });
  draft.prepaymentSlider = 12_000;
  const result = calculatePlan(draft);
  assert.deepEqual(result.allocations.legacy.map(({ id, amount }) => [id, amount]), [['loan-2', 6295], ['loan-1', 2705]]);
  assert.deepEqual(result.slider.payments.map(({ target, date, amount }) => [target, date, amount]), [
    ['loan-1', '2027-05-07', 9885], ['loan-3', '2027-09-07', 2115],
  ]);
  assert.equal(result.prepaymentTotal, 21_000);
});

test('두 구간의 월 추가 납부를 반영해 잔금대출 기간을 줄인다', () => {
  const draft = plan();
  draft.rates = { initialCofix: 0, renewalCofix: 0, spread: 0 };
  draft.assets.push({ id: 'cash', name: '보유 현금', amount: 51_224 });
  draft.repayment = { annualRate: 0, years: 10, privateAmount: 0, firstExtra: 50, laterExtra: 0 };
  const early = calculatePlan(draft).repayment;
  assert.equal(early.actualMonths, 90);
  assert.equal(early.firstBankMonthly, 1_500_000);
  assert.equal(early.laterBankMonthly, 1_000_000);

  draft.repayment.laterExtra = 50;
  const both = calculatePlan(draft).repayment;
  assert.equal(both.actualMonths, 80);
  assert.equal(both.laterBankMonthly, 1_500_000);

  draft.repayment.firstExtra = 200;
  const beforeSecondPhase = calculatePlan(draft).repayment;
  assert.equal(beforeSecondPhase.actualMonths, 40);
  assert.equal(beforeSecondPhase.laterBankMonthly, 0);
});

test('지정한 대출 원금은 월 납부액과 기간에 적용하며 입주 필요액은 유지한다', () => {
  const draft = plan();
  const baseline = calculatePlan(draft);
  draft.repayment = { ...draft.repayment, mortgageAmount: 12_000, annualRate: 0, years: 10, firstExtra: 50, laterExtra: 50 };
  const custom = calculatePlan(draft);
  assert.equal(custom.mortgage, baseline.mortgage);
  assert.equal(custom.repayment.bankPrincipal, 12_000);
  assert.equal(custom.repayment.firstBankMonthly, 1_500_000);
  assert.equal(custom.repayment.laterBankMonthly, 1_500_000);
  assert.equal(custom.repayment.actualMonths, 80);

  draft.repayment.mortgageAmount = 0;
  assert.equal(calculatePlan(draft).repayment.bankPrincipal, 0);
  assert.equal(calculatePlan(draft).repayment.actualMonths, 0);
  draft.repayment.mortgageAmount = null;
  assert.equal(calculatePlan(draft).repayment.bankPrincipal, baseline.mortgage);
});

test('두 구간의 추가 납부와 마지막 달을 반영해 은행 총이자를 계산한다', () => {
  const draft = plan();
  draft.repayment = { mortgageAmount: 10_000, annualRate: 4, years: 30, privateAmount: 6000 };
  assert.equal(calculatePlan(draft).repayment.bankInterest, 71_869_506);

  draft.repayment.firstExtra = 50;
  draft.repayment.laterExtra = 30;
  const accelerated = calculatePlan(draft).repayment;
  assert.equal(accelerated.actualMonths, 145);
  assert.equal(accelerated.bankInterest, 24_508_935);

  draft.repayment.mortgageAmount = 0;
  assert.equal(calculatePlan(draft).repayment.bankInterest, 0);
});
