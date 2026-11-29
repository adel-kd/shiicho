import {BorshAccountsCoder,Idl} from '@coral-xyz/anchor';
import {createClient} from '@supabase/supabase-js';
import idl from '../../../../target/idl/shiicho.json';
import {connection,programId} from '../../../lib/chain';
export async function GET(){const result:{lockedSol:number|null;activeVaults:number|null;completed:number;yieldSol:number;stakeCompletedSol:number;chainAvailable:boolean}={lockedSol:null,activeVaults:null,completed:0,yieldSol:0,stakeCompletedSol:0,chainAvailable:false};
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const outcomes=await Promise.allSettled([connection.getProgramAccounts(programId,{filters:[{dataSize:107}]}),url&&key?createClient(url,key).from('community_achievements').select('*').single():Promise.resolve(null)]);
 if(outcomes[0].status==='fulfilled'){const coder=new BorshAccountsCoder(idl as Idl);let lamports=0n,active=0;for(const row of outcomes[0].value){try{const vault=coder.decode('KineticVault',row.account.data);if('active'in vault.status){lamports+=BigInt(vault.amount.toString());active++}}catch{}}result.lockedSol=Number(lamports)/1e9;result.activeVaults=active;result.chainAvailable=true}
 if(outcomes[1].status==='fulfilled'&&outcomes[1].value?.data){const row=outcomes[1].value.data;result.completed=Number(row.completed_vaults);result.yieldSol=Number(row.yield_earned_sol);result.stakeCompletedSol=Number(row.completed_stake_sol)}
 return Response.json(result,{headers:{'Cache-Control':'no-store'}})
}
