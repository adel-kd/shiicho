const storageKey='shiicho-pending-proofs';
function pending():string[]{return JSON.parse(localStorage.getItem(storageKey)||'[]')}
export function queueProof(signature:string){localStorage.setItem(storageKey,JSON.stringify([...new Set([...pending(),signature])]));}
export async function retryProofs(){for(const signature of pending()){const response=await fetch('/api/proofs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({signature})});if(!response.ok)throw Error('Settlement confirmed. Proof indexing pending; use Retry sync.');localStorage.setItem(storageKey,JSON.stringify(pending().filter(s=>s!==signature)));}window.dispatchEvent(new Event('shiicho-proof-synced'));}
