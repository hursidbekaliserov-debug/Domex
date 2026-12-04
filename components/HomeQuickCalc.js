"use client";

import Link from "next/link";
import { useState } from "react";
import { monthlyPayment } from "@/data/banks";

const PRICE_PRESETS = [450_000_000, 750_000_000, 1_200_000_000, 2_000_000_000];
const DOWN_PRESETS = [15, 25, 35, 50];
const YEAR_PRESETS = [5, 10, 15, 20];
const RATE_PRESETS = [18, 21, 24];

/**
 * Interactive quick mortgage estimator shown on the homepage.
 * Reuses monthlyPayment from data/banks to compute annuity payments.
 */
export default function HomeQuickCalc({ labels, locale, ipotekaHref, mlnUnit, currencyUnit }) {
  const [price, setPrice] = useState(750_000_000);
  const [downPct, setDownPct] = useState(25);
  const [years, setYears] = useState(15);
  const [rate, setRate] = useState(21);

  const downAmount = Math.round((price * downPct) / 100);
  const loanAmount = Math.max(0, price - downAmount);
  const monthly = monthlyPayment(loanAmount, rate, years * 12);

  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const nfInt = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const fmtMln = (v) => `${nf.format(v / 1_000_000)} ${mlnUnit}`;

  const chipCls = (active) =>
    `rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
      active ? "bg-cta text-white" : "bg-white/10 text-navy-200 hover:bg-white/20"
    }`;

  return (
    <div className="flex h-full flex-col justify-between gap-6 rounded-3xl bg-navy-950 p-6 text-white sm:p-8">
      <div className="flex flex-col gap-2">
        <span className="self-start rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-navy-200">
          {labels.calcKicker}
        </span>
        <h2 className="font-display text-2xl font-semibold leading-tight">{labels.calcTitle}</h2>
        <p className="text-sm leading-relaxed text-navy-200">{labels.calcSub}</p>
      </div>

      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-sm">
            <label htmlFor="quick-calc-price" className="font-medium text-navy-200">{labels.calcPrice}</label>
            <span className="font-display text-base font-semibold text-white">{fmtMln(price)}</span>
          </div>
          <input
            id="quick-calc-price"
            type="range"
            min={250_000_000}
            max={3_000_000_000}
            step={50_000_000}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            className="w-full accent-cta"
          />
          <div className="flex flex-wrap gap-1.5">
            {PRICE_PRESETS.map((p) => (
              <button key={p} type="button" onClick={() => setPrice(p)} className={chipCls(price === p)}>
                {fmtMln(p)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-navy-200">{labels.calcDown}</span>
            <div className="flex flex-wrap gap-1.5">
              {DOWN_PRESETS.map((pct) => (
                <button key={pct} type="button" onClick={() => setDownPct(pct)} className={chipCls(downPct === pct)}>
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-navy-200">{labels.calcYears}</span>
            <div className="flex flex-wrap gap-1.5">
              {YEAR_PRESETS.map((y) => (
                <button key={y} type="button" onClick={() => setYears(y)} className={chipCls(years === y)}>
                  {labels.yearsLabels[y]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-navy-200">{labels.calcRate}</span>
            <div className="flex flex-wrap gap-1.5">
              {RATE_PRESETS.map((r) => (
                <button key={r} type="button" onClick={() => setRate(r)} className={chipCls(rate === r)}>
                  {r}%
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border border-white/15 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-medium text-navy-200">{labels.calcMonthly}</span>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <strong className="font-display text-2xl font-semibold text-white">
              {nfInt.format(Math.round(monthly / 1000) * 1000)} {currencyUnit}
            </strong>
            <span className="text-xs text-navy-200">{labels.calcPerMonth}</span>
          </div>
          <span className="mt-1 block text-xs text-navy-200">
            {labels.calcLoan}: {fmtMln(loanAmount)}
          </span>
        </div>
        <Link
          href={`${ipotekaHref}?price=${price}`}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-cta px-5 text-sm font-bold text-white transition-colors hover:bg-cta-hover"
        >
          {labels.calcFullBtn}
        </Link>
      </div>
    </div>
  );
}

