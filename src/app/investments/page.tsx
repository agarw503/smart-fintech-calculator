import { HubClient } from '@/components/HubClient';

export default async function InvestmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Investments</h1>
        <p className="mt-1 text-sm text-slate-500">
          SIP, fixed deposits, compound and simple interest, savings goals, and mutual funds.
        </p>
      </div>
      <HubClient hub="investments" initialModeId={mode} />
    </div>
  );
}
