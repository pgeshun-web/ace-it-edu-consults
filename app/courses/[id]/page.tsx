"use client";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, BookOpen, FileText, Film, Plus, Download, Pencil, Trash2, X } from "lucide-react";

type Course = { id: string; title: string; subject: string; level: string | null; description: string | null };
type Lesson = { id: string; course_id: string; title: string; topic: string | null; content: string | null; notes_url: string | null; video_url: string | null; resource_url: string | null; resource_name: string | null; position: number; published: boolean };
const emptyForm = { title: "", topic: "", content: "", video_url: "", published: true };

export default function CourseLessonsPage() {
  const params = useParams<{ id: string }>();
  const courseId = params.id;
  const supabase = createClient();
  const router = useRouter();
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [role, setRole] = useState("student");
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Lesson | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [form, setForm] = useState(emptyForm);

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace("/login"); return; }
    setUserId(user.id);
    const [{ data: profile }, { data: courseRow, error: courseError }, { data: lessonRows, error: lessonError }] = await Promise.all([
      supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
      supabase.from("courses").select("id,title,subject,level,description").eq("id", courseId).maybeSingle(),
      supabase.from("lessons").select("*").eq("course_id", courseId).order("position", { ascending: true })
    ]);
    setRole(profile?.role ?? "student");
    if (courseError || lessonError) setMessage(courseError?.message ?? lessonError?.message ?? "Unable to load course.");
    setCourse(courseRow);
    setLessons(lessonRows ?? []);
    setLoading(false);
  }
  useEffect(() => { void load(); }, [courseId]);

  function openCreate() { setEditing(null); setForm(emptyForm); setSelectedFile(null); setShowForm(true); }
  function openEdit(lesson: Lesson) {
    setEditing(lesson);
    setForm({ title: lesson.title, topic: lesson.topic ?? "", content: lesson.content ?? "", video_url: lesson.video_url ?? "", published: lesson.published });
    setSelectedFile(null); setShowForm(true);
  }
  async function saveLesson(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage("");
    let resourceUrl = editing?.resource_url ?? null;
    let resourceName = editing?.resource_name ?? null;
    if (selectedFile) {
      const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const path = `${courseId}/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from("learning-resources").upload(path, selectedFile, { upsert: false });
      if (uploadError) { setMessage(`Resource upload failed: ${uploadError.message}`); setBusy(false); return; }
      const { data } = supabase.storage.from("learning-resources").getPublicUrl(path);
      resourceUrl = data.publicUrl; resourceName = selectedFile.name;
    }
    const payload = { course_id: courseId, title: form.title.trim(), topic: form.topic.trim() || null, content: form.content.trim() || null, video_url: form.video_url.trim() || null, resource_url: resourceUrl, resource_name: resourceName, published: form.published, position: editing?.position ?? lessons.length };
    const result = editing
      ? await supabase.from("lessons").update(payload).eq("id", editing.id)
      : await supabase.from("lessons").insert(payload);
    if (result.error) setMessage(result.error.message);
    else { setMessage(editing ? "Lesson updated." : "Lesson created."); setShowForm(false); setEditing(null); setSelectedFile(null); await load(); }
    setBusy(false);
  }
  async function togglePublish(lesson: Lesson) {
    const { error } = await supabase.from("lessons").update({ published: !lesson.published }).eq("id", lesson.id);
    if (error) setMessage(error.message); else await load();
  }
  async function deleteLesson(lesson: Lesson) {
    if (!window.confirm(`Delete “${lesson.title}”? This cannot be undone.`)) return;
    const { error } = await supabase.from("lessons").delete().eq("id", lesson.id);
    if (error) setMessage(error.message); else { setMessage("Lesson deleted."); await load(); }
  }

  if (loading) return <main className="loading">Loading lessons…</main>;
  if (!course) return <main className="loading">Course not found or you do not have access. <a href="/courses">Return to courses</a></main>;
  const staff = role === "teacher" || role === "admin";
  const visibleLessons = staff ? lessons : lessons.filter(x => x.published);
  return <main className="app-shell">
    <aside className="side"><div className="brand"><span className="brand-mark">A</span><span><b>ace it</b><small>EDU CONSULTS</small></span></div><div className="side-label">LEARNING SPACE</div><a className="nav" href="/">Overview</a><a className="nav active" href="/courses">My courses</a><a className="nav" href="/assignments">Assignments</a><a className="nav" href="/#live">Live classroom</a><div className="side-bottom"><button className="signout" onClick={() => router.push("/courses")}><ArrowLeft size={16}/> Back to courses</button></div></aside>
    <section className="workspace"><header className="top"><span>Workspace　/　<a href="/courses">Courses</a>　/　Lessons</span><span className="user-email">{role}</span></header>
      <div className="page"><p className="eyebrow">{course.subject.toUpperCase()} · {course.level ?? "ALL LEVELS"}</p><h1>{course.title}</h1><p className="muted">{course.description || "Work through the lessons and learning resources in this course."}</p>
        {message && <div className="notice">{message}<button onClick={() => setMessage("")}>×</button></div>}
        <section className="section-title"><div><h2>Lessons & resources</h2><p>{visibleLessons.length} lesson{visibleLessons.length === 1 ? "" : "s"} available</p></div><div className="course-actions"><a className="secondary" href="/assignments">Assignments & grades</a>{staff && <button className="primary" onClick={openCreate}><Plus size={16}/> Add lesson</button>}</div></section>
        {visibleLessons.length === 0 ? <div className="empty"><BookOpen size={28}/><b>No lessons published yet</b><span>{staff ? "Add the first lesson to start building this course." : "Your teacher will add learning materials here."}</span></div> : <div className="lesson-list">{visibleLessons.map((lesson, index) => <article className="lesson-card" key={lesson.id}><div className="lesson-number">{String(index + 1).padStart(2, "0")}</div><div className="lesson-main"><div className="lesson-kicker">{lesson.topic || `LESSON ${index + 1}`}</div><h3>{lesson.title}</h3>{lesson.content && <p className="lesson-description">{lesson.content}</p>}<div className="resource-links">{lesson.resource_url && <a href={lesson.resource_url} target="_blank" rel="noreferrer"><Download size={14}/>{lesson.resource_name || "Download resource"}</a>}{lesson.video_url && <a href={lesson.video_url} target="_blank" rel="noreferrer"><Film size={14}/>Watch lesson video</a>}</div></div><div className="lesson-controls">{staff ? <><span className={lesson.published ? "status-live" : "status-draft"}>{lesson.published ? "Published" : "Draft"}</span><button className="icon-button" title="Edit lesson" onClick={() => openEdit(lesson)}><Pencil size={15}/></button><button className="icon-button danger" title="Delete lesson" onClick={() => void deleteLesson(lesson)}><Trash2 size={15}/></button><button className="secondary" onClick={() => void togglePublish(lesson)}>{lesson.published ? "Unpublish" : "Publish"}</button></> : <span className="lesson-ready"><FileText size={14}/> Learning material</span>}</div></article>)}</div>}
        <footer>© 2026 Ace It Edu Consults <span>Learn. Practise. Master. Excel.</span></footer>
      </div>
    </section>
    {showForm && <div className="overlay"><form className="modal lesson-modal" onSubmit={saveLesson}><button type="button" className="close" onClick={() => setShowForm(false)}><X/></button><p className="eyebrow">LESSON MANAGEMENT</p><h2>{editing ? "Edit lesson" : "Add a lesson"}</h2>
      <label>Lesson title<input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Introduction to chemical bonding"/></label>
      <label>Topic or module<input value={form.topic} onChange={e => setForm({ ...form, topic: e.target.value })} placeholder="e.g. Atomic structure"/></label>
      <label>Lesson notes / description<textarea rows={5} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} placeholder="Write lesson notes, learning objectives or instructions…"/></label>
      <label>Video lesson URL<input type="url" value={form.video_url} onChange={e => setForm({ ...form, video_url: e.target.value })} placeholder="https://…"/></label>
      <label>Upload learning resource<input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.webp,.mp4" onChange={(e: ChangeEvent<HTMLInputElement>) => setSelectedFile(e.target.files?.[0] ?? null)}/></label>
      <p className="file-hint">PDF, Word, PowerPoint, Excel, images or MP4 · Maximum 20 MB{editing?.resource_name && !selectedFile ? ` · Current file: ${editing.resource_name}` : ""}</p>
      <label className="check-row"><input type="checkbox" checked={form.published} onChange={e => setForm({ ...form, published: e.target.checked })}/> Publish lesson immediately</label>
      <button className="primary full" disabled={busy}>{busy ? "Saving lesson…" : editing ? "Save changes" : "Create lesson"}</button>
    </form></div>}
  </main>;
}
