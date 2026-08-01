import { useState } from "react";
import { Plus, Trash2, CalendarOff, Clock, Info } from "lucide-react";
import { Button, Card, Field, Select, Input, Alert, Badge, Spinner, useToast } from "../../components/ui";
import { PageHeader } from "../../components/app/shared";
import { useAsync } from "../../hooks/useAsync";
import { useAuth } from "../../lib/auth";
import {
  listAvailability,
  addAvailabilityRule,
  deleteAvailabilityRule,
  listTimeOff,
  addTimeOff,
  removeTimeOff,
} from "../../lib/api/bookings";
import { friendlyError } from "../../lib/supabase";
import { WEEKDAYS, prettyTime, longDate } from "../../lib/format";
import { usePageMeta } from "../../hooks/usePageMeta";

const HOURS = Array.from({ length: 33 }, (_, i) => {
  const minutes = 7 * 60 + i * 30; // 07:00 → 23:00 in half hours
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return `${h}:${m}`;
});

export default function Availability() {
  usePageMeta({ title: "Availability — Elevate", noIndex: true });

  const { profile } = useAuth();
  const toast = useToast();

  const { data: rules, loading, reload } = useAsync(() => listAvailability(profile.id), [profile?.id]);
  const { data: timeOff, reload: reloadTimeOff } = useAsync(() => listTimeOff(profile.id), [profile?.id]);

  const [draft, setDraft] = useState({ weekday: "1", start: "16:00", end: "21:00" });
  const [adding, setAdding] = useState(false);
  const [dayOff, setDayOff] = useState({ date: "", reason: "" });

  const addRule = async (e) => {
    e.preventDefault();
    if (draft.end <= draft.start) return toast.error("The end time needs to be after the start time.");
    setAdding(true);
    try {
      await addAvailabilityRule({
        tutorId: profile.id,
        weekday: Number(draft.weekday),
        startTime: draft.start,
        endTime: draft.end,
      });
      toast.success("Added. Students can book in that window straight away.");
      reload();
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setAdding(false);
    }
  };

  const removeRule = async (id) => {
    try {
      await deleteAvailabilityRule(id);
      reload();
    } catch (err) {
      toast.error(friendlyError(err));
    }
  };

  const blockDay = async (e) => {
    e.preventDefault();
    if (!dayOff.date) return;
    try {
      await addTimeOff({ tutorId: profile.id, date: dayOff.date, reason: dayOff.reason });
      setDayOff({ date: "", reason: "" });
      toast.success("Blocked out. Nobody can book that day.");
      reloadTimeOff();
    } catch (err) {
      toast.error(friendlyError(err));
    }
  };

  const byDay = WEEKDAYS.map((name, index) => ({
    name,
    index,
    rules: (rules || []).filter((r) => r.weekday === index),
  }));

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Your availability"
        description="Set the hours you're happy to teach. Students only ever see slots that are genuinely free — booked time and days off are removed automatically."
      />

      <Alert tone="info" className="mb-6">
        <span className="inline-flex items-start gap-2">
          <Info size={14} className="shrink-0 mt-0.5" />
          Times are in <strong>{profile?.timezone || "Europe/London"}</strong>, your timezone from Settings. Students in
          other timezones see the equivalent time where they are, and daylight saving is handled for you.
        </span>
      </Alert>

      <Card className="mb-6">
        <h2 className="font-display text-lg font-extrabold tracking-tight mb-4">Weekly hours</h2>

        {loading ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : (
          <div className="space-y-2 mb-6">
            {byDay.map((day) => (
              <div
                key={day.name}
                className="flex items-center gap-4 py-2.5 border-b border-line last:border-0"
              >
                <span className="w-24 text-[13px] font-bold shrink-0">{day.name}</span>
                <div className="flex-1 flex flex-wrap gap-2">
                  {day.rules.length === 0 ? (
                    <span className="text-[12.5px] text-ink-400">Not available</span>
                  ) : (
                    day.rules.map((rule) => (
                      <Badge key={rule.id} tone="brand" className="gap-2 pr-1.5">
                        <Clock size={11} />
                        {prettyTime(rule.start_time)} – {prettyTime(rule.end_time)}
                        <button
                          onClick={() => removeRule(rule.id)}
                          aria-label="Remove this window"
                          className="ml-0.5 hover:text-danger"
                        >
                          <Trash2 size={11} />
                        </button>
                      </Badge>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={addRule} className="grid sm:grid-cols-[1fr_1fr_1fr_auto] gap-3 items-end pt-4 border-t border-line">
          <Field label="Day">
            {(props) => (
              <Select {...props} value={draft.weekday} onChange={(e) => setDraft({ ...draft, weekday: e.target.value })}>
                {WEEKDAYS.map((name, i) => (
                  <option key={name} value={i}>
                    {name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="From">
            {(props) => (
              <Select {...props} value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })}>
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {prettyTime(h)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Until">
            {(props) => (
              <Select {...props} value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })}>
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {prettyTime(h)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Button type="submit" loading={adding}>
            <Plus size={16} /> Add
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="font-display text-lg font-extrabold tracking-tight mb-2">Time off</h2>
        <p className="text-[13px] text-ink-500 mb-5 leading-relaxed">
          Block out holidays, exams or anything else. A blocked day overrides your weekly hours entirely.
        </p>

        {(timeOff || []).length > 0 && (
          <div className="space-y-2 mb-5">
            {timeOff.map((row) => (
              <div key={row.id} className="flex items-center gap-3 p-3 bg-ink-50 rounded-[var(--radius-md)]">
                <CalendarOff size={16} className="text-ink-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-bold">{longDate(row.exception_date)}</p>
                  {row.reason && <p className="text-[12px] text-ink-500 truncate">{row.reason}</p>}
                </div>
                <button
                  onClick={async () => {
                    await removeTimeOff(row.id);
                    reloadTimeOff();
                  }}
                  aria-label="Remove"
                  className="text-ink-400 hover:text-danger p-1"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={blockDay} className="grid sm:grid-cols-[1fr_1.4fr_auto] gap-3 items-end">
          <Field label="Date">
            {(props) => (
              <Input
                {...props}
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={dayOff.date}
                onChange={(e) => setDayOff({ ...dayOff, date: e.target.value })}
              />
            )}
          </Field>
          <Field label="Reason (optional)">
            {(props) => (
              <Input
                {...props}
                value={dayOff.reason}
                onChange={(e) => setDayOff({ ...dayOff, reason: e.target.value })}
                placeholder="Half term"
              />
            )}
          </Field>
          <Button type="submit" variant="outline" disabled={!dayOff.date}>
            Block day
          </Button>
        </form>
      </Card>
    </div>
  );
}
