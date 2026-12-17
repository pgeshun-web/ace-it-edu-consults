"use client";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, ClipboardList, Plus, CalendarDays, BookOpen, X } from "lucide-react";

type Course = { id: string; title: string; subject: string };
type Assignment = { id: string; course_id: string; title: string; instructions: string | null; due_at: string | null; max_score: number; published: boolean; created_at: string };

export default function AssignmentsPage() {
  const supabase = createClient(); const router = useRouter();
  const [role,setRole] = useState("student"); const [userId,setUserId] = useState("");
  const [courses,setCourses] = useState<Course[]>([]); const [assignments,setAssignments] = useState<Assignment[]>([]);
  const [loading,setLoading] = useState(true); const [busy,setBusy] = useState(false); const [message,setMessage] = useState(""); const [showForm,setShowForm] = useState(false);
  const [form,setForm] = useState({course_id:"",title:"",instructions:"",due_at:"",max_score:"100",published:true});
  async function load() {
    const {data:{user}} = await supabase.auth.getUser(); if(!user){router.replace("/login");return;} setUserId(user.id);
    const [{data:profile},{data:courseRows},{data:assignmentRows,error}] = await Promise.all([
      supabase.from("profiles").select("role").eq("id",user.id).maybeSingle(),
      supabase.from("courses").select("id,title,subject").order("title"),
      supabase.from("assignments").select("*").order("due_at",{ascending:true,nullsFirst:false}).order("created_at",{ascending:false})
    ]);
    setRole(profile?.role??"student"); setCourses(courseRows??[]); setAssignments(assignmentRows??[]); if(error)setMessage(error.message); setLoading(false);
  }
  useEffect(()=>{void load();},[]);
  async function createAssignment(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setMessage("");
    const {error}=await supabase.from("assignments").insert({course_id:form.course_id,title:form.title.trim(),instructions:form.instructions.trim()||null,due_at:form.due_at?new Date(form.due_at).toISOString():null,max_score:Number(form.max_score),published:form.published,created_by:userId});
    if(error)setMessage(error.message);else{setMessage("Assignment created.");setShowForm(false);setForm({course_id:"",title:"",instructions:"",due_at:"",max_score:"100",published:true});await load();} setBusy(false);
  }
  async function togglePublish(a:Assignment){const {error}=await supabase.from("assignments").update({published:!a.published}).eq("id",a.id);if(error)setMessage(error.message);else await load();}
  if(loading)return <main className="loading">Loading assessment centre…</main>;
  const staff=role==="teacher"||role==="admin";
  return <main className="app-shell"><aside className="side"><div className="brand"><span className="brand-mark">A</span><span><b>ace it</b><small>EDU CONSULTS</small></span></div><div className="side-label">LEARNING SPACE</div><a className="nav" href="/">Overview</a><a className="nav" href="/courses">My courses</a><a className="nav active" href="/assignments">Assignments</a><div className="side-bottom"><button className="signout" onClick={()=>router.push("/")}><ArrowLeft size={16}/> Back to dashboard</button></div></aside>
    <section className="workspace"><header className="top"><span>Workspace　/　Assessment Centre</span><span className="user-email">{role}</span></header><div className="page"><p className="eyebrow">ACE IT ASSESSMENT CENTRE</p><h1>Assignments & assessment</h1><p className="muted">Set tasks, submit your work, and review scores and teacher feedback.</p>
      {message&&<div className="notice">{message}<button onClick={()=>setMessage("")}>×</button></div>}
      <section className="section-title"><div><h2>{staff?"Manage assignments":"Your assignments"}</h2><p>{assignments.length} assignment{assignments.length===1?"":"s"} available</p></div>{staff&&<button className="primary" onClick={()=>{setForm({...form,course_id:courses[0]?.id??""});setShowForm(true);}} disabled={!courses.length}><Plus size={16}/> Create assignment</button>}</section>
      {!assignments.length?<div className="empty"><ClipboardList size={28}/><b>No assignments yet</b><span>{staff?"Create an assignment for one of your courses.":"Published assignments for your enrolled courses will appear here."}</span></div>:<div className="assessment-list">{assignments.map(a=>{const course=courses.find(c=>c.id===a.course_id);return <article className="assessment-card" key={a.id}><div className="assessment-icon"><ClipboardList size={21}/></div><div className="assessment-main"><span className="lesson-kicker">{course?.subject??"COURSE"} · {course?.title??"Course"}</span><h3>{a.title}</h3><p>{a.instructions||"Open this assignment to read the instructions and submit your work."}</p><div className="assessment-meta"><span><BookOpen size={13}/>{a.max_score} marks</span><span><CalendarDays size={13}/>{a.due_at?`Due ${new Date(a.due_at).toLocaleString()}`:"No deadline"}</span></div></div><div className="assessment-actions">{staff&&<span className={a.published?"status-live":"status-draft"}>{a.published?"Published":"Draft"}</span>}<a className="primary" href={`/assignments/${a.id}`}>{staff?"Review submissions":"Open assignment"}</a>{staff&&<button className="secondary" onClick={()=>void togglePublish(a)}>{a.published?"Unpublish":"Publish"}</button>}</div></article>;})}</div>}
      <footer>© 2026 Ace It Edu Consults <span>Learn. Practise. Master. Excel.</span></footer></div></section>
    {showForm&&<div className="overlay"><form className="modal assessment-modal" onSubmit={createAssignment}><button type="button" className="close" onClick={()=>setShowForm(false)}><X/></button><p className="eyebrow">ASSESSMENT DESIGN</p><h2>Create an assignment</h2><label>Course<select required value={form.course_id} onChange={e=>setForm({...form,course_id:e.target.value})}>{courses.map(c=><option key={c.id} value={c.id}>{c.title} · {c.subject}</option>)}</select></label><label>Assignment title<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Mole concept problem set"/></label><label>Instructions<textarea rows={5} value={form.instructions} onChange={e=>setForm({...form,instructions:e.target.value})} placeholder="Explain the task, expected working and submission requirements…"/></label><div className="form-grid"><label>Due date and time<input type="datetime-local" value={form.due_at} onChange={e=>setForm({...form,due_at:e.target.value})}/></label><label>Maximum marks<input type="number" min="1" step="0.5" required value={form.max_score} onChange={e=>setForm({...form,max_score:e.target.value})}/></label></div><label className="check-row"><input type="checkbox" checked={form.published} onChange={e=>setForm({...form,published:e.target.checked})}/> Publish immediately</label><button className="primary full" disabled={busy}>{busy?"Creating…":"Create assignment"}</button></form></div>}
  </main>;
}
