import { useState, type FormEvent } from 'react'
import type { Repo } from '../lib/repo'
import { Campo } from '../componentes/base'

export default function Entrar({ repo }: { repo: Repo }) {
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setOcupado(true)
    setError('')
    try {
      await repo.entrar(correo.trim(), clave)
    } catch (err) {
      setError((err as Error).message)
      setOcupado(false)
    }
  }
  return (
    <main className="entrar">
      <img src="/favicon.svg" alt="" width={56} height={56} />
      <h1>Control de mantenimiento de climas</h1>
      <form onSubmit={enviar}>
        <Campo etiqueta="Correo"><input type="email" required autoComplete="username" value={correo} onChange={(e) => setCorreo(e.target.value)} /></Campo>
        <Campo etiqueta="Contraseña"><input type="password" required autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} /></Campo>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={ocupado}>{ocupado ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  )
}
