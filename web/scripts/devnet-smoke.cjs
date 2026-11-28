// Requires a funded Devnet-only keypair. Never pass a mainnet wallet.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const anchor = require('@coral-xyz/anchor');
const {Connection,PublicKey,Keypair,SystemProgram} = require('@solana/web3.js');
async function main(){
 const walletPath=process.env.SHIICHO_TEST_WALLET;
 if(!walletPath)throw Error('Set SHIICHO_TEST_WALLET to a funded Devnet keypair JSON path');
 const key=Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(walletPath,'utf8'))));
 const connection=new Connection('https://api.devnet.solana.com','confirmed');
 const provider=new anchor.AnchorProvider(connection,new anchor.Wallet(key),{commitment:'confirmed'});
 const programId=new PublicKey('2ZcGRUi3EJW1oxs92cMd6gYTnGqD1akd5aZrtzgShtKv');
 const program=new anchor.Program(require('../../target/idl/shiicho.json'),programId,provider);
 const pool=PublicKey.findProgramAddressSync([Buffer.from('penalty_pool')],programId)[0];
 const balance=await connection.getBalance(key.publicKey);
 console.log('Test wallet',key.publicKey.toBase58(),'balance',balance/1e9);
 if(balance<10000000)throw Error('Fund test wallet with at least 0.01 Devnet SOL');
 if(!await connection.getAccountInfo(pool))console.log('Initialize pool',await program.methods.initializePool().accounts({penaltyPool:pool,payer:key.publicKey,systemProgram:SystemProgram.programId}).rpc());
 const results=[];
 for(const passed of [false,true]){
 const id=new anchor.BN(Date.now());const amount=1000000;
 const vault=PublicKey.findProgramAddressSync([Buffer.from('vault'),key.publicKey.toBuffer(),id.toArrayLike(Buffer,'le',8)],programId)[0];
 await program.methods.createKineticVault(id,new anchor.BN(amount),new anchor.BN(30),1).accounts({kineticVault:vault,user:key.publicKey,systemProgram:SystemProgram.programId}).rpc();
 const before=await connection.getBalance(pool);
 const hash=Array.from(require('node:crypto').createHash('sha256').update('Shiicho integration test '+id).digest());
 const sig=await program.methods.settleKineticVault(passed,hash).accounts({kineticVault:vault,penaltyPool:pool,user:key.publicKey,systemProgram:SystemProgram.programId}).rpc();
 const state=await program.account.kineticVault.fetch(vault);
 const after=await connection.getBalance(pool);
 assert.ok(passed?'completed'in state.status:'slashed'in state.status);
 assert.deepEqual(state.telemetryHash,passed?hash:Array(32).fill(0));
 assert.equal(passed?before-after:after-before,passed?100000:200000);
 await assert.rejects(()=>program.methods.settleKineticVault(passed,hash).accounts({kineticVault:vault,penaltyPool:pool,user:key.publicKey,systemProgram:SystemProgram.programId}).rpc());
 results.push({passed,signature:sig,vault:vault.toBase58()});console.log(passed?'PASS: yield payout':'PASS: 20% slash',sig);
 }
 fs.writeFileSync('/tmp/shiicho-test-settlements.json',JSON.stringify(results,null,2));
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
