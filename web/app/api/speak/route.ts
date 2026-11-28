export async function POST(request:Request){
 const {text}=await request.json().catch(()=>({}));
 if(typeof text!=='string'||text.length>500)return new Response('Invalid text',{status:400});
 const key=process.env.ELEVENLABS_API_KEY;
 if(!key)return new Response('Speech fallback',{status:503});
 try{const response=await fetch('https://api.elevenlabs.io/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM',{method:'POST',headers:{'xi-api-key':key,'Content-Type':'application/json'},body:JSON.stringify({text,model_id:'eleven_turbo_v2_5'}),signal:AbortSignal.timeout(12000)});
 if(!response.ok)return new Response('Speech fallback',{status:503});
 return new Response(await response.arrayBuffer(),{headers:{'Content-Type':'audio/mpeg','Cache-Control':'no-store'}});
 }catch{return new Response('Speech fallback',{status:503});}
}
