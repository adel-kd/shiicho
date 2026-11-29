import {PublicKey,SystemProgram,Transaction} from '@solana/web3.js';
import type {Connection} from '@solana/web3.js';
import type {Wallet} from '@coral-xyz/anchor';
import bs58 from 'bs58';

export function solToLamports(value:string){
 const text=value.trim();if(!/^\d+(\.\d{1,9})?$/.test(text))throw Error('Enter a positive SOL amount with at most 9 decimal places.');
 const [whole,fraction='']=text.split('.');const result=BigInt(whole)*1000000000n+BigInt(fraction.padEnd(9,'0'));
 if(result<=0n||result>BigInt(Number.MAX_SAFE_INTEGER))throw Error('Enter a valid positive SOL amount.');return Number(result);
}
export type TransferReceipt={signature:string;source:string;destination:string;lamports:number;feeLamports:number;createdAt:string;lastValidBlockHeight:number;slot?:number;status:'pending'|'confirmed'|'failed';error?:string};
export class SubmittedTransferError extends Error{receipt:TransferReceipt;constructor(message:string,receipt:TransferReceipt){super(message);this.receipt=receipt;this.name='SubmittedTransferError'}}
export async function transferSol(rpc:Connection,wallet:Wallet,destination:string,amount:string,onSubmitted:(receipt:TransferReceipt)=>void){
 const to=new PublicKey(destination.trim());if(to.equals(wallet.publicKey))throw Error('Choose a different recipient. Sending to this same wallet does not withdraw funds.');
 const lamports=solToLamports(amount);
 const latest=await rpc.getLatestBlockhash('confirmed');
 const transaction=new Transaction({feePayer:wallet.publicKey,...latest}).add(SystemProgram.transfer({fromPubkey:wallet.publicKey,toPubkey:to,lamports}));
 const [funds,fee]=await Promise.all([rpc.getBalance(wallet.publicKey,'confirmed'),rpc.getFeeForMessage(transaction.compileMessage(),'confirmed')]);
 if(fee.value===null)throw Error('Could not estimate the network fee. Try again.');
 if(funds<lamports+fee.value)throw Error('Not enough Devnet SOL for the amount plus the network fee.');
 const expectedMessage=transaction.serializeMessage();
 const signed=await wallet.signTransaction(transaction);
 if(!signed.serializeMessage().equals(expectedMessage))throw Error('Wallet changed the transfer details. Nothing was submitted.');
 if(!signed.signature)throw Error('The wallet did not sign the transfer.');
 const serialized=signed.serialize();
 const receipt:TransferReceipt={signature:bs58.encode(signed.signature),source:wallet.publicKey.toBase58(),destination:to.toBase58(),lamports,feeLamports:fee.value,createdAt:new Date().toISOString(),lastValidBlockHeight:latest.lastValidBlockHeight,status:'pending'};
 // Persist the deterministic signature before submission. Never silently resend an
 // ambiguously submitted transaction as a new payment.
 onSubmitted(receipt);
 try{
  const signature=await rpc.sendRawTransaction(serialized,{preflightCommitment:'confirmed',skipPreflight:false,maxRetries:3});
  if(signature!==receipt.signature)throw Error('RPC returned a different transaction signature. Check Explorer.');
  const confirmation=await rpc.confirmTransaction({...latest,signature},'confirmed');
  if(confirmation.value.err){receipt.status='failed';receipt.error=JSON.stringify(confirmation.value.err);throw new SubmittedTransferError('Transfer failed on-chain. No amount was transferred; a network fee may apply.',receipt)}
  receipt.status='confirmed';receipt.slot=confirmation.context.slot;return receipt;
 }catch(error){if(error instanceof SubmittedTransferError)throw error;throw new SubmittedTransferError('Transfer confirmation is uncertain. Check the saved transaction before sending again. '+(error instanceof Error?error.message:''),receipt)}
}

export async function recheckTransfer(rpc:Connection,receipt:TransferReceipt):Promise<TransferReceipt>{
 const result=await rpc.getSignatureStatuses([receipt.signature],{searchTransactionHistory:true});const status=result.value[0];
 if(status?.err)return {...receipt,status:'failed',error:JSON.stringify(status.err)};
 if(status&&(status.confirmationStatus==='confirmed'||status.confirmationStatus==='finalized'))return {...receipt,status:'confirmed',slot:status.slot,error:undefined};
 if(!status&&await rpc.getBlockHeight('confirmed')>receipt.lastValidBlockHeight)return {...receipt,status:'failed',error:'Transaction expired without a confirmed transfer.'};
 return {...receipt,status:'pending'};
}
