"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, BookOpen, Plus, Users, X } from "lucide-react";

type Course = { id: string; title: string; subject: string; description: string | null; level: string | null; published: boolean; created_at: string };
type Enrollment = { course_id: string };

export default function CoursesPage() {
  const supabase = createClient();
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState("student");
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolled, setEnrolled] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", subject: "Chemistry", level: "SHS 2", description: "", published: true });

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace("/login"); return; }
    setUserId(user.id);
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    setRole(profile?.role ?? "student");
    const [{ data: courseRows, error }, { data: enrollmentRows }] = await Promise.all([
      supabase.from("courses").select("*").order("created_at", { ascending: false }),
      supabase.from("enrollments").select("course_id").eq("student_id", user.id)
    ]);
    if (error) setMessage(error.message);
    setCourses(courseRows ?? []);
    setEnrolled((enrollmentRows as Enrollment[] | null)?.map(x => x.course_id) ?? []);
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);

  async function createCourse(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    const { error } = await supabase.from("courses").insert({ ...form, created_by: userId });
    if (error) setMessage(error.message);
    else { setMessage("Course created successfully."); setShowForm(false); setForm({ title: "", subject: "Chemistry", level: "SHS 2", description: "", published: true }); await load(); }
    setBusy(false);
  }
  async function enroll(courseId: string) {
    setBusy(true); setMessage("");
    const { error } = await supabase.from("enrollments").insert({ course_id: courseId, student_id: userId });
    if (error) setMessage(error.message); else { setMessage("You are now enrolled in this course."); await load(); }
    setBusy(false);
  }
  async function togglePublish(course: Course) {
    const { error } = await supabase.from("courses").update({ published: !course.published }).eq("id", course.id);
    if (error) setMessage(error.message); else await load();
  }

  if (loading) return <main className="loading">Loading courses…</main>;
  const staff = role === "teacher" || role === "admin";
  return <main className="app-shell"><aside className="side"><div className="brand"><span className="brand-mark">A</span><span><b>ace it</b><small>EDU CONSULTS</small></span></div><div className="side-label">LEARNING SPACE</div><a className="nav" href="/">Overview</a><a className="nav active" href="/courses">My courses</a><a className="nav" href="/#live">Live classroom</a><div className="side-bottom"><button className="signout" onClick={() => router.push("/")}><ArrowLeft size={16}/> Back to dashboard</button></div></aside>
    <section className="workspace"><header className="top"><span>Workspace　/　Courses</span><span className="user-email">{role}</span></header><div className="page"><p className="eyebrow">ACE IT LEARNING HUB</p><h1>Courses & programmes</h1><p className="muted">Explore structured learning in Mathematics, Chemistry and STEM.</p>
      {message && <div className="notice">{message}<button onClick={() => setMessage("")}>×</button></div>}
      <section className="section-title"><div><h2>{staff ? "Course catalogue" : "Available courses"}</h2><p>{courses.length} course{courses.length === 1 ? "" : "s"} in the catalogue</p></div>{staff && <button className="primary" onClick={() => setShowForm(true)}><Plus size={16}/> Create course</button>}</section>
      {courses.length === 0 ? <div className="empty"><BookOpen size={28}/><b>No courses available yet</b><span>New courses will appear here when they are added.</span></div> : <div className="course-grid">{courses.map(course => <article className="course-card" key={course.id}><div className="course-art"><BookOpen size={25}/><span>{course.subject}</span></div><div className="course-content"><div className="course-meta"><span>{course.level || "All levels"}</span><span className={course.published ? "status-live" : "status-draft"}>{course.published ? "Published" : "Draft"}</span></div><h3>{course.title}</h3><p>{course.description || "A structured course designed to build understanding and confidence."}</p><div className="course-actions">{staff ? <><button className="secondary" onClick={() => void togglePublish(course)}>{course.published ? "Unpublish" : "Publish course"}</button><a className="primary" href={`/courses/${course.id}`}>Manage lessons</a></> : enrolled.includes(course.id) ? <><span className="enrolled"><Users size={14}/> Enrolled</span><a className="primary" href={`/courses/${course.id}`}>Open course</a></> : <button className="primary" disabled={busy || !course.published} onClick={() => void enroll(course.id)}>{course.published ? "Enrol now" : "Not available"}</button>}</div></div></article>)}</div>}
      <footer>© 2026 Ace It Edu Consults <span>Learn. Practise. Master. Excel.</span></footer>
    </div></section>
    {showForm && <div className="overlay"><form className="modal" onSubmit={createCourse}><button type="button" className="close" onClick={() => setShowForm(false)}><X/></button><p className="eyebrow">COURSE MANAGEMENT</p><h2>Create a course</h2><label>Course title<input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. WASSCE Chemistry Masterclass"/></label><div className="form-grid"><label>Subject<select value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}><option>Chemistry</option><option>Core Mathematics</option><option>Elective Mathematics</option><option>STEM</option><option>Integrated Science</option></select></label><label>Level<select value={form.level} onChange={e => setForm({ ...form, level: e.target.value })}><option>JHS</option><option>SHS 1</option><option>SHS 2</option><option>SHS 3</option><option>All levels</option></select></label></div><label>Description<textarea rows={4} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="What will learners study in this course?"/></label><label className="check-row"><input type="checkbox" checked={form.published} onChange={e => setForm({ ...form, published: e.target.checked })}/> Publish immediately</label><button className="primary full" disabled={busy}>{busy ? "Saving…" : "Create course"}</button></form></div>}
  </main>;
}
