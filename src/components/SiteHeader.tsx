import Link from 'next/link';

const hubs = [
  { href: '/loans', label: 'Loans' },
  { href: '/investments', label: 'Investments' },
  { href: '/returns', label: 'Returns' },
];

/** Top navigation shared across all pages. */
export function SiteHeader() {
  return (
    <header className="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <Link href="/" className="text-base font-semibold text-slate-900 dark:text-white">
          Smart<span className="text-slate-400">Calc</span>
        </Link>
        <nav className="flex gap-1">
          {hubs.map((hub) => (
            <Link
              key={hub.href}
              href={hub.href}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {hub.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
