import { HubClient } from '@/components/HubClient';

export default async function ReturnsPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Returns</h1>
        <p className="mt-1 text-sm text-slate-500">
          XIRR, IRR, ROI, and average return (arithmetic mean vs CAGR).
        </p>
      </div>
      <HubClient hub="returns" initialModeId={mode} />
    </div>
  );
}
