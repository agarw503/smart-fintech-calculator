/**
 * Loan engine: EMI, amortization schedules, mortgage payments, down-payment
 * math, and effective APR. All money values are plain numbers in whatever
 * currency the caller uses; rates are annual percentages (e.g. 8.5 for 8.5%).
 */

import { newtonRaphson } from './newtonRaphson';

export interface AmortizationRow {
  month: number;
  emi: number;
  principal: number;
  interest: number;
  balance: number;
}

export interface MortgageInput {
  homePrice: number;
  downPayment: number;
  annualRate: number;
  tenureYears: number;
  propertyTax?: number; // annual
  insurance?: number; // annual
  hoa?: number; // monthly
  pmi?: number; // monthly
}

export interface MortgageResult {
  loanAmount: number;
  principalAndInterest: number;
  propertyTaxMonthly: number;
  insuranceMonthly: number;
  hoaMonthly: number;
  pmiMonthly: number;
  totalMonthlyPayment: number;
}

/**
 * Equated Monthly Installment.
 *
 * EMI = P · r · (1+r)^n / [ (1+r)^n − 1 ], with r = annualRate / 12 / 100.
 * When the rate is 0 the formula degenerates to a straight-line P / n.
 */
export function calculateEMI(
  principal: number,
  annualRate: number,
  tenureMonths: number,
): number {
  if (tenureMonths <= 0) {
    throw new Error('tenureMonths must be greater than 0');
  }
  const r = annualRate / 12 / 100;
  if (r === 0) {
    return principal / tenureMonths;
  }
  const pow = Math.pow(1 + r, tenureMonths);
  return (principal * r * pow) / (pow - 1);
}

/**
 * Month-by-month amortization schedule. Interest each month is on the
 * outstanding balance; principal is EMI minus that interest. The final row's
 * balance is snapped to exactly 0 to absorb floating-point drift.
 */
export function generateAmortizationSchedule(
  principal: number,
  annualRate: number,
  tenureMonths: number,
): AmortizationRow[] {
  const emi = calculateEMI(principal, annualRate, tenureMonths);
  const r = annualRate / 12 / 100;

  const schedule: AmortizationRow[] = [];
  let balance = principal;

  for (let month = 1; month <= tenureMonths; month++) {
    const interest = balance * r;
    let principalPaid = emi - interest;
    let endingBalance = balance - principalPaid;

    // Last installment: clear whatever tiny residual remains.
    if (month === tenureMonths) {
      principalPaid = balance;
      endingBalance = 0;
    }

    schedule.push({
      month,
      emi: month === tenureMonths ? interest + principalPaid : emi,
      principal: principalPaid,
      interest,
      balance: endingBalance < 0 ? 0 : endingBalance,
    });

    balance = endingBalance;
  }

  return schedule;
}

/**
 * Total monthly mortgage outlay: principal & interest plus escrow-style
 * add-ons. propertyTax and insurance are annual figures (divided by 12); hoa
 * and pmi are already monthly.
 */
export function calculateMortgage(input: MortgageInput): MortgageResult {
  const {
    homePrice,
    downPayment,
    annualRate,
    tenureYears,
    propertyTax = 0,
    insurance = 0,
    hoa = 0,
    pmi = 0,
  } = input;

  const loanAmount = homePrice - downPayment;
  const principalAndInterest = calculateEMI(
    loanAmount,
    annualRate,
    tenureYears * 12,
  );
  const propertyTaxMonthly = propertyTax / 12;
  const insuranceMonthly = insurance / 12;

  return {
    loanAmount,
    principalAndInterest,
    propertyTaxMonthly,
    insuranceMonthly,
    hoaMonthly: hoa,
    pmiMonthly: pmi,
    totalMonthlyPayment:
      principalAndInterest +
      propertyTaxMonthly +
      insuranceMonthly +
      hoa +
      pmi,
  };
}

/**
 * Down payment implied by a target loan amount: homePrice − targetLoanAmount.
 */
export function calculateDownPayment(input: {
  homePrice: number;
  targetLoanAmount: number;
}): { downPayment: number; downPaymentPercent: number; loanAmount: number } {
  const { homePrice, targetLoanAmount } = input;
  const downPayment = homePrice - targetLoanAmount;
  return {
    downPayment,
    downPaymentPercent: homePrice === 0 ? 0 : (downPayment / homePrice) * 100,
    loanAmount: targetLoanAmount,
  };
}

/**
 * Down payment required to hit a target loan-to-value ratio. Defaults to 80%
 * LTV — i.e. 20% down, the usual no-PMI threshold.
 */
export function calculateRequiredDownPayment(input: {
  homePrice: number;
  targetLTVPercent?: number;
}): { downPayment: number; downPaymentPercent: number; loanAmount: number } {
  const { homePrice, targetLTVPercent = 80 } = input;
  const loanAmount = homePrice * (targetLTVPercent / 100);
  const downPayment = homePrice - loanAmount;
  return {
    downPayment,
    downPaymentPercent: 100 - targetLTVPercent,
    loanAmount,
  };
}

/**
 * Effective APR when up-front fees are financed alongside a loan.
 *
 * The borrower receives (loanAmount − fees) in cash but repays EMI computed on
 * the full loanAmount at the stated rate. The APR is the monthly rate that
 * discounts those EMIs back to the true net proceeds, annualised (× 12).
 *
 * Solved with Newton-Raphson on:
 *   g(i) = netProceeds − EMI · [ 1 − (1+i)^-n ] / i
 * With fees = 0 the APR equals the nominal rate exactly.
 */
export function calculateAPR(input: {
  loanAmount: number;
  fees: number;
  annualRate: number;
  tenureMonths: number;
}): { apr: number; converged: boolean } {
  const { loanAmount, fees, annualRate, tenureMonths } = input;
  const emi = calculateEMI(loanAmount, annualRate, tenureMonths);
  const netProceeds = loanAmount - fees;

  // No fees ⇒ APR is exactly the nominal rate; skip the solver.
  if (fees === 0) {
    return { apr: annualRate, converged: true };
  }

  // Present value of the EMI stream at monthly rate i (handles i→0 limit).
  const pv = (i: number): number => {
    if (i === 0) return emi * tenureMonths;
    return (emi * (1 - Math.pow(1 + i, -tenureMonths))) / i;
  };

  const g = (i: number): number => pv(i) - netProceeds;

  const nominalMonthly = annualRate / 12 / 100;
  const { rate, converged } = newtonRaphson(g, {
    initialGuess: nominalMonthly > 0 ? nominalMonthly : 0.01,
  });

  return { apr: rate * 12 * 100, converged };
}
