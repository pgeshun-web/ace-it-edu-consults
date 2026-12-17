"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Bell, CalendarDays, Check, ClipboardCheck, ExternalLink, Plus, Video } from "lucide-react";

type Course = { id: string; title: string; subject: string; level: string | null };
type Session = { id: string; title: string; subject: string; class_name: string; starts_at: string; ends_at: string | null; meet_url: string; course_id: string | null };
type Student = { id: string; full_name: string | null };
type Attendance = { id: string; session_id: string; student_id: string; status: string; note: string | null };
type Announcement = { id: string; title: string; body: string; created_at: string; course_id: string | null; courses?: { title: string } | null };

export default function ClassroomPage() {
  const supabase = createClient();
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState("student");
  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [selectedSession, setSelectedSession] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [showSession, setShowSession] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(false);
  const [sessionForm, setSessionForm] = useState({ title: "", subject: "Chemistry", class_name: "SHS 2", course_id: "", starts_at: "", ends_at: "", meet_url: "" });
  const [announcementForm, setAnnouncementForm] = useState({ title: "", body: "", course_id: "" });

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace("/login"); return; }
    setUserId(user.id);
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    const staff = profile?.role === "teacher" || profile?.role === "admin";
    setRole(profile?.role ?? "student");
    const [courseResult, sessionResult, announcementResult] = await Promise.all([
      supabase.from("courses").select("id,title,subject,level").order("title"),
      supabase.from("live_sessions").select("id,title,subject,class_name,starts_at,ends_at,meet_url,course_id").order("starts_at", { ascending: true }),
      supabase.from("announcements").select("id,title,body,created_at,course_id,courses(title)").order("created_at", { ascending: false }).limit(30)
    ]);
    setCourses(courseResult.data ?? []);
    setSessions(sessionResult.data ?? []);
    setAnnouncements((announcementResult.data ?? []) as unknown as Announcement[]);
    if (staff) {
      const { data: profiles } = await supabase.from("profiles").select("id,full_name").eq("role", "student").order("full_name");
      setStudents(profiles ?? []);
    }
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);

  const activeSession = useMemo(() => sessions.find(s => s.id === selectedSession) ?? null, [sessions, selectedSession]);
  async function loadAttendance(sessionId: string) {
    setSelectedSession(sessionId);
    const session = sessions.find(item => item.id === sessionId);
    let roster = students;
    if (session?.course_id) {
      const { data: enrollments, error: enrollmentError } = await supabase.from("enrollments").select("student_id").eq("course_id", session.course_id);
      if (enrollmentError) { setMessage(enrollmentError.message); return; }
      const ids = (enrollments ?? []).map(row => row.student_id);
      const { data: enrolledStudents, error: profileError } = ids.length
        ? await supabase.from("profiles").select("id,full_name").in("id", ids).order("full_name")
        : { data: [], error: null };
      if (profileError) { setMessage(profileError.message); return; }
      roster = enrolledStudents ?? [];
    }
    setStudents(roster);
    const { data, error } = await supabase.from("class_attendance").select("id,session_id,student_id,status,note").eq("session_id", sessionId);
    if (error) setMessage(error.message); else setAttendance(data ?? []);
  }
  async function saveSession(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    const { error } = await supabase.from("live_sessions").insert({ ...sessionForm, course_id: sessionForm.course_id || null, starts_at: new Date(sessionForm.starts_at).toISOString(), ends_at: sessionForm.ends_at ? new Date(sessionForm.ends_at).toISOString() : null, created_by: userId });
    if (error) setMessage(error.message); else { setShowSession(false); setSessionForm({ title: "", subject: "Chemistry", class_name: "SHS 2", course_id: "", starts_at: "", ends_at: "", meet_url: "" }); setMessage("Class session scheduled."); await load(); }
    setBusy(false);
  }
  async function saveAnnouncement(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    const { error } = await supabase.from("announcements").insert({ ...announcementForm, course_id: announcementForm.course_id || null, created_by: userId, published: true });
    if (error) setMessage(error.message); else { setShowAnnouncement(false); setAnnouncementForm({ title: "", body: "", course_id: "" }); setMessage("Announcement published."); await load(); }
    setBusy(false);
  }
  async function mark(studentId: string, status: string) {
    if (!activeSession) return;
    setBusy(true);
    const { error } = await supabase.from("class_attendance").upsert({ session_id: activeSession.id, student_id: studentId, status, marked_by: userId, marked_at: new Date().toISOString() }, { onConflict: "session_id,student_id" });
    if (error) setMessage(error.message); else await loadAttendance(activeSession.id);
    setBusy(false);
  }
  const staff = role === "teacher" || role === "admin";
  if (loading) return <main className="loading">Loading virtual classroom…</main>;
  return <main className="app-shell">
    <aside className="side"><div className="brand"><span className="brand-mark">A</span><span><b>ace it</b><small>EDU CONSULTS</small></span></div><div className="side-label">LEARNING SPACE</div><a className="nav" href="/">Overview</a><a className="nav" href="/courses">My courses</a><a className="nav active" href="/classroom">Virtual classroom</a><a className="nav" href="/assignments">Assignments</a><a className="nav" href="/exams">Examinations</a><a className="nav" href="/analytics">Performance & reports</a><div className="side-bottom"><button className="signout" onClick={() => router.push("/")}><ArrowLeft size={16}/> Back to dashboard</button></div></aside>
    <section className="workspace"><header className="top"><span>Workspace　/　Virtual classroom</span><span className="user-email">{role}</span></header><div className="page classroom-page">
      <p className="eyebrow">CONNECTED LEARNING</p><h1>Virtual classroom</h1><p className="muted">Manage live lessons, class attendance and important announcements.</p>
      {message && <div className="notice">{message}<button onClick={() => setMessage("")}>×</button></div>}
      <div className="classroom-actions">{staff && <><button className="primary" onClick={() => setShowSession(true)}><Plus size={15}/> Schedule class</button><button className="secondary" onClick={() => setShowAnnouncement(true)}><Bell size={15}/> Post announcement</button></>}</div>
      <section className="section-title"><div><h2><CalendarDays size={17}/> Live class schedule</h2><p>Upcoming and previous Google Meet sessions</p></div></section>
      <div className="classroom-session-list">{sessions.length === 0 ? <div className="empty"><Video size={28}/><b>No classes scheduled</b><span>Scheduled live lessons will appear here.</span></div> : sessions.map(s => <article className="session classroom-session" key={s.id}><div className="meet-icon"><Video size={20}/></div><div className="session-main"><span className="tag">{s.class_name} · {s.subject}</span><h3>{s.title}</h3><p>{new Date(s.starts_at).toLocaleString()} {s.course_id ? `· ${courses.find(c => c.id === s.course_id)?.title ?? "Course"}` : ""}</p></div><a className="join" href={s.meet_url} target="_blank" rel="noreferrer">Join class <ExternalLink size={14}/></a>{staff && <button className="secondary attendance-open" onClick={() => void loadAttendance(s.id)}><ClipboardCheck size={14}/> Attendance</button>}</article>)}</div>
      {staff && <section className="attendance-panel"><div className="section-title"><div><h2><ClipboardCheck size={17}/> Attendance register</h2><p>Choose a session to record learner attendance.</p></div></div>{!activeSession ? <div className="empty compact-empty">Select Attendance on a class above to open its register.</div> : <><div className="attendance-heading"><b>{activeSession.title}</b><span>{new Date(activeSession.starts_at).toLocaleString()}</span></div>{students.length === 0 ? <p className="hint">No student profiles found.</p> : <div className="attendance-table">{students.map(student => { const record = attendance.find(a => a.student_id === student.id); return <div className="attendance-row" key={student.id}><span className="attendance-name">{student.full_name || "Student"}</span><span className="attendance-status">{record?.status ?? "Not marked"}</span><div className="attendance-buttons"><button disabled={busy} className={record?.status === "present" ? "attendance-selected" : ""} onClick={() => void mark(student.id, "present")}>Present</button><button disabled={busy} className={record?.status === "late" ? "attendance-selected" : ""} onClick={() => void mark(student.id, "late")}>Late</button><button disabled={busy} className={record?.status === "absent" ? "attendance-selected" : ""} onClick={() => void mark(student.id, "absent")}>Absent</button></div></div>; })}</div>}</>}</section>}
      <section className="announcements-panel"><div className="section-title"><div><h2><Bell size={17}/> Announcements</h2><p>Updates from your teachers and course teams</p></div></div>{announcements.length === 0 ? <div className="empty compact-empty">No announcements have been posted.</div> : <div className="announcement-list">{announcements.map(a => <article className="announcement-card" key={a.id}><div className="announcement-meta">{a.course_id ? courses.find(c => c.id === a.course_id)?.title ?? "Course announcement" : "All learners"} · {new Date(a.created_at).toLocaleDateString()}</div><h3>{a.title}</h3><p>{a.body}</p></article>)}</div>}</section>
      <footer>© 2026 Ace It Edu Consults <span>Learn. Practise. Master. Excel.</span></footer>
    </div></section>
    {showSession && <div className="overlay"><form className="modal" onSubmit={saveSession}><button type="button" className="close" onClick={() => setShowSession(false)}>×</button><p className="eyebrow">LIVE CLASSROOM</p><h2>Schedule a class</h2><label>Class title<input required value={sessionForm.title} onChange={e => setSessionForm({ ...sessionForm, title: e.target.value })}/></label><div className="form-grid"><label>Subject<select value={sessionForm.subject} onChange={e => setSessionForm({ ...sessionForm, subject: e.target.value })}><option>Chemistry</option><option>Core Mathematics</option><option>Elective Mathematics</option><option>Integrated Science</option><option>STEM</option></select></label><label>Class<select value={sessionForm.class_name} onChange={e => setSessionForm({ ...sessionForm, class_name: e.target.value })}><option>JHS</option><option>SHS 1</option><option>SHS 2</option><option>SHS 3</option><option>All learners</option></select></label></div><label>Link to course (optional)<select value={sessionForm.course_id} onChange={e => setSessionForm({ ...sessionForm, course_id: e.target.value })}><option value="">General class</option>{courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label><label>Start date and time<input type="datetime-local" required value={sessionForm.starts_at} onChange={e => setSessionForm({ ...sessionForm, starts_at: e.target.value })}/></label><label>End date and time<input type="datetime-local" value={sessionForm.ends_at} onChange={e => setSessionForm({ ...sessionForm, ends_at: e.target.value })}/></label><label>Google Meet URL<input type="url" required placeholder="https://meet.google.com/xxx-xxxx-xxx" value={sessionForm.meet_url} onChange={e => setSessionForm({ ...sessionForm, meet_url: e.target.value })}/></label><button className="primary full" disabled={busy}>{busy ? "Saving…" : "Publish class"}</button></form></div>}
    {showAnnouncement && <div className="overlay"><form className="modal" onSubmit={saveAnnouncement}><button type="button" className="close" onClick={() => setShowAnnouncement(false)}>×</button><p className="eyebrow">CLASS COMMUNICATION</p><h2>Post an announcement</h2><label>Headline<input required maxLength={120} value={announcementForm.title} onChange={e => setAnnouncementForm({ ...announcementForm, title: e.target.value })}/></label><label>Message<textarea required rows={5} value={announcementForm.body} onChange={e => setAnnouncementForm({ ...announcementForm, body: e.target.value })}/></label><label>Audience<select value={announcementForm.course_id} onChange={e => setAnnouncementForm({ ...announcementForm, course_id: e.target.value })}><option value="">All learners</option>{courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label><button className="primary full" disabled={busy}>{busy ? "Publishing…" : "Publish announcement"}</button></form></div>}
  </main>;
}
