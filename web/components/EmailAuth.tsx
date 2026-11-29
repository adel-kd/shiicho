'use client';
import {useRef,useState} from 'react';
import {supabase} from '../lib/supabase';

export default function EmailAuth({ready}:{ready:boolean}){
 const [mode,setMode]=useState<'signin'|'signup'>('signin');
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState('');
 const [busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const submitting=useRef(false);
 async function submit(event:React.FormEvent){
  event.preventDefault();if(!supabase||submitting.current)return;
  submitting.current=true;setBusy(true);setStatus('');
  try{
   if(mode==='signup'){
    const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{full_name:name.trim()},emailRedirectTo:window.location.origin}});
    if(error)throw error;
    setStatus(data.session?'Signed in. Your profile is ready.':'Check your email for a confirmation link, then return here to sign in. If you already have an account, use Sign in.');
   }else{
    const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
    if(error)throw error;setStatus('Signed in successfully.');
   }
   setPassword('');
  }catch(error){setStatus(error instanceof Error?error.message:'Email sign-in failed. Please retry.');}
  finally{submitting.current=false;setBusy(false);}
 }
 return <div className="email-auth"><div className="auth-divider"><span>or use email</span></div><div className="auth-tabs" aria-label="Email account options"><button type="button" className={mode==='signin'?'selected':'secondary'} aria-pressed={mode==='signin'} disabled={busy} onClick={()=>{setMode('signin');setStatus('');setPassword('')}}>Sign in</button><button type="button" className={mode==='signup'?'selected':'secondary'} aria-pressed={mode==='signup'} disabled={busy} onClick={()=>{setMode('signup');setStatus('');setPassword('')}}>Create account</button></div><form onSubmit={submit}>{mode==='signup'&&<label>Display name<input required name="displayName" autoComplete="nickname" maxLength={60} value={name} onChange={event=>setName(event.target.value)} disabled={busy}/></label>}<label>Email address<input required name="email" type="email" autoComplete="email" inputMode="email" value={email} onChange={event=>setEmail(event.target.value)} disabled={busy}/></label><label>Password<input required name="password" type="password" autoComplete={mode==='signup'?'new-password':'current-password'} minLength={mode==='signup'?8:1} value={password} onChange={event=>setPassword(event.target.value)} disabled={busy}/></label>{mode==='signup'&&<small>Use at least 8 characters. Confirm your email if prompted.</small>}<button type="submit" disabled={!ready||!supabase||busy}>{busy?'Please wait…':mode==='signup'?'Create email account':'Sign in with email'}</button></form><p className="auth-status" role="status" aria-live="polite">{!supabase?'Email sign-in requires Supabase configuration.':status}</p></div>
}
