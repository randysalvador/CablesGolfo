import { Download } from 'lucide-react'
import { useApp } from '../lib/estado'
import { esIOS, useInstalar, yaInstalada } from '../lib/instalar'
import { useTema, type Tema } from '../lib/tema'

const TEMAS: [Tema, string][] = [['sistema', 'Igual que el dispositivo'], ['claro', 'Claro'], ['oscuro', 'Oscuro']]

export default function Ajustes() {
  const { repo, sesion } = useApp()
  const [tema, setTema] = useTema()
  const instalar = useInstalar()
  return (
    <>
      <h1>Ajustes</h1>
      <section>
        <h2 id="t-tema">Apariencia</h2>
        <div className="segmentos" role="radiogroup" aria-labelledby="t-tema">
          {TEMAS.map(([v, t]) => (
            <label key={v}><input type="radio" name="tema" checked={tema === v} onChange={() => setTema(v)} /><span>{t}</span></label>
          ))}
        </div>
      </section>
      <section>
        <h2>Instalar la aplicación</h2>
        {yaInstalada() ? <p>Ya la tienes instalada en este dispositivo.</p>
          : instalar ? <button className="btn" onClick={instalar}><Download size={18} />Instalar</button>
          : esIOS() ? <p>En iPhone o iPad abre esta página en Safari, toca Compartir y elige "Agregar a inicio".</p>
          : <p>Abre el menú del navegador (Chrome o Edge) y elige "Instalar aplicación". Si no aparece, es posible que ya esté instalada.</p>}
      </section>
      {!repo.esDemo && (
        <section><h2>Sesión</h2><p>{sesion.correo}</p><button className="btn plano" onClick={() => repo.salir()}>Cerrar sesión</button></section>
      )}
    </>
  )
}
