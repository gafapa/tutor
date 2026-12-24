import { prepareTestWindow } from './test-profile.mjs';
import { _electron as electron } from 'playwright';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
const require=createRequire(import.meta.url),packaged=process.argv.includes('--packaged'),prefix=packaged?'packaged-':'';
const catalog={...JSON.parse(await readFile('src/locales/catalog.json','utf8')),...JSON.parse(await readFile('src/locales/overrides.json','utf8'))};
const root=resolve('.tools/interface-smoke',randomUUID());await mkdir(root,{recursive:true});await mkdir('test-results',{recursive:true});
const env={...process.env,TUTOR_DATA_DIR:root,TUTOR_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;
const app=await electron.launch({executablePath:packaged?resolve('release/win-unpacked/Tutor Local.exe'):require('electron'),args:packaged?[]:['.'],env,timeout:90000});let window;const errors=[];
try{
  window=await app.firstWindow();window.setDefaultTimeout(60000);window.on('pageerror',error=>errors.push(error.message));await prepareTestWindow(window);
  const subject=await window.evaluate(()=>window.tutor.createSubject({name:'Materia original sin traducir',course:'3.º',level:'ESO',teacher:'',goals:'',color:'sage'}));
  await window.evaluate(subjectId=>window.tutor.createConcept({subjectId,name:'Concepto original',description:'Source text unchanged',prerequisiteIds:[]}),subject.id);
  for(const language of ['gl','en']){
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1400,1000));
    await window.evaluate(language=>window.tutor.updateSettings({language,comfortableReading:true,reduceMotion:true}),language);await window.reload();
    await window.waitForFunction(language=>document.documentElement.lang===language,language);
    await window.getByRole('button',{name:catalog['Mi plan'][language].trim(),exact:true}).click();
    await window.getByRole('button',{name:catalog['Mi aprendizaje'][language].trim(),exact:true}).click();
    await window.getByText(catalog['Sin evidencias'][language].trim(),{exact:true}).first().waitFor();
    await window.getByRole('button',{name:catalog['Ajustes'][language].trim(),exact:true}).click();
    await window.getByLabel(catalog['Idioma de la interfaz'][language].trim(),{exact:true}).waitFor();
    assert.equal(await window.evaluate(()=>document.documentElement.classList.contains('comfortable-reading')&&document.documentElement.classList.contains('reduce-motion')),true);
    assert.equal((await window.evaluate(()=>window.tutor.snapshot())).subjects[0].name,subject.name);
    const motionLabel=catalog['Reducir animaciones'][language].trim();
    await window.getByText(motionLabel,{exact:true}).click();
    await window.waitForFunction(async()=>!(await window.tutor.snapshot()).settings.reduceMotion);
    await window.waitForFunction(()=>!Array.from(document.querySelectorAll('.interface-preferences input')).some(input=>input.disabled));
    await window.getByText(motionLabel,{exact:true}).click();
    await window.waitForFunction(async()=>(await window.tutor.snapshot()).settings.reduceMotion===true);
    assert.equal(await window.getByLabel(motionLabel,{exact:true}).isChecked(),true);
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1400,1000));
    await window.screenshot({path:`test-results/${prefix}interface-${language}-wide.png`});
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(600,800));
    assert.equal(await window.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await window.screenshot({path:`test-results/${prefix}interface-${language}-narrow.png`});
  }
  await window.evaluate(()=>{
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[{name:'Remote',lang:'en-US',localService:false},{name:'Local test voice',lang:'en-US',localService:true}],cancel(){},speak(utterance){window.spokenSelection={text:utterance.text,voice:utterance.voice.name};}}});
    window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
    const paragraph=document.createElement('p');paragraph.textContent='Synthetic selected source';document.querySelector('main')?.append(paragraph);
    const range=document.createRange();range.selectNodeContents(paragraph);window.getSelection().removeAllRanges();window.getSelection().addRange(range);
  });
  await window.getByRole('button',{name:catalog['Escuchar selección'].en.trim(),exact:true}).click();
  assert.deepEqual(await window.evaluate(()=>window.spokenSelection),{text:'Synthetic selected source',voice:'Local test voice'});
  await window.evaluate(()=>window.tutor.updateSettings({language:'es'}));await window.reload();
  await window.getByRole('button',{name:'Mi plan',exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  await writeFile(`test-results/${prefix}interface-verification.json`,JSON.stringify({checkedAt:new Date().toISOString(),packaged,languages:['es','gl','en'],sourceContentUnchanged:true,settingsPersistAfterReload:true,comfortableReading:true,reduceMotion:true,localVoicesOnly:true,syntheticSpeechEngine:true,narrowNoOverflow:true,errors},null,2));
  console.log('Interface languages, reading preferences, local-only speech and source preservation verified.');
}catch(error){await window?.screenshot({path:`test-results/${prefix}interface-failure.png`}).catch(()=>{});throw error;}finally{await app.close();}
