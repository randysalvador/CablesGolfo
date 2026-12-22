import { useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AirVent, Building2, FileSpreadsheet, LayoutDashboard, Settings } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { crearRepo, type Repo, type Sesion } from './lib/repo'
import { Proveedor, useApp } from './lib/estado'
import { useTema } from './lib/tema'
import Panel from './paginas/Panel'
import Equipos from './paginas/Equipos'
import Detalle from './paginas/Detalle'
import Clientes from './paginas/Clientes'
import Reportes from './paginas/Reportes'
import Ajustes from './paginas/Ajustes'
import Entrar from './paginas/Entrar'

const MENU = [
  ['/', 'Panel', LayoutDashboard],
  ['/equipos', 'Equipos', AirVent],
  ['/clientes', 'Clientes', Building2],
  ['/reportes', 'Reportes', FileSpreadsheet],
  ['/ajustes', 'Ajustes', Settings],
] as const

function Marco() {
  const { repo } = useApp()
  return (
    <div className="marco">
      <nav aria-label="Principal">
        <div className="logo"><img src="/favicon.svg" alt="" width={32} height={32} />Climas</div>
        {MENU.map(([a, texto, Icono]) => (
          <NavLink key={a} to={a} end={a === '/'}><Icono size={22} /><span>{texto}</span></NavLink>
        ))}
      </nav>
      <main>
        {repo.esDemo && <p className="demo">Modo de prueba: los datos se guardan solo en este navegador.</p>}
        <Outlet />
      </main>
    </div>
  )
}

function VersionNueva() {
  const { needRefresh: [hay], updateServiceWorker } = useRegisterSW()
  return hay ? <div className="version"><span>Hay una versión nueva.</span><button className="btn chico" onClick={() => updateServiceWorker(true)}>Actualizar</button></div> : null
}

export default function App() {
  useTema()
  const [repo, setRepo] = useState<Repo | null | undefined>()
  const [sesion, setSesion] = useState<Sesion | null | undefined>()
  useEffect(() => void crearRepo().then(setRepo), [])
  // Se conserva el mismo objeto si el usuario no cambió: renovar el token no debe recargar todo.
  useEffect(() => repo?.observarSesion((s) => setSesion((a) => (a && s && a.correo === s.correo ? a : s))), [repo])

  let contenido
  if (repo === null)
    contenido = <div className="centro"><h1>Falta conectar la base de datos</h1><p>Captura VITE_SUPABASE_URL y VITE_SUPABASE_KEY en Cloudflare (Build variables) y vuelve a publicar. Los pasos están en el archivo README.</p></div>
  else if (!repo || sesion === undefined) contenido = <div className="centro"><p>Cargando…</p></div>
  else if (!sesion) contenido = <Entrar repo={repo} />
  else
    contenido = (
      <Proveedor key={sesion.correo} repo={repo} sesion={sesion}>
        <BrowserRouter>
          <Routes>
            <Route element={<Marco />}>
              <Route index element={<Panel />} />
              <Route path="equipos" element={<Equipos />} />
              <Route path="equipos/:id" element={<Detalle />} />
              <Route path="clientes" element={<Clientes />} />
              <Route path="reportes" element={<Reportes />} />
              <Route path="ajustes" element={<Ajustes />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </Proveedor>
    )
  return <>{contenido}<VersionNueva /></>
}
