import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, Search, MessageSquare, GraduationCap, Target } from "lucide-react";
import { Card, Avatar, Badge, Button, Input, SkeletonList, EmptyState, Modal, useToast } from "../../components/ui";
import { PageHeader } from "../../components/app/shared";
import { useAsync } from "../../hooks/useAsync";
import { useAuth } from "../../lib/auth";
import { listMyStudents } from "../../lib/api/profiles";
import { openConversation } from "../../lib/api/messages";
import { friendlyError } from "../../lib/supabase";
import { relative, shortName } from "../../lib/format";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function Students() {
  usePageMeta({ title: "My students — Elevate", noIndex: true });

  const { profile } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const { data: students, loading } = useAsync(() => listMyStudents(profile.id), [profile?.id]);
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState(null);

  const filtered = useMemo(() => {
    const list = students || [];
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter((s) => s.full_name?.toLowerCase().includes(q) || s.lastSubject?.toLowerCase().includes(q));
  }, [students, query]);

  const message = async (student) => {
    try {
      const id = await openConversation({ studentId: student.id, tutorId: profile.id });
      navigate(`/app/messages/${id}`);
    } catch (e) {
      toast.error(friendlyError(e));
    }
  };

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="My students"
        description="Everyone who has booked a session with you, with what they're working towards."
      />

      <div className="relative mb-5 max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search students or subjects"
          className="pl-9"
          aria-label="Search students"
        />
      </div>

      {loading ? (
        <SkeletonList rows={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={query ? "No students match that search" : "No students yet"}
          description={
            query
              ? "Try a different name or subject."
              : "Once someone books a session with you they'll appear here, along with their goals and history."
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {filtered.map((student) => (
            <Card key={student.id} className="flex flex-col gap-4">
              <div className="flex items-start gap-3.5">
                <Avatar name={student.full_name} src={student.avatar_url} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-[15px] truncate">{student.full_name}</p>
                  <p className="text-[12.5px] text-ink-500 truncate">{student.year_group || "Year group not set"}</p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <Badge tone="brand" size="sm">
                      {student.sessionCount} {student.sessionCount === 1 ? "session" : "sessions"}
                    </Badge>
                    {student.completedCount > 0 && (
                      <Badge tone="success" size="sm">
                        {student.completedCount} completed
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-[12.5px] text-ink-500 space-y-1.5">
                {student.target_grades && (
                  <p className="flex gap-2">
                    <Target size={13} className="shrink-0 mt-0.5 text-brand-600" />
                    <span className="truncate">Targeting {student.target_grades}</span>
                  </p>
                )}
                {student.school && (
                  <p className="flex gap-2">
                    <GraduationCap size={13} className="shrink-0 mt-0.5 text-brand-600" />
                    <span className="truncate">{student.school}</span>
                  </p>
                )}
                <p className="text-ink-400">
                  Last session {relative(student.lastSessionAt)} · {student.lastSubject}
                </p>
              </div>

              <div className="flex gap-2 mt-auto">
                <Button size="sm" variant="outline" onClick={() => setDetail(student)}>
                  View details
                </Button>
                <Button size="sm" variant="soft" onClick={() => message(student)}>
                  <MessageSquare size={14} /> Message
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.full_name}
        description={detail ? `${detail.sessionCount} sessions · last one ${relative(detail.lastSessionAt)}` : ""}
        size="md"
      >
        {detail && (
          <dl className="space-y-4">
            {[
              ["Year group", detail.year_group],
              ["School", detail.school],
              ["Target grades", detail.target_grades],
              ["Timezone", detail.timezone],
              ["Guardian email", detail.guardian_email],
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[11px] font-extrabold uppercase tracking-wide text-ink-500 mb-1">{label}</dt>
                  <dd className="text-[13.5px]">{value}</dd>
                </div>
              ))}

            {detail.bio && (
              <div>
                <dt className="text-[11px] font-extrabold uppercase tracking-wide text-ink-500 mb-1">
                  What they're working on
                </dt>
                <dd className="text-[13.5px] leading-relaxed whitespace-pre-wrap">{detail.bio}</dd>
              </div>
            )}

            <p className="text-[11.5px] text-ink-400 border-t border-line pt-4">
              Shown to you because {shortName(detail.full_name)} has booked a session with you. Treat it as
              confidential.
            </p>
          </dl>
        )}
      </Modal>
    </div>
  );
}
