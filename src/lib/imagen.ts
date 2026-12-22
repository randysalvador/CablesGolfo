const LADO_MAXIMO = 1600

/** Reduce la foto antes de subirla: de varios MB a unos cientos de KB. */
export async function comprimir(archivo: File): Promise<Blob> {
  let img: ImageBitmap
  try {
    img = await createImageBitmap(archivo)
  } catch {
    throw new Error(`No se pudo leer "${archivo.name}". Usa una imagen JPG o PNG.`)
  }
  const escala = Math.min(1, LADO_MAXIMO / Math.max(img.width, img.height))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(img.width * escala)
  lienzo.height = Math.round(img.height * escala)
  const ctx = lienzo.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, lienzo.width, lienzo.height)
  ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height)
  img.close()
  return new Promise((ok, mal) =>
    lienzo.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo procesar la imagen.'))), 'image/jpeg', 0.8),
  )
}
