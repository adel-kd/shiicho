import {AnchorProvider,BN,Idl,Program,Wallet} from '@coral-xyz/anchor';
import {Connection,Keypair,PublicKey,SystemProgram} from '@solana/web3.js';
import {Buffer} from 'buffer';
import idl from '../../target/idl/shiicho.json';
export const connection=new Connection(process.env.NEXT_PUBLIC_SOLANA_RPC_URL||'https://api.devnet.solana.com','confirmed');
export const programId=new PublicKey('2ZcGRUi3EJW1oxs92cMd6gYTnGqD1akd5aZrtzgShtKv');
export const pool=PublicKey.findProgramAddressSync([Buffer.from('penalty_pool')],programId)[0];
export function burnerWallet(key:Keypair):Wallet {
 return {publicKey:key.publicKey,signTransaction:async(tx:any)=>{tx.partialSign(key);return tx},signAllTransactions:async(txs:any[])=>{txs.forEach(tx=>tx.partialSign(key));return txs}} as Wallet;
}
export function client(signer:Keypair|Wallet){const wallet='secretKey' in signer?burnerWallet(signer):signer;return new Program(idl as Idl,programId,new AnchorProvider(connection,wallet,{commitment:'confirmed'}));}
export function vaultAddress(key:PublicKey,id:string){return PublicKey.findProgramAddressSync([Buffer.from('vault'),key.toBuffer(),new BN(id).toArrayLike(Buffer,'le',8)],programId)[0]}
export const systemProgram=SystemProgram.programId;
