// Opt-in integration check. Creates one disposable confirmed Auth user, sends no
// confirmation email, tests password login/profile RLS, then deletes only that user.
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID,randomBytes}=require('node:crypto');
const {createClient}=require('@supabase/supabase-js');
if(process.env.SHIICHO_AUTH_SMOKE_TEST!=='1')throw Error('Set SHIICHO_AUTH_SMOKE_TEST=1 to allow a disposable test account.');
const envFile=path.join(__dirname,'../.env.local');
if(fs.existsSync(envFile))for(const line of fs.readFileSync(envFile,'utf8').split('\n')){
 const match=line.match(/^([A-Z_]+)=(.*)$/);if(match&&!process.env[match[1]])process.env[match[1]]=match[2].trim().replace(/^"|"$/g,'');
}
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,service=process.env.SUPABASE_SERVICE_ROLE_KEY,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if(!url||!service||!anon)throw Error('Supabase server and public environment variables are required.');
const options={auth:{persistSession:false,autoRefreshToken:false}};
const admin=createClient(url,service,options),client=createClient(url,anon,options);
async function run(){
 let id;
 try{
  const email=`shiicho-qa-${randomUUID()}@example.com`,password=randomBytes(24).toString('base64url');
  const created=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{full_name:'Disposable email QA'}});
  if(created.error)throw created.error;id=created.data.user.id;
  const wrong=await client.auth.signInWithPassword({email,password:password+'wrong'});
  if(!wrong.error)throw Error('Invalid password was accepted.');
  const login=await client.auth.signInWithPassword({email,password});
  if(login.error||login.data.user?.id!==id)throw Error('Valid password login failed.');
  const save=await client.from('profiles').upsert({id,display_name:'Disposable email QA',bio:'Temporary integration check'});
  if(save.error)throw save.error;
  const profile=await client.from('profiles').select('display_name').eq('id',id).single();
  if(profile.error||profile.data?.display_name!=='Disposable email QA')throw Error('Profile persistence failed.');
  const spoof=await client.from('profiles').upsert({id:randomUUID(),display_name:'Must reject',bio:''});
  if(!spoof.error)throw Error('Profile ownership policy failed.');
  const logout=await client.auth.signOut();if(logout.error)throw logout.error;
  const session=await client.auth.getSession();if(session.data.session)throw Error('Session survived sign-out.');
  console.log('PASS: wrong password rejected; email login, display name, profile persistence, owner RLS and sign-out.');
  console.log('Confirmation delivery is not tested: the disposable account is confirmed by the admin API without sending mail.');
 }finally{
  if(id){const removed=await admin.auth.admin.deleteUser(id);if(removed.error)throw Error('Disposable account cleanup failed: '+removed.error.message);console.log('Disposable Auth user and profile removed.');}
 }
}
run().catch(error=>{console.error(error.message);process.exitCode=1});
