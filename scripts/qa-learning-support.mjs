import { createCanvas } from '@napi-rs/canvas';
import { AIService } from '../electron/ai-service.ts';
import { LocalModel } from '../electron/model.ts';
import { modelDefinition } from '../electron/model-catalog.ts';
import { Store } from '../electron/store.ts';
import { registerSupportHandlers } from '../electron/support-service.ts';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const root=resolve('.tools/learning-support-qa',randomUUID());await mkdir(root,{recursive:true});await mkdir('test-results',{recursive:true});
const devices=execFileSync(resolve('.tools/llama-vulkan/llama-server.exe'),['--list-devices'],{encoding:'utf8',windowsHide:true});
const device=[...devices.matchAll(/^\s*(Vulkan\d+):\s*(.+)$/gm)].find(row=>/NVIDIA|Radeon|Arc/i.test(row[2]))?.[1];
const localModel=new LocalModel(join(tmpdir(),'tutor-vision-model-test'),resolve('.tools/llama-runtime'),modelDefinition('gemma4-e4b'),device?{runtimeDirectory:resolve('.tools/llama-vulkan'),device}:undefined);
const provider=process.argv.includes('--provider=claude')?'claude':'local';
const model=provider==='claude'?new AIService(root,resolve('.tools/llama-runtime'),()=>({aiProvider:'claude',cloudConsent:true,claudeExecutable:join(process.env.USERPROFILE,'.local/bin/claude.exe')})):localModel;
const store=await Store.open(join(root,'learning.sqlite'),randomBytes(32),resolve('node_modules/sql.js/dist/sql-wasm.wasm'),true);
const handlers=new Map();registerSupportHandlers((name,callback)=>handlers.set(name,callback),()=>store,()=>({complete:async(messages,options)=>{const output=await model.complete(messages,options);await writeFile(`test-results/learning-support-${provider}-last-request.json`,JSON.stringify({syntheticOnly:true,messages,output},null,2));return output;}}),async(_subject,work)=>work(new AbortController().signal));
const practice=[],vision=[];
const write=()=>writeFile(process.argv.includes('--practice-only')?`test-results/learning-support-practice-${provider}-verification.json`:'test-results/learning-support-real-model.json',JSON.stringify({checkedAt:new Date().toISOString(),provider,model:provider==='local'?'gemma4-e4b':'Official Claude CLI configured model',backend:provider==='local'?model.getStatus().backend:'account-cli',syntheticOnly:true,realHandwriting:false,secondComputer:false,practice,vision},null,2));
try{
  if(!process.argv.includes('--vision-only'))for(const [name,instructions,answer]of[
    ['Matemáticas','Compara 1/2 y 3/4 y justifica la comparación con un dibujo o un cálculo.','Uso el mismo denominador: 2/4 es menor que 3/4.'],
    ['Lingua galega','Le o texto «A chuvia volveu ao serán». Explica que sucede e escribe unha continuación breve.','O texto di que a chuvia volve ao final do día.'],
    ['Historia','Compara una fuente primaria y una fuente secundaria y explica qué preguntas harías sobre su autoría.','Comprobaría quién escribió cada fuente y cuándo.'],
    ['Biología','Explica cómo la luz puede afectar al crecimiento de una planta y diseña una comparación sin inventar resultados.','Compararía plantas iguales con distinta cantidad de luz.'],
    ['Tecnología','Describe cómo comprobarías por qué una lámpara no enciende en un circuito de baja tensión, sin manipular una instalación de red.','Comprobaría primero la pila y después las conexiones.'],
  ]){
    const subject=store.createSubject({name,level:'3.º ESO',teacher:'',goals:'',color:'sage'}),connection={id:randomUUID(),subjectId:subject.id,provider:'moodle',siteUrl:'https://synthetic.example',siteName:'Synthetic',courseId:1,courseName:name,accountSalt:randomUUID(),accountFingerprint:'a'.repeat(64),enabled:true,autoMinutes:0,createdAt:new Date().toISOString(),lastSyncAt:null};
    store.saveLmsConnection(connection);store.applyMoodleBatch(connection.id,{scopes:{activities:'ok',resources:'ok',submissions:'ok',grades:'ok'},warnings:[],rows:[{remoteKey:'activity:1',data:{kind:'activity',moduleId:1,assignmentId:1,module:'assign',title:name,instructions,dueAt:null,url:'https://synthetic.example/mod/assign/view.php?id=1'}}]},{startedAt:new Date().toISOString(),trigger:'manual'});
    const item=store.snapshot().lmsItems.find(row=>row.subjectId===subject.id);
    const pack=await handlers.get('prepareStudyPack')({itemId:item.id,focus:'transfer'});
    assert.equal(new Set(pack.exercises.map(row=>row.statement)).size,3);
    const review=await handlers.get('reviewStudyAnswer')({packId:pack.id,exercise:0,answer});
    assert.ok(review.observations.every(row=>answer.includes(row.quote)));
    practice.push({subject:name,exercises:pack.exercises,review,groundedQuotes:true,distinctStatements:true});await write();console.log(`Real ${provider} practice: ${name}`);
  }
  if(!process.argv.includes('--practice-only'))for(const [name,font,text,expected]of[
    ['uncorrected-error','52px Arial','2 + 2 = 5',/2\+2=5/],
    ['fraction','46px Arial','3/4 + 1/4 = 1',/3\/4\+1\/4=1/],
    ['synthetic-handwriting','42px "Segoe Print"','x² - 5x + 6 = 0',/x\^2-5x\+6=0/],
  ]){
    const canvas=createCanvas(1000,260),context=canvas.getContext('2d');context.fillStyle='white';context.fillRect(0,0,1000,260);context.fillStyle='black';context.font=font;context.fillText(text,50,145);
    const image=canvas.encodeSync('jpeg');await writeFile(`test-results/formula-${name}.jpg`,image);
    const output=await model.complete([{role:'user',content:'Transcribe exactly the single equation in this synthetic test image. Preserve all numbers, operators, superscripts and errors. Do not solve or correct it. Return only the equation.'}],{image:{mime:'image/jpeg',base64:image.toString('base64')},maxTokens:300});
    const normalized=output.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g,'$1/$2').replace(/²|\^\{2\}/g,'^2').replace(/[\s$\\(){}]/g,'').replace(/[−–]/g,'-');
    assert.match(normalized,expected);vision.push({name,synthetic:true,font,expected:text,output,matched:true});await write();console.log(`Real local image input: ${name}`);
  }
  assert.ok(store.snapshot().estimates.every(row=>row.status==='unseen'));await write();
}finally{store.close();await model.shutdown();}
