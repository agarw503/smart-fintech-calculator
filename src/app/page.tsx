import Link from 'next/link';

const hubs = [
  {
    href: '/loans',
    title: 'Loans',
    blurb: 'EMI, amortization, mortgage, down payment, and effective APR.',
    modes: ['EMI', 'Amortization', 'Mortgage', 'Down payment', 'APR'],
  },
  {
    href: '/investments',
    title: 'Investments',
    blurb: 'SIP, fixed deposits, compound & simple interest, savings goals, mutual funds.',
    modes: ['SIP', 'Fixed deposit', 'Compound', 'Simple', 'Savings goal', 'Mutual fund'],
  },
  {
    href: '/returns',
    title: 'Returns',
    blurb: 'XIRR, IRR, ROI, and average return (arithmetic mean vs CAGR).',
    modes: ['XIRR', 'IRR', 'ROI', 'Average return'],
  },
];

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Smart Fintech Calculator</h1>
        <p className="max-w-2xl text-slate-500">
          Three calculator hubs, multiple modes each, backed by a shared and
          fully-tested calculation engine. Pick a hub to get started.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {hubs.map((hub) => (
          <Link
            key={hub.href}
            href={hub.href}
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-white"
          >
            <h2 className="text-lg font-semibold">{hub.title}</h2>
            <p className="mt-1 text-sm text-slate-500">{hub.blurb}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {hub.modes.map((mode) => (
                <span
                  key={mode}
                  className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                >
                  {mode}
                </span>
              ))}
            </div>
            <span className="mt-4 inline-block text-sm font-medium text-slate-900 group-hover:underline dark:text-white">
              Open {hub.title} →
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}
