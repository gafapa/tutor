import test from 'node:test';
import assert from 'node:assert/strict';
import { interfaceCopy } from '../scripts/interface-copy.mjs';
import { t, setInterfaceLanguage } from '../src/i18n';
import { readdir, readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import ts from 'typescript';

test('build-time localization only wraps authored interface literals and keeps runtime learner text and machine attributes untouched',()=>{
  const result=interfaceCopy(`const NAV=[{id:'home',label:'Mi seguimiento'}]; function View({student}){return <div className="button primary" data-id="one"><h1>Mi espacio</h1><p>{student.name}</p><label>Idioma<select aria-label="Idioma de la interfaz" name="language"><option value="es">Español</option></select></label></div>}`, 'D:/Proyectos/herramientas/tutor/src/Test.tsx');
  assert.ok(result.code.includes('get label()')); assert.ok(result.code.includes("id:'home'"));
  assert.ok(result.code.includes('className="button primary"')); assert.ok(result.code.includes('{student.name}'));
  assert.ok(result.keys.includes('Mi espacio')); assert.ok(!result.keys.includes('button primary'));
  assert.ok(result.code.includes('aria-label={__tutorTranslate('));
});

test('generated translation calls cannot be shadowed by callback variables or existing translator identifiers',()=>{
  const source=`const __tutorTranslate='existing'; function View(){return ['original'].map(t=><p>{t} Mi plan</p>);}`;
  const result=interfaceCopy(source,resolve('src/Test.tsx'));
  assert.ok(result.code.includes('t as __tutorTranslate_'));
  const code=ts.transpileModule(result.code.replace(/^import[^\n]+\n/,''),{compilerOptions:{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2022}}).outputText;
  const nodes=Function('__tutorTranslate_','React',`${code}; return View();`)((value:string)=>value,{createElement:(_tag:unknown,_props:unknown,...children:unknown[])=>children});
  assert.deepEqual(nodes,[['original',' Mi plan']]);
});

test('every authored interface message has both translations and preserves numbered placeholders',async()=>{
  const catalog=JSON.parse(await readFile('src/locales/catalog.json','utf8')),overrides=JSON.parse(await readFile('src/locales/overrides.json','utf8'));
  const keys=new Set<string>();
  async function collect(directory:string){for(const entry of await readdir(directory,{withFileTypes:true})){const path=join(directory,entry.name);if(entry.isDirectory())await collect(path);else if(entry.name.endsWith('.tsx'))for(const key of interfaceCopy(await readFile(path,'utf8'),resolve(path)).keys)keys.add(key);}}
  await collect('src');
  const placeholders=(value:string)=>[...value.matchAll(/\{\d+\}/g)].map(row=>row[0]).sort();
  const missing:string[]=[];
  for(const key of keys){const row=overrides[key.trim()]??catalog[key];if(!row?.en?.trim()||!row?.gl?.trim()){missing.push(key);continue;}for(const language of ['en','gl'])assert.deepEqual(placeholders(row[language]),placeholders(key),key);}
  assert.deepEqual(missing,[]);
});

test('localization preserves unknown original content and placeholder values without interpreting them as markup',()=>{
  setInterfaceLanguage('en');assert.equal(t('Unknown original {0}', ['<script>']), 'Unknown original <script>');
  assert.equal(t(' Mi plan '),' My plan ');
  setInterfaceLanguage('gl');assert.equal(t('Materiales'),'Materiais');assert.equal(t('Mis tarjetas'),'As miñas tarxetas');
  setInterfaceLanguage('es');assert.equal(t('Mi seguimiento'),'Mi seguimiento');
});
