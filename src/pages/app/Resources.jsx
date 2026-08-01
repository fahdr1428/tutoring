import { useMemo, useState } from "react";
import { FolderOpen, Plus, ExternalLink, Trash2, Search, FileText, Video, Link2, NotebookPen } from "lucide-react";
import {
  Button,
  Card,
  Modal,
  Field,
  Input,
  Textarea,
  Select,
  Badge,
  Avatar,
  SkeletonList,
  EmptyState,
  useToast,
} from "../../components/ui";
import { PageHeader } from "../../components/app/shared";
import { useAsync } from "../../hooks/useAsync";
import { useAuth } from "../../lib/auth";
import { listResources, addResource, deleteResource } from "../../lib/api/engagement";
import { listMyStudents } from "../../lib/api/profiles";
import { friendlyError } from "../../lib/supabase";
import { relative } from "../../lib/format";
import { usePageMeta } from "../../hooks/usePageMeta";
import { SUBJECTS } from "../../lib/content";

const KIND_ICONS = { pdf: FileText, worksheet: NotebookPen, video: Video, notes: NotebookPen, link: Link2 };

export default function Resources() {
  usePageMeta({ title: "Resources — Elevate", noIndex: true });

  const { profile, isTutor } = useAuth();
  const toast = useToast();

  const { data: resources, loading, reload } = useAsync(listResources, []);
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);

  const filtered = useMemo(() => {
    const list = resources || [];
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter(
      (r) =>
        r.title?.toLowerCase().includes(q) ||
        r.subject?.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q),
    );
  }, [resources, query]);

  const remove = async (id) => {
    try {
      await deleteResource(id);
      toast.success("Removed.");
      reload();
    } catch (e) {
      toast.error(friendlyError(e));
    }
  };

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Resources"
        description={
          isTutor
            ? "Worksheets, past papers and notes you've shared. Leave the student blank to share with everyone you teach."
            : "Everything your tutor has shared with you, in one place."
        }
        actions={
          isTutor && (
            <Button onClick={() => setAddOpen(true)}>
              <Plus size={16} /> Share a resource
            </Button>
          )
        }
      />

      {(resources || []).length > 0 && (
        <div className="relative mb-5 max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search resources"
            className="pl-9"
            aria-label="Search resources"
          />
        </div>
      )}

      {loading ? (
        <SkeletonList rows={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title={query ? "Nothing matches that search" : "No resources yet"}
          description={
            isTutor
              ? "Share a link to a worksheet, past paper or video and it'll appear in your students' dashboards."
              : "When your tutor shares a worksheet or set of notes, it'll appear here."
          }
          action={
            isTutor &&
            !query && (
              <Button variant="soft" onClick={() => setAddOpen(true)}>
                Share your first resource
              </Button>
            )
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {filtered.map((r) => {
            const Icon = KIND_ICONS[r.kind] || Link2;
            return (
              <Card key={r.id} className="flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <span className="size-10 shrink-0 rounded-[var(--radius-md)] bg-brand-50 text-brand-600 grid place-items-center">
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[14px] leading-snug">{r.title}</p>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      {r.subject && (
                        <Badge tone="neutral" size="sm">
                          {r.subject}
                        </Badge>
                      )}
                      <span className="text-[11.5px] text-ink-400">{relative(r.created_at)}</span>
                    </div>
                  </div>
                  {isTutor && r.tutor_id === profile?.id && (
                    <button
                      onClick={() => remove(r.id)}
                      aria-label="Remove resource"
                      className="text-ink-300 hover:text-danger p-1 shrink-0"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>

                {r.description && <p className="text-[12.5px] text-ink-500 leading-relaxed">{r.description}</p>}

                <div className="flex items-center justify-between gap-3 mt-auto pt-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar name={r.tutor?.full_name} src={r.tutor?.avatar_url} size="xs" />
                    <span className="text-[11.5px] text-ink-500 truncate">{r.tutor?.full_name}</span>
                  </div>
                  <Button href={r.url} target="_blank" rel="noreferrer" size="xs" variant="soft">
                    Open <ExternalLink size={12} />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {isTutor && (
        <AddResourceModal
          open={addOpen}
          onClose={() => setAddOpen(false)}
          tutorId={profile?.id}
          onAdded={() => {
            setAddOpen(false);
            reload();
          }}
        />
      )}
    </div>
  );
}

function AddResourceModal({ open, onClose, tutorId, onAdded }) {
  const toast = useToast();
  const { data: students } = useAsync(() => (tutorId ? listMyStudents(tutorId) : []), [tutorId]);
  const [form, setForm] = useState({ title: "", url: "", description: "", kind: "link", subject: "", studentId: "" });
  const [busy, setBusy] = useState(false);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!/^https?:\/\//i.test(form.url)) return toast.error("Please paste a full link starting with https://");

    setBusy(true);
    try {
      await addResource({
        tutorId,
        studentId: form.studentId || null,
        title: form.title,
        description: form.description,
        url: form.url,
        kind: form.kind,
        subject: form.subject,
      });
      toast.success("Shared. Your student can see it now.");
      setForm({ title: "", url: "", description: "", kind: "link", subject: "", studentId: "" });
      onAdded();
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share a resource"
      description="Paste a link to a Drive file, past paper or video."
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy} disabled={!form.title || !form.url}>
            Share
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Title" required>
          {(props) => (
            <Input {...props} value={form.title} onChange={update("title")} required placeholder="Integration by parts — practice set" />
          )}
        </Field>
        <Field label="Link" required hint="Make sure sharing permissions allow your student to open it.">
          {(props) => (
            <Input {...props} type="url" value={form.url} onChange={update("url")} required placeholder="https://drive.google.com/…" />
          )}
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Type">
            {(props) => (
              <Select {...props} value={form.kind} onChange={update("kind")}>
                <option value="link">Link</option>
                <option value="worksheet">Worksheet</option>
                <option value="pdf">PDF / past paper</option>
                <option value="notes">Notes</option>
                <option value="video">Video</option>
              </Select>
            )}
          </Field>
          <Field label="Subject">
            {(props) => (
              <Select {...props} value={form.subject} onChange={update("subject")}>
                <option value="">Any</option>
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <Field label="Share with" hint="Leave as 'All my students' to make it available to everyone you teach.">
          {(props) => (
            <Select {...props} value={form.studentId} onChange={update("studentId")}>
              <option value="">All my students</option>
              {(students || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Description">
          {(props) => (
            <Textarea
              {...props}
              rows={3}
              value={form.description}
              onChange={update("description")}
              placeholder="Do questions 1–8 before Thursday."
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}
