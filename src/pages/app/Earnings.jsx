import { useMemo, useState } from "react";
import { Wallet, TrendingUp, Clock, Users, Info } from "lucide-react";
import { Card, SegmentedControl, Alert, SkeletonList, EmptyState, Badge } from "../../components/ui";
import { PageHeader, StatTile } from "../../components/app/shared";
import { useAsync } from "../../hooks/useAsync";
import { listMyBookings } from "../../lib/api/bookings";
import { money, longDate, duration } from "../../lib/format";
import { usePageMeta } from "../../hooks/usePageMeta";

const RANGES = [
  { id: "month", label: "This month" },
  { id: "quarter", label: "Last 3 months" },
  { id: "all", label: "All time" },
];

export default function Earnings() {
  usePageMeta({ title: "Earnings — Elevate", noIndex: true });

  const { data: bookings, loading } = useAsync(() => listMyBookings(), []);
  const [range, setRange] = useState("month");

  const { completed, total, hours, students, byMonth } = useMemo(() => {
    const since = new Date();
    if (range === "month") since.setDate(1), since.setHours(0, 0, 0, 0);
    else if (range === "quarter") since.setMonth(since.getMonth() - 3);
    else since.setFullYear(2000);

    const rows = (bookings || [])
      .filter((b) => b.status === "completed" && new Date(b.starts_at) >= since)
      .sort((a, b) => new Date(b.starts_at) - new Date(a.starts_at));

    const months = new Map();
    for (const b of rows) {
      const key = new Date(b.starts_at).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
      months.set(key, (months.get(key) || 0) + (b.price_pence || 0));
    }

    return {
      completed: rows,
      total: rows.reduce((sum, b) => sum + (b.price_pence || 0), 0),
      hours: rows.reduce((sum, b) => sum + (b.duration_minutes || 60), 0) / 60,
      students: new Set(rows.map((b) => b.student_id)).size,
      byMonth: [...months.entries()].reverse(),
    };
  }, [bookings, range]);

  const peak = Math.max(1, ...byMonth.map(([, value]) => value));

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Earnings"
        description="What you've taught and what it's worth, based on completed sessions."
        actions={<SegmentedControl options={RANGES} value={range} onChange={setRange} />}
      />

      <Alert tone="info" className="mb-6">
        <span className="inline-flex items-start gap-2">
          <Info size={14} className="shrink-0 mt-0.5" />
          These figures come from completed sessions at your listed hourly rate. They're a record of teaching delivered,
          not a payout statement — Elevate pays out separately.
        </span>
      </Alert>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatTile icon={Wallet} label="Total earned" value={money(total)} tone="success" />
        <StatTile icon={Clock} label="Hours taught" value={duration(hours * 60)} />
        <StatTile icon={TrendingUp} label="Sessions" value={completed.length} tone="neutral" />
        <StatTile icon={Users} label="Students" value={students} tone="neutral" />
      </div>

      {byMonth.length > 1 && (
        <Card className="mb-6">
          <h2 className="font-display text-lg font-extrabold tracking-tight mb-5">By month</h2>
          <div className="space-y-3">
            {byMonth.map(([label, value]) => (
              <div key={label} className="flex items-center gap-4">
                <span className="w-20 text-[12px] font-semibold text-ink-500 shrink-0">{label}</span>
                <div className="flex-1 h-7 bg-ink-100 rounded-md overflow-hidden">
                  <div
                    className="h-full bg-brand-600 rounded-md transition-all duration-700"
                    style={{ width: `${Math.max(4, (value / peak) * 100)}%` }}
                  />
                </div>
                <span className="w-20 text-right text-[13px] font-display font-extrabold shrink-0">{money(value)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <h2 className="font-display text-lg font-extrabold tracking-tight mb-4">Completed sessions</h2>

      {loading ? (
        <SkeletonList rows={3} />
      ) : completed.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Nothing completed in this period"
          description="Sessions count here once they're marked complete after the lesson."
        />
      ) : (
        <Card padded={false} className="divide-y divide-line overflow-hidden">
          {completed.map((b) => (
            <div key={b.id} className="flex items-center gap-4 p-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-[13.5px] font-bold">{b.subject}</p>
                  {b.level && (
                    <Badge tone="neutral" size="sm">
                      {b.level}
                    </Badge>
                  )}
                </div>
                <p className="text-[12px] text-ink-500 mt-0.5 truncate">
                  {b.student?.full_name} · {longDate(b.starts_at)} · {duration(b.duration_minutes)}
                </p>
              </div>
              <span className="font-display font-extrabold text-[15px] shrink-0">{money(b.price_pence)}</span>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
