'use client';
import {useEffect,useState} from 'react';
import type {User} from '@supabase/supabase-js';
import type {Wallet} from '@coral-xyz/anchor';
import {PublicKey} from '@solana/web3.js';
import {supabase} from '../lib/supabase';
import EmailAuth from './EmailAuth';
interface Phantom {
 isPhantom?:boolean;publicKey:PublicKey|null;
 connect:()=>Promise<{publicKey:PublicKey}>;disconnect:()=>Promise<void>;
 signTransaction:Wallet['signTransaction'];signAllTransactions:Wallet['signAllTransactions'];
 on:(event:string,callback:(key?:PublicKey|null)=>void)=>void;
 removeListener:(event:string,callback:(key?:PublicKey|null)=>void)=>void;
}
function provider():Phantom|undefined{return (window as Window&{phantom?:{solana?:Phantom}}).phantom?.solana}
export default function AccountControls({onWallet,locked,onMessage}:{onWallet:(wallet:Wallet|null)=>void;locked:boolean;onMessage:(message:string)=>void}){
 const [user,setUser]=useState<User|null>(null),[address,setAddress]=useState(''),[pending,setPending]=useState(false),[ready,setReady]=useState(false);
 useEffect(()=>{const db=supabase;if(!db){setReady(true);return}let alive=true;db.auth.getSession().then(({data,error})=>{if(alive){setUser(data.session?.user||null);setReady(true);if(error)onMessage(error.message)}});const {data}=db.auth.onAuthStateChange((_event,session)=>{if(alive)setUser(session?.user||null)});return()=>{alive=false;data.subscription.unsubscribe()}},[onMessage]);
 useEffect(()=>{const p=provider();if(!p)return;
 const change=(key?:PublicKey|null)=>{if(!key){setAddress('');onWallet(null);return}setAddress(key.toBase58());onWallet({publicKey:key,signTransaction:p.signTransaction.bind(p),signAllTransactions:p.signAllTransactions.bind(p)} as Wallet)};
 const disconnect=()=>change(null);p.on('accountChanged',change);p.on('disconnect',disconnect);
 return()=>{p.removeListener('accountChanged',change);p.removeListener('disconnect',disconnect)}},[onWallet]);
 async function connect(){const p=provider();if(!p?.isPhantom){onMessage('Open Shiicho in Phantom’s in-app browser on mobile, or install the Phantom extension on desktop.');return}setPending(true);try{const {publicKey}=await p.connect();setAddress(publicKey.toBase58());onWallet({publicKey,signTransaction:p.signTransaction.bind(p),signAllTransactions:p.signAllTransactions.bind(p)} as Wallet);onMessage('Phantom connected. All transactions use Solana Devnet; approve each transaction in Phantom.')}catch(e){onMessage(e instanceof Error?e.message:'Wallet connection declined')}finally{setPending(false)}}
 async function google(){if(!supabase){onMessage('Google sign-in requires Supabase configuration.');return}setPending(true);try{const settings=await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`,{headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!}});if(!settings.ok)throw Error('Could not check sign-in availability. Please retry.');const authSettings=await settings.json();if(!authSettings.external?.google)throw Error('Google sign-in is awaiting OAuth configuration. You can use Phantom or the demo wallet now.');const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin}});if(error)throw error}catch(e){onMessage(e instanceof Error?e.message:'Google sign-in failed');setPending(false)}}
 return <section className="account-controls" aria-label="Account and wallet"><div><small>YOUR ACCOUNT</small><p>{user?`Signed in as ${user.user_metadata.full_name||user.email||'Shiicho member'}`:'Sign in to keep your Shiicho identity across devices.'}</p>{user?<button className="secondary" onClick={async()=>{const {error}=await supabase!.auth.signOut();if(error)onMessage(error.message)}}>Sign out</button>:<><div className="auth-providers"><button className="secondary" disabled={pending||!ready} onClick={google}>Continue with Google</button><div className="provider-placeholder"><button type="button" className="secondary" disabled aria-describedby="facebook-unavailable">Continue with Facebook</button><small id="facebook-unavailable">Unavailable for now—try Google.</small></div><div className="provider-placeholder"><button type="button" className="secondary" disabled aria-describedby="apple-unavailable">Continue with Apple</button><small id="apple-unavailable">Unavailable for now—try Google.</small></div></div><EmailAuth ready={ready&&!pending}/></>}</div><div><small>{address?'PHANTOM CONNECTED':'CHOOSE YOUR WALLET'}</small><p>{address?`${address.slice(0,6)}…${address.slice(-4)} · Devnet transactions`:'Use Phantom, or keep the built-in demo wallet.'}</p>{address?<button className="secondary" disabled={locked||pending} onClick={async()=>{try{await provider()?.disconnect();setAddress('');onWallet(null)}catch(e){onMessage(e instanceof Error?e.message:'Disconnect failed')}}}>Disconnect Phantom</button>:<button disabled={locked||pending} onClick={connect}>Connect Phantom</button>}<a href="https://phantom.com/" target="_blank" rel="noreferrer">Get Phantom</a></div></section>
}
