import {createClient} from '@supabase/supabase-js';
import {createHmac} from 'node:crypto';
export async function GET(request:Request){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;if(!url||!key)return Response.json({error:'Not configured'},{status:503});const token=request.headers.get('authorization')?.replace(/^Bearer /,'');if(!token)return Response.json({error:'Sign in to join'},{status:401});const auth=await createClient(url,key,{auth:{persistSession:false}}).auth.getUser(token);if(auth.error||!auth.data.user)return Response.json({error:'Sign in again'},{status:401});
 const iceServers:RTCIceServer[]=[{urls:process.env.STUN_URL||'stun:stun.l.google.com:19302'}];let relay=false;
 if(process.env.TURN_URL&&process.env.TURN_SHARED_SECRET){const username=`${Math.floor(Date.now()/1000)+3600}:${auth.data.user.id}`;iceServers.push({urls:process.env.TURN_URL.split(','),username,credential:createHmac('sha1',process.env.TURN_SHARED_SECRET).update(username).digest('base64')});relay=true}
 return Response.json({iceServers,relay},{headers:{'Cache-Control':'no-store'}});
}
