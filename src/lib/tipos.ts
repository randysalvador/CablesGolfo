export interface Cliente {
  id: string
  nombre: string
  contacto: string
  telefono: string
  correo: string
  direccion: string
}

export interface Equipo {
  id: string
  cliente_id: string
  codigo: string
  ubicacion: string
  marca: string
  intervalo_meses: number
  /** Fecha acordada a mano. Si está vacía se usa último servicio + intervalo. */
  fecha_programada: string | null
  contactado_en: string | null
  confirmado: boolean
  observaciones: string
  activo: boolean
}

export interface Foto {
  ruta: string
  momento: 'antes' | 'despues'
}

export interface Mantenimiento {
  id: string
  equipo_id: string
  fecha: string
  responsable: string
  /** Números de las actividades de la lista que ya se verificaron. */
  actividades: number[]
  refacciones: string
  costo: number | null
  recibio: string
  observaciones: string
  fotos: Foto[]
}

export interface Datos {
  clientes: Cliente[]
  equipos: Equipo[]
  mantenimientos: Mantenimiento[]
}

export interface FotoNueva {
  blob: Blob
  momento: Foto['momento']
}

export const ACTIVIDADES: { n: number; nombre: string; detalle: string }[] = [
  { n: 1, nombre: 'Inspección inicial', detalle: 'Estado general, enfriamiento, ruidos, vibración y fugas' },
  { n: 2, nombre: 'Desenergización segura', detalle: 'Aislamiento eléctrico y controles de seguridad antes de intervenir' },
  { n: 3, nombre: 'Limpieza profunda', detalle: 'Filtros, serpentín evaporador, condensador y gabinete' },
  { n: 4, nombre: 'Sistema de drenaje', detalle: 'Limpieza y desobstrucción de charola y tubería' },
  { n: 5, nombre: 'Componentes eléctricos', detalle: 'Conexiones, terminales, consumo eléctrico y capacitor según aplique' },
  { n: 6, nombre: 'Ventiladores y motores', detalle: 'Limpieza, soportes, rodamientos y funcionamiento' },
  { n: 7, nombre: 'Circuito de refrigeración', detalle: 'Evaluación de presión/temperatura y fugas; no recargar sin diagnóstico' },
  { n: 8, nombre: 'Prueba operativa final', detalle: 'Temperatura de salida, drenaje, arranque y funcionamiento' },
  { n: 9, nombre: 'Cierre documental', detalle: 'Orden de servicio, fotografías antes/después, hallazgos y firma' },
]
