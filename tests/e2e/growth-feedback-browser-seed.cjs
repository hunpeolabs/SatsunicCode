/* Synthetic UI fixtures. Fixed demo project and loopback emulator only. */
process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:18427';process.env.FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:19427';process.env.GCLOUD_PROJECT='demo-feedcode-growth';process.env.FUNCTIONS_EMULATOR='true';
require('firebase-admin/app').initializeApp({projectId:'demo-feedcode-growth'});
const {getFirestore,Timestamp}=require('firebase-admin/firestore'),{getAuth}=require('firebase-admin/auth'),db=getFirestore(),auth=getAuth();
const {digest}=require('/private/tmp/feedcode-growth-v2/functions/lib/functions/src/growth/core.js');
const DAY=86400000,now=Date.now(),today=Date.parse(new Date(now).toISOString().slice(0,10)),expiry=Timestamp.fromMillis(now+120*DAY);
(async()=>{
 let staff=await auth.getUserByEmail('growth-browser-staff@example.test').catch(()=>null);
 if(!staff)staff=await auth.createUser({email:'growth-browser-staff@example.test',password:'Emulator-only-123!',displayName:'Studio Demo'});
 await db.doc(`studioManagementAccess/${staff.uid}`).set({active:true,permissions:['growth-read','learners-read','feedback-manage'],tracks:['*'],orgs:[],revision:1,expiresAtMs:now+DAY});
 await db.doc('growthConfig/current').set({schemaVersion:1,growthEnabled:true,feedbackEnabled:true,achievementsEnabled:true,baselineState:'complete',collectionStartedAtMs:today-60*DAY});
 let batch=db.batch(),n=0;async function put(path,value){batch.set(db.doc(path),value);if(++n===350){await batch.commit();batch=db.batch();n=0;}}
 for(let i=0;i<60;i++){
  const uid=`ui-learner-${i}`,id=digest({uid}),browser=digest({browser:`ui-${i}`}),at=today-(29-Math.floor(i/2))*DAY+3600000,day=new Date(at).toISOString().slice(0,10),feature=i%3===0?'ai-builder':'dsa',country=['VN','US','JP'][i%3];
  await put(`growthSubjects/${id}`,{kind:'account',generation:1,createdAt:at});await put(`growthSubjects/${browser}`,{kind:'browser',generation:1,createdAt:at-600000,primaryAccount:id});
  await put(`growthAccountRegistrations/${id}`,{authCreatedAt:at,observedAt:at,classification:'new',source:'direct',excluded:false,activationAt:at+120000,solveAt:i%2===0?at+180000:null,browserSubjectKey:browser,browserFirstAt:at-600000,browserCohortEligible:true});
  await put(`growthLearners/${id}`,{privateUserRef:uid,normalizedName:`learner ${String(i).padStart(2,'0')}`,displayName:`Learner ${String(i).padStart(2,'0')}`,country,countrySource:'self_reported',joinedAt:at,firstObservedAt:at,lastQualifyingAt:at+120000,activityState:'active',derivedXP:i*10,verifiedSolves:i,tracks:[feature]});
  for(const scope of ['global',feature]){
   await put(`growthMemberships/${digest({ui:true,scope,day,subjectKey:browser})}`,{scopeKey:scope,day,subjectKey:browser,kind:'visitor',source:'direct',firstVisit:at-600000,firstAt:at,lastAt:at,expireAt:expiry});
   await put(`growthMemberships/${digest({ui:true,scope,day,subjectKey:id})}`,{scopeKey:scope,day,subjectKey:id,kind:'active',source:'direct',firstAt:at+120000,lastAt:at+120000,solve:i%2===0,solveAt:i%2===0?at+180000:null,expireAt:expiry});
  }
  for(const kind of ['open','run_intent','submit_intent',...(feature==='dsa'?[i%2===0?'ACCEPTED':'WRONG_ANSWER']:[])])await put(`growthFacts/${digest({ui:i,kind})}`,{feature,kind,subjectKey:browser,accountSubjectKey:id,active:kind==='ACCEPTED'||kind==='WRONG_ANSWER',sourceKind:kind===kind.toUpperCase()?'server':'client',occurredAt:at+180000,day,expireAt:expiry});
 }
 for(let i=0;i<24;i++){const id=digest({uiFeedback:i}),status=['new','reviewing','planned','resolved'][i%4],at=now-i*3600000;await put(`feedbackCases/${id}`,{ownerUid:null,scopeKey:'dsa',feature:'dsa',category:i%2?'idea':'bug',body:i%2?'Please add a short example before the practice session.':'The hints panel needs more space on a small screen.',status,rating:i%5+1,safeRoute:'dsa',assignee:null,revision:1,createdAt:at,changedAt:at,expireAt:Timestamp.fromMillis(now+180*DAY)});await put(`feedbackCases/${id}/feedbackHistory/created`,{actor:'synthetic',ownerUid:null,status,note:'',revision:1,at,expireAt:Timestamp.fromMillis(now+180*DAY)});}
 if(n)await batch.commit();
 await db.doc('growthHealth/privacy').set({epoch:Date.now(),changedAt:now});
 const {seedEvaluation}=require('./growth-feedback-fixtures.cjs');const x=await seedEvaluation(db,staff.uid);await require('/private/tmp/feedcode-growth-v2/functions/lib/functions/src/achievements/awards.js').awardSubmission(staff.uid,x.requestId);
 console.log('Seeded synthetic Studio charts, 60 learners, 24 feedback cases, and one fixture-backed achievement.');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
