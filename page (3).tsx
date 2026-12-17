"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
import Link from "next/link";
export default function Login(){
 const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
 const [error,setError]=useState(""); const [busy,setBusy]=useState(false); const router=useRouter();
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");
  try {const supabase=createClient();const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;router.push("/");router.refresh();}
  catch(err){setError(err instanceof Error?err.message:"Unable to sign in.");}finally{setBusy(false);}
 }
 return <main className="auth-shell"><form className="auth-card" onSubmit={submit}><div className="brand-mark">A</div><p className="eyebrow">ACE IT EDU CONSULTS</p><h1>Welcome back</h1><p className="muted">Sign in to continue to your learning space.</p>
 <label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
 <label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/></label>
 {error&&<p className="error">{error}</p>}<button className="primary full" disabled={busy}>{busy?"Signing in…":"Sign in"}</button>
 <p className="muted center">New to Ace It? <Link href="/signup">Create an account</Link></p></form></main>
}
