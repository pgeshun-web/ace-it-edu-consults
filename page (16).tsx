"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
import {ArrowLeft,CheckCircle2,Clock3,GraduationCap,ShieldCheck,Users} from "lucide-react";

type LinkRow={id:string;guardian_id:string;student_id:string;status:string;requested_at:string};
type Learner={id:string;full_name:string|null;email:string|null};
type Activity={id:string;title:string;kind:string;course:string;score:number|null;max:number;date:string;feedback?:string|null};
export default function ParentPortalPage(){
 const supabase=createClient();const router=useRouter();
 const [role,setRole]=useState("");const [userId,setUserId]=useState("");const [email,setEmail]=useState("");const [links,setLinks]=useState<LinkRow[]>([]);const [learners,setLearners]=useState<Learner[]>([]);const [activities,setActivities]=useState<Activity[]>([]);const [selected,setSelected]=useState("");const [loading,setLoading]=useState(true);const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 useEffect(()=>{void load();},[]);
 async function load(){
  const {data:{user}}=await supabase.auth.getUser();if(!user){router.replace("/login");return;}setUserId(user.id);
  const {data:p}=await supabase.from("profiles").select("role,account_type").eq("id",user.id).maybeSingle();const currentRole=p?.account_type==="parent"?"parent":(p?.role??"student");setRole(currentRole);
  const {data:l,error}=await supabase.from("guardian_student_links").select("id,guardian_id,student_id,status,requested_at").order("requested_at",{ascending:false});
  if(error){setMessage(error.message);setLoading(false);return;}const list=(l??[]) as LinkRow[];setLinks(list);
  if(currentRole==="parent"){
   const approved=list.filter(v=>v.guardian_id===user.id&&v.status==="approved");
   if(approved.length){const ids=approved.map(v=>v.student_id);const {data:people}=await supabase.from("profiles").select("id,full_name,email").in("id",ids);const kids=(people??[]) as Learner[];setLearners(kids);if(!selected&&kids[0])setSelected(kids[0].id);await loadActivities(kids[0]?.id??selected);}
  }
  setLoading(false);
 }
 async function loadActivities(studentId:string){if(!studentId)return;const [{data:subs},{data:grades},{data:attempts},{data:exams},{data:assignments},{data:courses}]=await Promise.all([
  supabase.from("submissions").select("id,assignment_id,submitted_at").eq("student_id",studentId),
  supabase.from("grades").select("submission_id,score,feedback,graded_at"),
  supabase.from("exam_attempts").select("id,exam_id,score,max_score,status,submitted_at,started_at").eq("student_id",studentId),
  supabase.from("exams").select("id,title,course_id"),supabase.from("assignments").select("id,title,course_id,max_score"),supabase.from("courses").select("id,title")
 ]);
 const gradeMap=new Map((grades??[]).map((g:any)=>[g.submission_id,g]));const examMap=new Map((exams??[]).map((e:any)=>[e.id,e]));const assignMap=new Map((assignments??[]).map((a:any)=>[a.id,a]));const courseMap=new Map((courses??[]).map((c:any)=>[c.id,c.title]));const out:Activity[]=[];
 (subs??[]).forEach((s:any)=>{const a=assignMap.get(s.assignment_id);const g:any=gradeMap.get(s.id);if(a&&g)out.push({id:s.id,title:a.title,kind:"Assignment",course:courseMap.get(a.course_id)??"Course",score:Number(g.score),max:Number(a.max_score),date:g.graded_at,feedback:g.feedback});});
 (attempts??[]).forEach((a:any)=>{const e=examMap.get(a.exam_id);if(e&&a.status!=="in_progress")out.push({id:a.id,title:e.title,kind:"Examination",course:courseMap.get(e.course_id)??"Course",score:Number(a.score??0),max:Number(a.max_score??0),date:a.submitted_at??a.started_at});});
 out.sort((a,b)=>new Date(b.date).getTime()-new Date(a.date).getTime());setActivities(out);
 }
 async function requestLink(e:React.FormEvent){e.preventDefault();setBusy(true);setMessage("");const {data,error}=await supabase.rpc("request_guardian_link",{p_student_email:email});setMessage(error?.message??String(data));setEmail("");setBusy(false);await load();}
 async function respond(id:string,approve:boolean){setBusy(true);const {data,error}=await supabase.rpc("respond_guardian_link",{p_link_id:id,p_approve:approve});setMessage(error?.message??String(data));setBusy(false);await load();}
 async function chooseStudent(id:string){setSelected(id);await loadActivities(id);}
 const pendingForStudent=links.filter(v=>v.student_id===userId&&v.status==="pending");const myPending=links.filter(v=>v.guardian_id===userId&&v.status==="pending");const average=activities.length?Math.round(activities.reduce((n,a)=>n+(a.max?100*(a.score??0)/a.max:0),0)/activities.length):0;
 if(loading)return <main className="loading">Loading your family portal…</main>;
 if(role!=="parent"&&role!=="student"&&role!=="teacher"&&role!=="admin")return <main className="loading">Your account cannot access this portal.</main>;
 const staff=role==="teacher"||role==="admin";
 return <main className="app-shell"><aside className="side"><div className="brand"><span className="brand-mark">A</span><span><b>ace it</b><small>EDU CONSULTS</small></span></div><div className="side-label">LEARNING SPACE</div><a className="nav" href="/">Overview</a><a className="nav" href="/courses">Courses</a><a className="nav" href="/analytics">Performance & reports</a><a className="nav active" href="/parent-portal">Parent & guardian portal</a><div className="side-bottom"><button className="signout" onClick={()=>router.push("/")}><ArrowLeft size={16}/> Back to dashboard</button></div></aside>
 <section className="workspace"><header className="top"><span>Workspace　/　Family portal</span><span className="user-email">{role==="parent"?"Parent account":staff?"Staff account":"Learner account"}</span></header><div className="page parent-page"><p className="eyebrow">ACE IT FAMILY CONNECTION</p><h1>Parent & guardian portal</h1><p className="muted">A secure connection between learners and their families, with learner approval before academic records are shared.</p>{message&&<div className="notice">{message}</div>}
 {role==="parent"&&<><section className="parent-request"><div><ShieldCheck size={22}/><div><b>Connect a learner</b><span>Enter the email address used by the learner on Ace It. They must approve your request.</span></div></div><form onSubmit={requestLink}><input type="email" required placeholder="Learner's account email" value={email} onChange={e=>setEmail(e.target.value)}/><button className="primary" disabled={busy}>{busy?"Sending…":"Request connection"}</button></form></section>{myPending.length>0&&<p className="hint">{myPending.length} connection request(s) awaiting learner approval.</p>}
 <section className="section-title"><div><h2><Users size={18}/> Linked learners</h2><p>Only approved learner accounts appear here.</p></div></section>{learners.length===0?<div className="empty"><GraduationCap size={28}/><b>No learners linked yet</b><span>Send a connection request using the learner's registered email address.</span></div>:<><div className="learner-selector">{learners.map(k=><button key={k.id} className={selected===k.id?"selected":""} onClick={()=>chooseStudent(k.id)}>{k.full_name||k.email||"Learner"}</button>)}</div><div className="analytics-metrics"><article><span>GRADED ACTIVITIES</span><b>{activities.length}</b><small>Assignments and exams</small></article><article><span>AVERAGE RESULT</span><b>{average}%</b><small>Across available graded work</small></article></div><section className="section-title"><div><h2>Academic progress</h2><p>Only completed examinations and graded assignments are shown.</p></div></section><div className="parent-activity-list">{activities.length===0?<div className="empty">No graded academic records are available yet.</div>:activities.map(a=><article key={a.id}><div><b>{a.title}</b><span>{a.kind} · {a.course} · {new Date(a.date).toLocaleDateString()}</span>{a.feedback&&<small>Teacher feedback: {a.feedback}</small>}</div><strong>{a.score} / {a.max} ({a.max?Math.round(100*(a.score??0)/a.max):0}%)</strong></article>)}</div></>}</>}
 {role==="student"&&<section className="parent-requests"><h2><ShieldCheck size={18}/> Guardian connection requests</h2><p className="muted">Approve only people you recognise and trust. Approved guardians can view your graded assignments and examination results.</p>{pendingForStudent.length===0?<div className="empty">You have no pending guardian requests.</div>:pendingForStudent.map(v=><article key={v.id}><div><b>Parent or guardian account</b><span>Requested {new Date(v.requested_at).toLocaleString()}</span></div><div className="request-actions"><button className="primary" disabled={busy} onClick={()=>respond(v.id,true)}><CheckCircle2 size={14}/> Approve</button><button className="secondary" disabled={busy} onClick={()=>respond(v.id,false)}>Decline</button></div></article>)}</section>}
 {staff&&<div className="notice">Staff can oversee existing learner and guardian connections in Supabase. Learners approve each guardian request before access is granted.</div>}
 <footer>© 2026 Ace It Edu Consults <span>Learn. Practise. Master. Excel.</span></footer></div></section></main>;
}
