"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, BookOpen, Plus, Users, X, Copy, KeyRound } from "lucide-react";

type Course = { id: string; title: string; subject: string; description: string | null; level: string | null; published: boolean; created_at: string; join_code: string };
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
  const [joinCode, setJoinCode] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", subject: "Chemistry", level: "SHS 2", description: "", published: true });

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace("/login"); return; }
    setUserId(user.id);
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    const currentRole = profile?.role ?? "student";
    setRole(currentRole);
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
    else { setMessage("Class created. Share its join code with learners."); setShowForm(false); setForm({ title: "", subject: "Chemistry", level: "SHS 2", description: "", published: true }); await load(); }
    setBusy(false);
  }

  async function joinClass(e: React.FormEvent) {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    setBusy(true); setMessage("");
    const { data: course, error: lookupError } = await supabase.from("courses").select("id,title").eq("join_code", code).eq("published", true).maybeSingle();
    if (lookupError || !course) {
      setMessage(lookupError?.message ?? "That class code was not found. Check the code with your teacher.");
      setBusy(false); return;
    }
    if (enrolled.includes(course.id)) {
      setMessage("You are already enrolled in this class.");
      setBusy(false); return;
    }
    const { error } = await supabase.from("enrollments").insert({ course_id: course.id, student_id: userId });
    if (error) setMessage(error.code === "23505" ? "You are already enrolled in this class." : error.message);
    else { setMessage("You have joined " + course.title + "."); setJoinCode(""); await load(); }
    setBusy(false);
  }

  async function togglePublish(course: Course) {
    const { error } = await supabase.from("courses").update({ published: !course.published }).eq("id", course.id);
    if (error) setMessage(error.message); else await load();
  }

  function copyCode(code: string) {
    void navigator.clipboard.writeText(code).then(() => setMessage("Class code copied."));
  }

  if (loading) return <main className="loading">Loading courses…</main>;
  const staff = role === "teacher" || role === "admin";
  const visibleCourses = staff ? courses : courses.filter(course => enrolled.includes(course.id));
  return <main className="app-shell"><aside className="side"><div className="brand"><span className="brand-mark">A</span><span><b>ace it</b><small>EDU CONSULTS</small></span></div><div className="side-label">LEARNING SPACE</div><a className="nav" href="/">Overview</a><a className="nav active" href="/courses">My classes</a><a className="nav" href="/#live">Live classroom</a><div className="side-bottom"><button className="signout" onClick={() => router.push("/")}><ArrowLeft size={16}/> Back to dashboard</button></div></aside>
    <section className="workspace"><header className="top"><span>Workspace　/　My classes</span><span className="user-email">{role}</span></header><div className="page"><p className="eyebrow">ACE IT LEARNING HUB</p><h1>{staff ? "Manage classes" : "My classes"}</h1><p className="muted">{staff ? "Create a class and share its code with learners." : "Join a class with the code provided by your teacher, just like Google Classroom."}</p>
      {message && <div className="notice">{message}<button onClick={() => setMessage("")}>×</button></div>}
      {!staff && <form onSubmit={joinClass} className="join-class-panel"><div className="join-class-icon"><KeyRound size={22}/></div><div className="join-class-copy"><h2>Join a class</h2><p>Enter the class code shared by your teacher.</p><div className="join-class-controls"><input aria-label="Class code" required maxLength={12} autoCapitalize="characters" value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} placeholder="Enter class code"/><button className="primary" disabled={busy}>{busy ? "Joining…" : "Join class"}</button></div></div></form>}
      <section className="section-title"><div><h2>{staff ? "Class catalogue" : "Classes you have joined"}</h2><p>{visibleCourses.length} class{visibleCourses.length === 1 ? "" : "es"}</p></div>{staff && <button className="primary" onClick={() => setShowForm(true)}><Plus size={16}/> Create class</button>}</section>
      {visibleCourses.length === 0 ? <div className="empty"><BookOpen size={28}/><b>{staff ? "No classes created yet" : "You have not joined a class yet"}</b><span>{staff ? "Create your first class and share its join code." : "Ask your teacher for a class code, then enter it above."}</span></div> : <div className="course-grid">{visibleCourses.map(course => <article className="course-card" key={course.id}><div className="course-art"><BookOpen size={25}/><span>{course.subject}</span></div><div className="course-content"><div className="course-meta"><span>{course.level || "All levels"}</span><span className={course.published ? "status-live" : "status-draft"}>{course.published ? "Published" : "Draft"}</span></div><h3>{course.title}</h3><p>{course.description || "A structured course designed to build understanding and confidence."}</p>{staff && <div className="class-code-display"><span>CLASS CODE</span><strong>{course.join_code}</strong><button type="button" className="secondary" onClick={() => copyCode(course.join_code)}><Copy size={14}/> Copy</button></div>}<div className="course-actions">{staff ? <><button className="secondary" onClick={() => void togglePublish(course)}>{course.published ? "Unpublish" : "Publish class"}</button><a className="primary" href={`/courses/${course.id}`}>Manage lessons</a></> : <><span className="enrolled"><Users size={14}/> Joined</span><a className="primary" href={`/courses/${course.id}`}>Open class</a></>}</div></div></article>)}</div>}
      <footer>© 2026 Ace It Edu Consults <span>Learn. Practise. Master. Excel.</span></footer>
    </div></section>
    {showForm && <div className="overlay"><form className="modal" onSubmit={createCourse}><button type="button" className="close" onClick={() => setShowForm(false)}><X/></button><p className="eyebrow">CLASS MANAGEMENT</p><h2>Create a class</h2><label>Class name<input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. WASSCE Chemistry Masterclass"/></label><div className="form-grid"><label>Subject<select value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}><option>Chemistry</option><option>Core Mathematics</option><option>Elective Mathematics</option><option>STEM</option><option>Integrated Science</option></select></label><label>Level<select value={form.level} onChange={e => setForm({ ...form, level: e.target.value })}><option>JHS</option><option>SHS 1</option><option>SHS 2</option><option>SHS 3</option><option>All levels</option></select></label></div><label>Description<textarea rows={4} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="What will learners study in this class?"/></label><label className="check-row"><input type="checkbox" checked={form.published} onChange={e => setForm({ ...form, published: e.target.checked })}/> Publish immediately</label><button className="primary full" disabled={busy}>{busy ? "Saving…" : "Create class"}</button></form></div>}
  </main>;
}
