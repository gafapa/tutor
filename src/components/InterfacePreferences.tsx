import { useState } from 'react';
import type { PageProps } from '../ui';
import { errorMessage } from '../ui';
export default function InterfacePreferences({data,refresh,notify,compact=false}:Pick<PageProps,'data'|'refresh'|'notify'>&{compact?:boolean}) {
  const [busy,setBusy]=useState(false);
  async function save(input:{language?:'es'|'gl'|'en';comfortableReading?:boolean;reduceMotion?:boolean}) {
    setBusy(true);try{await window.tutor.updateSettings(input);await refresh();}catch(error){notify(errorMessage(error),true);}finally{setBusy(false);}
  }
  const selector=<label>Idioma de la interfaz<select aria-label="Idioma de la interfaz" disabled={busy} value={data.settings.language??'es'} onChange={event=>void save({language:event.target.value as 'es'|'gl'|'en'})}><option value="es">Español</option><option value="gl">Galego</option><option value="en">English</option></select></label>;
  if(compact)return <div className="setup-actions">{selector}</div>;
  return <section className="settings-card interface-preferences"><h2>Idioma y lectura</h2>{selector}<p>Los originales de Moodle y tus trabajos conservan su idioma.</p><label className="toggle-row"><span className="toggle-label">Lectura con más espacio</span><input type="checkbox" disabled={busy} checked={data.settings.comfortableReading??false} onChange={event=>void save({comfortableReading:event.target.checked})}/><span className="toggle" aria-hidden="true"/></label><label className="toggle-row"><span className="toggle-label">Reducir animaciones</span><input type="checkbox" disabled={busy} checked={data.settings.reduceMotion??false} onChange={event=>void save({reduceMotion:event.target.checked})}/><span className="toggle" aria-hidden="true"/></label><p>Selecciona un fragmento y usa «Escuchar selección» para leerlo con una voz local disponible en Windows.</p></section>;
}
