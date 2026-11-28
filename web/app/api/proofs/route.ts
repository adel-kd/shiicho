import {createClient} from '@supabase/supabase-js';
import {BorshInstructionCoder,Idl,utils} from '@coral-xyz/anchor';
import {connection,programId,pool} from '../../../lib/chain';
import idl from '../../../../target/idl/shiicho.json';
// Index only confirmed, successful settlement instructions from the configured program.
export async function POST(request:Request){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return Response.json({error:'Proof indexing is not configured'},{status:503});
 try{
 const {signature}=await request.json();
 if(typeof signature!=='string'||!signature.match(/^[1-9A-HJ-NP-Za-km-z]{64,90}$/))return Response.json({error:'Invalid signature'},{status:400});
 const tx=await connection.getTransaction(signature,{commitment:'confirmed',maxSupportedTransactionVersion:0});
 if(!tx||!tx.meta||tx.meta.err)return Response.json({error:'Successful transaction not confirmed yet'},{status:409});
 const message=tx.transaction.message;
 const keys=message.getAccountKeys({accountKeysFromLookups:tx.meta.loadedAddresses});
 const coder=new BorshInstructionCoder(idl as Idl);
 const instructions=message.compiledInstructions;
 const ix=instructions.find(i=>keys.get(i.programIdIndex)?.equals(programId)&&coder.decode(Buffer.from(i.data))?.name==='settleKineticVault');
 if(!ix)throw Error('No settlement instruction');
 const decoded=coder.decode(Buffer.from(ix.data))!.data as {passed:boolean;telemetryHash:number[]};
 const [vaultIndex,poolIndex,userIndex]=ix.accountKeyIndexes;
 if(!keys.get(poolIndex)?.equals(pool)||userIndex>=message.header.numRequiredSignatures)throw Error('Invalid settlement accounts');
 const vault=keys.get(vaultIndex)!;
 const account=await connection.getAccountInfo(vault);
 if(!account?.owner.equals(programId))throw Error('Invalid vault');
 const {BorshAccountsCoder}=await import('@coral-xyz/anchor');
 const state=new BorshAccountsCoder(idl as Idl).decode('KineticVault',account.data);
 const wallet=keys.get(userIndex)!.toBase58();
 if(state.owner.toBase58()!==wallet)throw Error('Invalid owner');
 const amount=BigInt(state.amount.toString());
 const delta=BigInt(tx.meta.preBalances[vaultIndex])-BigInt(tx.meta.postBalances[vaultIndex]);
 if(delta!==amount)throw Error('Unexpected principal transfer');
 const bonus=decoded.passed?BigInt(tx.meta.preBalances[poolIndex])-BigInt(tx.meta.postBalances[poolIndex]):0n;
 if(bonus<0n)throw Error('Invalid pool payout');
 const db=createClient(url,key,{auth:{persistSession:false}});
 const {error}=await db.from('verifiable_proofs').upsert({wallet,tx_signature:signature,challenge_type:state.challengeType,amount_sol:Number(amount)/1e9,yield_earned_sol:Number(bonus)/1e9,telemetry_hash:Buffer.from(decoded.passed?decoded.telemetryHash:Array(32).fill(0)).toString('hex'),passed:decoded.passed,created_at:new Date((tx.blockTime||Math.floor(Date.now()/1000))*1000).toISOString()},{onConflict:'tx_signature',ignoreDuplicates:true});
 if(error)throw error;
 return Response.json({ok:true});
 }catch(e){return Response.json({error:e instanceof Error?e.message:'Indexing failed'},{status:400})}
}
