import type {Wallet} from '@coral-xyz/anchor';
import type {PublicKey} from '@solana/web3.js';
export interface PhantomProvider{
 isPhantom?:boolean;publicKey:PublicKey|null;
 connect:()=>Promise<{publicKey:PublicKey}>;disconnect:()=>Promise<void>;
 signTransaction:Wallet['signTransaction'];signAllTransactions:Wallet['signAllTransactions'];
 on:(event:string,callback:(key?:PublicKey|null)=>void)=>void;
 removeListener:(event:string,callback:(key?:PublicKey|null)=>void)=>void;
}
export function phantomProvider():PhantomProvider|undefined{return typeof window==='undefined'?undefined:(window as Window&{phantom?:{solana?:PhantomProvider}}).phantom?.solana}
export function phantomWallet(provider:PhantomProvider,key:PublicKey):Wallet{
 return {publicKey:key,signTransaction:async transaction=>{if(!provider.publicKey?.equals(key))throw Error('Phantom account changed. Reconnect before signing.');return provider.signTransaction(transaction)},signAllTransactions:provider.signAllTransactions.bind(provider)} as Wallet;
}
export async function connectPhantomWallet(){const provider=phantomProvider();if(!provider?.isPhantom)throw Error('Open Shiicho in Phantom’s in-app browser on mobile, or install its desktop extension.');const {publicKey}=await provider.connect();return phantomWallet(provider,publicKey)}
