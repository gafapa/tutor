import { useEffect, useState } from 'react';
import { Volume2, Square } from 'lucide-react';
export default function ReadingTools({language,inline=false}:{language:'es'|'gl'|'en';inline?:boolean}) {
  const [status,setStatus]=useState(''),[speaking,setSpeaking]=useState(false);
  useEffect(()=>{setSpeaking(false);setStatus('');window.speechSynthesis?.getVoices();return()=>window.speechSynthesis?.cancel();},[language]);
  function read() {
    const focused=document.activeElement;
    if(focused instanceof HTMLInputElement&&focused.type==='password'){setStatus('Selecciona primero el texto que quieres escuchar.');return;}
    const selected=focused instanceof HTMLTextAreaElement||focused instanceof HTMLInputElement ? focused.value.slice(focused.selectionStart??0,focused.selectionEnd??0) : window.getSelection()?.toString();
    const text=selected?.trim().slice(0,6000);
    if(!text){setStatus('Selecciona primero el texto que quieres escuchar.');return;}
    const engine=window.speechSynthesis;
    const voices=engine?.getVoices().filter(voice=>voice.localService&&voice.lang.toLowerCase().startsWith(language));
    if(!voices?.length){setStatus('No hay una voz local para este idioma. Añádela en la configuración de voz de Windows.');return;}
    engine.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.voice=voices[0];utterance.lang=voices[0].lang;
    utterance.onend=()=>setSpeaking(false);utterance.onerror=()=>{setSpeaking(false);setStatus('No se pudo leer la selección con la voz local.');};
    engine.speak(utterance);setSpeaking(true);setStatus('Leyendo la selección con una voz local.');
  }
  return <aside className={inline?'reading-tools-inline':'reading-tools'} aria-label="Ayuda de lectura"><button className="text-button" onMouseDown={event=>event.preventDefault()} onClick={read}><Volume2 size={16}/>Escuchar selección</button>{speaking&&<button className="text-button" onClick={()=>{window.speechSynthesis.cancel();setSpeaking(false);setStatus('Lectura detenida.');}}><Square size={15}/>Detener lectura</button>}<span role="status">{status}</span></aside>;
}
