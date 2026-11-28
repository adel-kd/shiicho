'use client';
import {useEffect,useState} from 'react';
import {supabase} from '../lib/supabase';
import {retryProofs} from '../lib/proofs';
export type Proof={id:string;wallet:string;tx_signature:string;challenge_type:number;amount_sol:number;yield_earned_sol:number;telemetry_hash:string;passed:boolean;created_at:string};
export type Leader={wallet:string;completed_vaults:number;total_yield_sol:number};
export function useProofFeed(wallet?:string){
 const [proofs,setProofs]=useState<Proof[]>([]),[mine,setMine]=useState<Proof[]>([]),[leaders,setLeaders]=useState<Leader[]>([]),[status,setStatus]=useState(supabase?'Connecting…':'Supabase not configured');
 useEffect(()=>{const db=supabase;if(!db)return;let alive=true;
 async function load(){let personal=db!.from('verifiable_proofs').select('*').eq('wallet',wallet||'').order('created_at',{ascending:false}).limit(100);const [p,m,l]=await Promise.all([db!.from('verifiable_proofs').select('*').order('created_at',{ascending:false}).limit(50),personal,db!.from('yield_leaderboard').select('*').order('total_yield_sol',{ascending:false}).limit(20)]);if(!alive)return;if(p.error||m.error||l.error){setStatus(p.error?.message||m.error?.message||l.error!.message);return}setProofs(p.data||[]);setMine(m.data||[]);setLeaders(l.data||[])}
 const channel=db.channel('shiicho-dashboard-'+(wallet||'guest')).on('postgres_changes',{event:'*',schema:'public',table:'verifiable_proofs'},()=>void load()).on('postgres_changes',{event:'*',schema:'public',table:'yield_leaderboard'},()=>void load()).subscribe(s=>{if(alive)setStatus(s==='SUBSCRIBED'?'Live on Devnet':'Reconnecting…');if(s==='SUBSCRIBED')void load()});void load();const interval=setInterval(()=>void load(),30000);const sync=()=>void load();window.addEventListener('shiicho-proof-synced',sync);window.addEventListener('online',sync);void retryProofs().catch(e=>alive&&setStatus(e.message));
 return()=>{alive=false;clearInterval(interval);window.removeEventListener('shiicho-proof-synced',sync);window.removeEventListener('online',sync);void db.removeChannel(channel)}},[wallet]);return {proofs,mine,leaders,status};
}
