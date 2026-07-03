import { HubClient } from '@/components/HubClient';

export default async function LoansPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Loans</h1>
        <p className="mt-1 text-sm text-slate-500">
          EMI, amortization, mortgage payments, down payment, and effective APR.
        </p>
      </div>
      <HubClient hub="loans" initialModeId={mode} />
    </div>
  );
}
