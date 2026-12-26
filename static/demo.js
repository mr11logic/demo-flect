// Browser-local demonstration only. No real authentication or shared database.
const demoKey='hamsir-demo-v6';
function demoState(){
 let raw=localStorage.getItem(demoKey);
 if(raw)return JSON.parse(raw);
 return {users:[{id:'teacher',name:'مدرس آزمایشی',username:'teacher',role:'teacher'},{id:'student',name:'دانشجوی آزمایشی',username:'student',role:'student'}],courses:[{id:'course1',name:'دوره نمونه'}],enroll:[['course1','student']],videos:[],versions:{},notifications:[]};
}
function demoSave(s){localStorage.setItem(demoKey,JSON.stringify(s))}
async function demoApi(url,d){
 let [path,qs='']=url.split('?'),q=new URLSearchParams(qs),s=demoState(),uid=sessionStorage.getItem('hamsir-demo-user'),u=s.users.find(x=>x.id===uid);
 let err=m=>{throw Error(m)},save=()=>demoSave(s),id=()=>crypto.randomUUID(),now=()=>Math.floor(Date.now()/1000);
 if(path==='/me')return u||null;
 if(path==='/login'){
  let found=s.users.find(x=>x.username===d.username && x.password===d.password);
  if(!found && ((d.username==='teacher' && d.password==='Teacher123!')||(d.username==='student' && d.password==='Student123!')))found=s.users.find(x=>x.id===d.username);
  if(!found)err('نام کاربری یا رمز اشتباه است');
  sessionStorage.setItem('hamsir-demo-user',found.id);return {ok:true};
 }
 if(!u)err('وارد حساب شوید');
 let teacher=u.role==='teacher';
 if(path==='/logout'){sessionStorage.removeItem('hamsir-demo-user');return {ok:true}}
 if(path==='/courses' && !d)return teacher?s.courses:s.courses.filter(c=>s.enroll.some(e=>e[0]===c.id&&e[1]===u.id));
 if(path==='/courses' && d && teacher){let c={id:id(),name:d.name};s.courses.push(c);save();return c}
 if(path==='/users' && !d){
  if(!teacher)return [u];
  return s.users.filter(x=>!q.get('course')||s.enroll.some(e=>e[0]===q.get('course')&&e[1]===x.id)).map(({password,...x})=>x);
 }
 if(path==='/users' && d && teacher){if(s.users.some(x=>x.username===d.username))err('نام کاربری تکراری است');let x={...d,id:id()};s.users.push(x);save();return {id:x.id}}
 if(path==='/users/update' && teacher){let x=s.users.find(x=>x.id===d.id);if(!x)err('حساب پیدا نشد');x.name=d.name;if(d.password)x.password=d.password;save();return {ok:true}}
 if(path==='/enroll' && teacher){if(!s.enroll.some(e=>e[0]===d.course_id&&e[1]===d.user_id))s.enroll.push([d.course_id,d.user_id]);save();return {ok:true}}
 if(path==='/notifications'&&!d)return s.notifications.filter(n=>n.user===u.id);
 if(path==='/notifications/read'&&d){s.notifications.filter(n=>n.user===u.id).forEach(n=>n.seen=1);save();return {ok:true}}
 if(path==='/videos'&&!d)return s.videos.filter(v=>(teacher||v.student_id===u.id)&&(!q.get('course')||v.course_id===q.get('course'))).map(v=>({...v,version_count:s.versions[v.id].length}));
 const notify=(user,vid,message)=>s.notifications.unshift({id:id(),user,video_id:vid,message,created:now(),seen:0});
 if(path==='/videos'&&d&&!teacher){
  if(!s.enroll.some(e=>e[0]===d.course_id&&e[1]===u.id))err('عضو دوره نیستید');
  let ex=String(d.exercise).replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)));
  if(!/^\d+$/.test(ex)||+ex<1||!/^https?:\/\//i.test(d.telegram||''))err('شماره تمرین و لینک را بررسی کنید');
  let v=s.videos.find(v=>v.student_id===u.id&&v.course_id===d.course_id&&v.exercise===+ex);
  if(!v){v={id:id(),student_id:u.id,student:u.name,course_id:d.course_id,exercise:+ex,number:1,campaign:d.campaign,status:'pending',created:now()};s.videos.push(v);s.versions[v.id]=[]}
  let vs=s.versions[v.id],n=vs.length+1;
  if(vs[0]&&!vs[0].decision){vs[0].decision='revision';vs[0].feedback='این نسخه با نسخه جدید جایگزین شد.';vs[0].reviewed=now()}
  vs.unshift({number:n,telegram:d.telegram,student_note:d.description,created:now()});v.status='pending';v.updated=now();
  s.users.filter(x=>x.role==='teacher').forEach(x=>notify(x.id,v.id,'نسخه جدید برای بررسی'));save();return {id:v.id,version:n};
 }
 let parts=path.split('/'),v=s.videos.find(v=>v.id===parts[2]);
 if(parts[1]==='videos'&&v&&(teacher||v.student_id===u.id)){
  let vs=s.versions[v.id];
  if(parts.length===3&&!d)return {video:v,versions:vs};
  if(parts[3]==='review'&&teacher&&v.status==='pending'){if(d.decision==='revision'&&!d.feedback)err('بازخورد لازم است');vs[0].decision=d.decision;vs[0].feedback=d.feedback;vs[0].feedback_link=d.feedback_link;vs[0].reviewed=now();v.status=d.decision;notify(v.student_id,v.id,'بازخورد مدرس ثبت شد');save();return {ok:true}}
  if(parts[3]==='version'&&!teacher&&v.status==='revision'){vs.unshift({number:vs.length+1,telegram:d.telegram,created:now()});v.status='pending';v.updated=now();notify('teacher',v.id,'نسخه جدید');save();return {ok:true}}
  if(parts[3]==='publish'&&teacher&&v.status==='ready'){v.status='published';notify(v.student_id,v.id,'ویدیو منتشر شد');save();return {ok:true}}
 }
 err('عملیات مجاز نیست');
}
