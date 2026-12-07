import {
  addMonths, daysBetween, CONTRACT_PAYMENTS, CLOSING_PAYMENTS, DEFAULT_BOND_SETTINGS, DEFAULT_EXPENSES, DEFAULT_HOME_ITEMS, DEFAULT_REPAYMENT, DEFAULT_TAX_SETTINGS,
  DIRECT_PAYMENTS, HOME_ITEM_CATEGORIES, HOUSING_BOND_EXPENSE_ID, INTERIM_PRINCIPAL, LAST_PREPAYMENT_DATE, MAX_MORTGAGE_RATE, MAX_MORTGAGE_YEARS, MAX_PRIVATE_LOAN_AMOUNT, MOVE_IN,
  OPTION_DEPOSIT_CREDIT, OPTION_PAYMENTS, PRIVATE_LOAN_MONTHS, PURCHASE_PRICE, REFERENCE_TAX, SNAPSHOT_DATES, TRANCHES,
} from './project.js';

const sum = (items, amount) => items.reduce((total, item) => total + amount(item), 0);

export class PlanError extends Error {}

function check(condition, message) {
  if (!condition) throw new PlanError(message);
}

function isDate(value) {
  return typeof value === 'string' && /^20\d\d-\d\d-\d\d$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

function isAmount(value, min = 1) {
  return Number.isSafeInteger(value) && value >= min && value <= 100_000_000;
}

function isWonAmount(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 100_000_000 * 10_000;
}

function isId(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9-]{1,64}$/.test(value);
}

function isPlannedExpense(item) {
  return item && isId(item.id) && isDate(item.date) && typeof item.name === 'string'
    && item.name.trim().length > 0 && item.name.length <= 50 && typeof item.paid === 'boolean'
    && (item.amountWon === null || isWonAmount(item.amountWon));
}

export function validatePlan(plan) {
  check(plan && isDate(plan.asOf) && plan.asOf <= MOVE_IN, '자산 기준일을 확인해 주세요.');
  const { asOf, assets, savings, prepayments, prepaymentSlider = 0, paidIds, rates, repayment = DEFAULT_REPAYMENT } = plan;
  check(Array.isArray(assets) && assets.length <= 100, '보유자산은 최대 100개까지 입력할 수 있습니다.');
  check(assets.every((asset) => asset && isId(asset.id) && typeof asset.name === 'string'
    && asset.name.trim().length > 0 && asset.name.length <= 50 && isAmount(asset.amount)), '자산 이름과 금액을 확인해 주세요.');
  check(new Set(assets.map(({ id }) => id)).size === assets.length, '자산 식별자가 중복되었습니다.');
  check(savings && isAmount(savings.amount, 0) && isDate(savings.firstDate) && savings.firstDate >= asOf,
    '월 저축액과 기준일 이후의 첫 저축일을 입력해 주세요.');
  check(Array.isArray(prepayments) && prepayments.length <= 100, '조기상환은 최대 100건까지 입력할 수 있습니다.');
  check(prepayments.every((payment) => payment && isId(payment.id) && isAmount(payment.amount)
    && isDate(payment.date) && payment.date >= TRANCHES[0].date && payment.date < MOVE_IN
    && (payment.target === 'auto' || TRANCHES.some(({ id }) => id === payment.target))),
  '조기상환 금액, 날짜 및 대상 회차를 확인해 주세요.');
  check(new Set(prepayments.map(({ id }) => id)).size === prepayments.length, '상환 식별자가 중복되었습니다.');
  check(isAmount(prepaymentSlider, 0) && prepaymentSlider <= INTERIM_PRINCIPAL, '슬라이더의 중도금 상환액을 확인해 주세요.');
  check(Array.isArray(paidIds) && paidIds.every((id) => DIRECT_PAYMENTS.some((item) => item.id === id)),
    '납부 상태를 확인해 주세요.');
  const { paidInterimInterestWon = null } = plan;
  check(paidInterimInterestWon === null || isWonAmount(paidInterimInterestWon), '납부한 중도금 이자를 확인해 주세요.');
  check(rates && [rates.initialCofix, rates.renewalCofix, rates.spread].every((rate) =>
    Number.isFinite(rate) && rate >= 0 && rate <= 30), 'COFIX와 가산금리는 0~30% 범위로 입력해 주세요.');
  check(repayment && Number.isFinite(repayment.annualRate) && repayment.annualRate >= 0 && repayment.annualRate <= MAX_MORTGAGE_RATE,
    `잔금대출 금리는 0~${MAX_MORTGAGE_RATE}% 범위로 입력해 주세요.`);
  check(Number.isInteger(repayment.years) && repayment.years >= 1 && repayment.years <= MAX_MORTGAGE_YEARS,
    `잔금대출 기간은 1~${MAX_MORTGAGE_YEARS}년 범위로 입력해 주세요.`);
  check(isAmount(repayment.privateAmount, 0) && repayment.privateAmount <= MAX_PRIVATE_LOAN_AMOUNT,
    `지인 차입액은 0~${MAX_PRIVATE_LOAN_AMOUNT.toLocaleString('ko-KR')}만원 범위의 정수로 입력해 주세요.`);
  const { mortgageAmount = null, firstExtra = 0, laterExtra = 0 } = repayment;
  check(mortgageAmount === null || isAmount(mortgageAmount, 0), '대출 금액은 만원 단위의 정수로 입력해 주세요.');
  check(isAmount(firstExtra, 0) && isAmount(laterExtra, 0),
    '잔금대출 추가 납부액은 만원 단위의 정수로 입력해 주세요.');
  const { taxSettings = DEFAULT_TAX_SETTINGS } = plan;
  check(taxSettings && typeof taxSettings === 'object' && !Array.isArray(taxSettings), '취득세 설정을 확인해 주세요.');
  const { vatIncluded = false, firstHome = false, paidAmountWon = null } = taxSettings;
  check(typeof vatIncluded === 'boolean' && typeof firstHome === 'boolean', '취득세 설정을 확인해 주세요.');
  check(paidAmountWon === null || isAmount(paidAmountWon, 0), '납부한 취득세 금액을 확인해 주세요.');
  const { bondSettings = DEFAULT_BOND_SETTINGS } = plan;
  check(bondSettings && typeof bondSettings === 'object' && !Array.isArray(bondSettings), '국민주택채권 설정을 확인해 주세요.');
  const { joint = DEFAULT_BOND_SETTINGS.joint, customerRate = DEFAULT_BOND_SETTINGS.customerRate } = bondSettings;
  check(typeof joint === 'boolean' && Number.isFinite(customerRate) && customerRate >= 0 && customerRate <= 100,
    '명의 방식과 국민주택채권 고객부담률을 확인해 주세요.');
  const { expenses = DEFAULT_EXPENSES } = plan;
  check(Array.isArray(expenses) && expenses.length <= 100, '부대비용은 최대 100개까지 입력할 수 있습니다.');
  check(expenses.every((expense) => isPlannedExpense(expense)
    && (!expense.paid || expense.amountWon !== null || (expense.id === HOUSING_BOND_EXPENSE_ID && isWonAmount(expense.paidAmountWon)))),
  '부대비용의 이름, 날짜, 금액 및 납부 상태를 확인해 주세요.');
  check(new Set(expenses.map(({ id }) => id)).size === expenses.length, '부대비용 식별자가 중복되었습니다.');
  const { homeItems = DEFAULT_HOME_ITEMS } = plan;
  check(Array.isArray(homeItems) && homeItems.length <= 100, '가구·가전은 최대 100개까지 입력할 수 있습니다.');
  check(homeItems.every((item) => isPlannedExpense(item) && typeof item.category === 'string' && Object.hasOwn(HOME_ITEM_CATEGORIES, item.category)
    && (!item.paid || item.amountWon !== null)), '가구·가전의 이름, 구분, 날짜, 금액 및 구매 상태를 확인해 주세요.');
  check(homeItems.every(({ model = '', quantity = 1, priceSource }) => typeof model === 'string' && model.length <= 100
    && Number.isInteger(quantity) && quantity >= 1 && quantity <= 100
    && (priceSource === undefined || (priceSource && typeof priceSource.name === 'string'
      && priceSource.name.trim().length > 0 && priceSource.name.length <= 50 && isDate(priceSource.date)
      && typeof priceSource.url === 'string' && URL.canParse(priceSource.url) && new URL(priceSource.url).protocol === 'https:'))),
  '가구·가전의 모델, 수량 및 가격 출처를 확인해 주세요.');
  check(new Set(homeItems.map(({ id }) => id)).size === homeItems.length, '가구·가전 품목의 식별자가 중복되었습니다.');
  const { scheduleOrder = [] } = plan;
  check(Array.isArray(scheduleOrder)
    && scheduleOrder.every((key) => typeof key === 'string' && isId(key.replace(/^(?:expense|home):/, '')))
    && new Set(scheduleOrder).size === scheduleOrder.length, '납부 일정의 순서를 확인해 주세요.');
}

function simulateLoans(rates, prepayments) {
  const loans = TRANCHES.map((tranche, index) => {
    const rate = (index === 0 ? rates.initialCofix : rates.renewalCofix) + rates.spread;
    const renewals = [];
    for (let month = 6; addMonths(tranche.date, month) < MOVE_IN; month += 6) {
      renewals.push(addMonths(tranche.date, month));
    }
    return { ...tranche, balance: 0, interest: 0, rate, initialRate: rate, renewals };
  });

  const events = [...new Set([
    ...SNAPSHOT_DATES, ...loans.flatMap(({ renewals }) => renewals), ...prepayments.map(({ date }) => date),
  ])].sort();
  const snapshots = [];
  const allocations = {};
  let previous = events[0];

  for (const date of events) {
    const elapsed = daysBetween(previous, date);
    for (const loan of loans) {
      loan.interest += loan.balance * loan.rate / 100 * elapsed / 365;
      if (loan.date === date) loan.balance = loan.amount;
      if (loan.renewals.includes(date)) loan.rate = rates.renewalCofix + rates.spread;
    }

    for (const payment of prepayments.filter((item) => item.date === date)) {
      const eligible = payment.target === 'auto'
        ? [...loans].sort((a, b) => b.rate - a.rate || a.date.localeCompare(b.date))
        : loans.filter(({ id }) => id === payment.target);
      const available = sum(eligible, ({ balance }) => balance);
      check(payment.amount <= available,
        `${date}에 상환할 수 있는 원금은 ${available.toLocaleString('ko-KR')}만원입니다. 상환일 또는 금액을 조정해 주세요.`);
      let remaining = payment.amount;
      const allocation = [];
      for (const loan of eligible) {
        const used = Math.min(remaining, loan.balance);
        if (used === 0) continue;
        loan.balance -= used;
        remaining -= used;
        allocation.push({ id: loan.id, title: loan.title, amount: used });
      }
      allocations[payment.id] = allocation;
    }

    if (SNAPSHOT_DATES.includes(date)) {
      snapshots.push({
        date,
        principal: sum(loans, ({ balance }) => balance),
        interest: sum(loans, ({ interest }) => interest),
        loans: loans.map((loan) => ({
          interest: loan.date <= date ? loan.interest : null,
          rate: loan.date === date || loan.renewals.includes(date) ? loan.rate : null,
        })),
      });
    }
    previous = date;
  }

  return {
    loans, snapshots, allocations,
    principal: sum(loans, ({ balance }) => balance),
    interest: sum(loans, ({ interest }) => interest),
  };
}

function simulateCash(plan, unpaidExpenses) {
  const assets = sum(plan.assets, ({ amount }) => amount);
  const deposits = [];
  let savingsCount = 0;
  for (let date = plan.savings.firstDate; date <= MOVE_IN; date = addMonths(plan.savings.firstDate, savingsCount)) {
    if (plan.savings.amount > 0) deposits.push({ date, amount: plan.savings.amount });
    savingsCount++;
  }
  const unpaid = [
    ...CONTRACT_PAYMENTS.filter(({ id }) => !plan.paidIds.includes(id)),
    ...unpaidExpenses.filter(({ date }) => date < MOVE_IN),
  ];
  const payments = unpaid.map(({ date, amount }) => ({ date: date < plan.asOf ? plan.asOf : date, amount: -amount }));
  let balanceWon = assets * 10_000;
  let shortfallWon = 0;
  let firstShortfall = null;
  // Same-day savings are available for payments due before closing.
  const ledger = [...deposits, ...payments].sort((a, b) => a.date.localeCompare(b.date));
  for (const { date, amount } of ledger) {
    balanceWon += Math.round(amount * 10_000);
    if (balanceWon < 0) {
      firstShortfall ??= date;
      shortfallWon -= balanceWon;
      balanceWon = 0;
    }
  }
  return {
    assets, savingsCount, firstShortfall, earlyFunding: shortfallWon / 10_000,
    savings: savingsCount * plan.savings.amount,
    cashAtClosing: balanceWon / 10_000,
    contractCash: (sum(unpaid, ({ amount }) => Math.round(amount * 10_000)) - shortfallWon) / 10_000,
  };
}

function makeSliderPlan(plan, existingLoans) {
  const limit = plan.asOf <= LAST_PREPAYMENT_DATE ? existingLoans.principal : 0;
  const amount = Math.min(plan.prepaymentSlider ?? 0, limit);
  // Slider payments follow any legacy automatic allocations on the same day.
  const availableFrom = [plan.asOf, ...plan.prepayments.filter(({ target }) => target === 'auto').map(({ date }) => date)].sort().at(-1);
  const payments = [];
  let remaining = amount;
  let through = 0;
  const tranches = existingLoans.loans.map(({ id, title, date, balance }) => {
    through += balance;
    const paymentAmount = Math.min(remaining, balance);
    if (paymentAmount > 0) {
      payments.push({ id: `slider:${id}`, target: id, title, date: date > availableFrom ? date : availableFrom, amount: paymentAmount });
      remaining -= paymentAmount;
    }
    return { id, title, date, balance, through };
  });
  return { limit, amount, payments, tranches };
}

function calculateRepayment(closingGap, { mortgageAmount, annualRate, years, privateAmount, firstExtra = 0, laterExtra = 0 }) {
  const privateForClosing = Math.min(privateAmount, closingGap);
  const mortgage = closingGap - privateForClosing;
  const bankPrincipal = mortgageAmount ?? mortgage;
  const mortgageMonths = years * 12;
  const monthlyRate = annualRate / 1200;
  const principalWon = bankPrincipal * 10_000;
  const monthLog = Math.log1p(monthlyRate);
  const discount = -Math.expm1(-mortgageMonths * monthLog);
  const regularPayment = principalWon * (monthlyRate === 0 ? 1 / mortgageMonths : monthlyRate / discount);
  const mortgageMonthly = Math.round(regularPayment);
  const privateMonthly = Math.round(privateAmount * 10_000 / PRIVATE_LOAN_MONTHS);
  let balance = principalWon;
  let extraReduction = 0;
  let actualMonths = 0;
  let totalInterest = 0;
  let firstBankMonthly = 0;
  let laterBankMonthly = 0;

  for (let month = 1; month <= mortgageMonths && balance > 0.000001; month++) {
    const extra = (month <= PRIVATE_LOAN_MONTHS ? firstExtra : laterExtra) * 10_000;
    const interest = balance * monthlyRate;
    const due = balance + interest;
    const payment = Math.min(due, regularPayment + extra);
    totalInterest += interest;
    actualMonths = month;
    if (month === 1) firstBankMonthly = Math.round(payment);
    if (month === PRIVATE_LOAN_MONTHS + 1) laterBankMonthly = Math.round(payment);
    if (payment >= due) break;

    // The scheduled balance minus accumulated extra principal avoids drift over long terms.
    const monthsLeft = mortgageMonths - month;
    const scheduledBalanceRatio = monthlyRate === 0 ? monthsLeft / mortgageMonths : -Math.expm1(-monthsLeft * monthLog) / discount;
    extraReduction = extraReduction * (1 + monthlyRate) + extra;
    balance = principalWon * scheduledBalanceRatio - extraReduction;
  }

  return {
    mortgage, bankPrincipal, privateForClosing, mortgageMonths, mortgageMonthly, privateMonthly, actualMonths,
    bankInterest: Math.round(totalInterest),
    firstBankMonthly, laterBankMonthly, monthlyTotal: firstBankMonthly + privateMonthly,
  };
}

export function estimateAcquisitionTax(optionTotal, { vatIncluded, firstHome }) {
  const vatWon = vatIncluded ? Math.round(optionTotal * 10_000 / 11) : 0;
  const taxableWon = (PURCHASE_PRICE + optionTotal) * 10_000 - vatWon;
  // The 84B price is in the standard 600–900 million won bracket with either VAT setting.
  const rate = Math.round((taxableWon / 100_000_000 * 2 / 3 - 3) * 10_000) / 10_000;
  const baseTaxWon = taxableWon * rate / 100;
  const acquisitionWon = Math.round(baseTaxWon);
  const educationWon = Math.round(baseTaxWon * 0.1);
  const reliefWon = firstHome ? Math.min(2_000_000, acquisitionWon) : 0;
  return {
    taxableAmount: taxableWon / 10_000, vat: vatWon / 10_000, rate,
    acquisition: acquisitionWon / 10_000, education: educationWon / 10_000, relief: reliefWon / 10_000,
    total: (acquisitionWon + educationWon - reliefWon) / 10_000,
  };
}

export function estimateHousingBond(taxableAmount, { joint = DEFAULT_BOND_SETTINGS.joint, customerRate = DEFAULT_BOND_SETTINGS.customerRate }) {
  const owners = joint ? 2 : 1;
  const ownerBasis = taxableAmount / owners;
  // For this 84B in Paju, the full price is above 600 million won and half is between 260 and 600 million won.
  const purchaseRate = joint ? 2.1 : 2.6;
  const ownerBond = Math.round(ownerBasis * purchaseRate / 100);
  const faceAmount = ownerBond * owners;
  const customerCostWon = Math.round(faceAmount * 10_000 * customerRate / 100);
  return { ownerBasis, purchaseRate, ownerBond, faceAmount, customerCostWon };
}

export function calculatePlan(plan) {
  validatePlan(plan);
  const baseline = simulateLoans(plan.rates, []);
  const existing = plan.prepayments.length ? simulateLoans(plan.rates, plan.prepayments) : baseline;
  const slider = makeSliderPlan(plan, existing);
  const loan = slider.amount > 0 ? simulateLoans(plan.rates, [...plan.prepayments, ...slider.payments]) : existing;
  const depositCredit = -OPTION_DEPOSIT_CREDIT.amount;
  const options = sum(DIRECT_PAYMENTS.filter(({ category }) => category === 'option'), ({ amount }) => amount) - depositCredit;
  const extension = sum(DIRECT_PAYMENTS.filter(({ id }) => id === 'extension' || id === 'extension-deposit'), ({ amount }) => amount);
  const taxSettings = plan.taxSettings ?? DEFAULT_TAX_SETTINGS;
  const taxEstimate = estimateAcquisitionTax(options, taxSettings);
  const { expenses: planExpenses = DEFAULT_EXPENSES, homeItems: planHomeItems = DEFAULT_HOME_ITEMS, bondSettings = DEFAULT_BOND_SETTINGS } = plan;
  const bondEstimate = estimateHousingBond(taxEstimate.taxableAmount, bondSettings);
  const expenses = planExpenses.map((expense) => {
    const bondCostWon = expense.paid ? expense.paidAmountWon : bondEstimate.customerCostWon;
    const amountWon = expense.amountWon ?? (expense.id === HOUSING_BOND_EXPENSE_ID ? bondCostWon : null);
    return { ...expense, amount: amountWon === null ? null : amountWon / 10_000 };
  });
  const homeItems = planHomeItems.map((item) => ({ ...item, amount: item.amountWon === null ? null : item.amountWon / 10_000 }));
  const unpaidExpenses = expenses.filter(({ paid, amount }) => !paid && amount !== null);
  const cash = simulateCash(plan, unpaidExpenses);
  const paidTax = (taxSettings.paidAmountWon ?? REFERENCE_TAX * 10_000) / 10_000;
  const tax = plan.paidIds.includes('tax') ? paidTax : taxEstimate.total;
  const paymentAmount = (payment) => payment.id === 'tax' ? tax : payment.amount;
  const unpaidClosing = CLOSING_PAYMENTS.filter(({ id }) => !plan.paidIds.includes(id));
  const unpaidOptionPrices = sum(OPTION_PAYMENTS.filter(({ id }) => !plan.paidIds.includes(id)), ({ amount }) => amount);
  // Apply the shared deposit to open option balances first. Any remainder offsets options already marked paid.
  const closingCredit = Math.min(depositCredit, unpaidOptionPrices);
  const paidCredit = depositCredit - closingCredit;
  const optionBalance = unpaidOptionPrices - closingCredit;
  const closingFixed = sum(unpaidClosing, paymentAmount) - closingCredit;
  const expenseReserve = sum(unpaidExpenses.filter(({ date }) => date >= MOVE_IN), ({ amount }) => amount);
  const { paidInterimInterestWon = null } = plan;
  const interestPaid = paidInterimInterestWon !== null;
  const interestPayment = interestPaid ? paidInterimInterestWon / 10_000 : loan.interest;
  const closing = closingFixed + expenseReserve + (interestPaid ? 0 : interestPayment);
  const settlement = closing + loan.principal;
  const closingGap = Math.max(0, settlement - cash.cashAtClosing);
  const { mortgage, ...repayment } = calculateRepayment(closingGap, plan.repayment ?? DEFAULT_REPAYMENT);
  const appliedCash = Math.min(cash.cashAtClosing, settlement);
  const paid = DIRECT_PAYMENTS.filter(({ id }) => plan.paidIds.includes(id));
  const extraExpense = options + tax + interestPayment + sum(expenses, ({ amount }) => amount ?? 0);
  const totalExpense = PURCHASE_PRICE + extraExpense;
  const paidAmount = sum(paid, paymentAmount) + sum(expenses.filter(({ paid }) => paid), ({ amount }) => amount)
    + (interestPaid ? interestPayment : 0) - paidCredit;
  const totalAdditionalFunding = closingGap + cash.earlyFunding;
  const prepaymentTotal = baseline.principal - loan.principal;
  const funded = paidAmount + prepaymentTotal;
  const plannedFunds = cash.contractCash + appliedCash;
  const assetsUsed = Math.min(cash.assets, plannedFunds);

  return {
    ...cash, ...loan, closing, settlement, closingGap, mortgage, repayment, slider, appliedCash, options, extension, optionBalance, tax, taxEstimate, bondEstimate, interestPayment, expenses, homeItems, extraExpense,
    totalExpense, paidAmount, prepaymentTotal, totalAdditionalFunding, funded, plannedFunds, assetsUsed, savingsUsed: plannedFunds - assetsUsed,
    paidPurchase: sum(paid.filter(({ category }) => category === 'purchase'), ({ amount }) => amount),
    paidOptions: sum(paid.filter(({ category }) => category === 'option'), ({ amount }) => amount) - paidCredit,
    baselineInterest: baseline.interest,
    savedInterest: Math.max(0, baseline.interest - loan.interest),
  };
}
