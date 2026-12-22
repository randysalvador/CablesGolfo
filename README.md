# Climas: control de mantenimiento

Aplicación web instalable (PWA) para celular y computadora: varios clientes, equipos, historial de servicios con fotos, reportes en Excel, modo oscuro y aviso por correo 7 días antes del siguiente mantenimiento.

React 19, Vite 7, TypeScript, Supabase (datos, usuarios y fotos), Cloudflare Workers (publicación y tarea diaria) y Resend (correo).

> **Datos del cliente:** este repositorio es público, así que no incluye los equipos reales. El archivo `supabase/02_datos_iniciales.sql` con los datos de Cables del Golfo se queda solo en tu PC (está en `.gitignore`). Los datos de `src/demo` y `pruebas/` son ficticios.

## 1. Probar en tu PC

Necesitas Node.js 22.12 o superior.

```bash
npm install
npm run dev
```

Abre http://localhost:5173. Sin configurar nada entra en **modo de prueba** con datos de ejemplo; lo que captures queda solo en ese navegador.

## 2. Base de datos (Supabase)

1. Crea un proyecto en https://supabase.com.
2. En **SQL Editor** ejecuta, en este orden:
   - `supabase/01_esquema.sql` (tablas, permisos y espacio para fotos)
   - `supabase/02_datos_iniciales.sql` (tus equipos reales; está solo en tu PC)
   - `supabase/04_acceso_clientes.sql` (cuentas de cliente)
   - `supabase/06_cliente_edita.sql` (permite que un cliente edite lo de su empresa)
3. En **Authentication > Sign In / Providers** desactiva *Allow new users to sign up*. Así nadie puede crearse una cuenta sola.
4. En **Authentication > URL Configuration** pon en *Site URL* la dirección que te dé Cloudflare (paso 4).

### Cuentas

Para cada persona: **Authentication > Users > Add user > Create new user**, con correo y contraseña, y marca *Auto Confirm User*. Luego:

| Quién | Archivo | Qué puede hacer |
|---|---|---|
| Tu equipo | `03_agregar_usuario.sql` (cambia el correo) | Ver y editar todo, de todos los clientes |
| Tu cliente | `05_agregar_cliente.sql` con `false` (cambia el correo y el nombre del cliente) | Ver solo los equipos, servicios y fotos de su empresa, y descargar su Excel. No puede cambiar nada |
| Tu cliente, con edición | `05_agregar_cliente.sql` con `true` | Además registra servicios, sube fotos, edita y agrega equipos y cambia sus datos de contacto, solo de su empresa. No crea ni borra clientes |

Sin este paso la cuenta entra, pero ve el mensaje "todavía no tiene acceso".

## 3. GitHub

El código ya está en `https://github.com/randysalvador/CablesGolfo`. Cada `git push` a `main` publica la versión nueva en Cloudflare.

## 4. Publicar en Cloudflare

1. En https://dash.cloudflare.com: **Workers & Pages > Create > Import a repository**, conecta GitHub y elige `CablesGolfo`.
2. Configuración del proyecto:
   - **Project name:** `cables-golfo` (debe ser igual a `name` en `wrangler.jsonc`)
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
3. En **Advanced settings > Build variables** (se usan al compilar la app):

| Variable | De dónde sale |
|---|---|
| `VITE_SUPABASE_URL` | Supabase, *Project Settings > API*: URL del proyecto |
| `VITE_SUPABASE_KEY` | Supabase, clave *publishable* (o *anon*) |

4. **Deploy**. Al terminar, Cloudflare te da la dirección: `https://cables-golfo.<tu-subdominio>.workers.dev`. Esa es la que compartes.
5. Después, en el Worker, **Settings > Variables and Secrets** (las usa el correo diario). Marca como *Secret* las que dicen secreto:

| Variable | Tipo | De dónde sale |
|---|---|---|
| `SUPABASE_URL` | Texto | La misma URL de Supabase |
| `SUPABASE_SECRET_KEY` | **Secret** | Supabase, clave *secret* (o *service_role*). Nunca le pongas prefijo `VITE_` |
| `CRON_SECRET` | **Secret** | Texto aleatorio largo que tú inventas |
| `RESEND_API_KEY` | **Secret** | https://resend.com, API Keys |
| `AVISOS_REMITENTE` | Texto | `Climas <onboarding@resend.dev>` para pruebas |
| `AVISOS_CORREO` | Texto | Quién recibe los avisos, separados por coma |
| `APP_URL` | Texto | La dirección del paso 4 |

Si cambias una **Build variable**, vuelve a publicar (*Deployments > Retry build*, o un `git push`). Las del paso 5 se aplican al guardarlas.

## 5. Compartir con el cliente

1. Crea su cuenta y ejecuta `05_agregar_cliente.sql` (sección 2).
2. Mándale la dirección de Cloudflare con su correo. La contraseña compártela por otro medio, o pídele que la cambie al entrar.

## 6. Recordatorios

Cada día a las 8:00 (hora del centro de México) se revisan las fechas y se envía **un solo correo** con todo lo pendiente. Se repite a diario hasta que alguien use **Confirmar fecha**. Si la fecha pasa sin registrar el servicio, vuelve a avisar. Los avisos van solo a `AVISOS_CORREO`, no a los clientes.

Con `onboarding@resend.dev` solo puedes enviarte correos a la dirección con la que abriste Resend. Para avisar a más personas verifica un dominio propio en Resend y cambia `AVISOS_REMITENTE`.

Para probarlo sin esperar:

```bash
curl -H "Authorization: Bearer TU_CRON_SECRET" https://cables-golfo.TU-SUBDOMINIO.workers.dev/api/recordatorios
```

## 7. Instalar como aplicación

- **Windows, Mac o Android:** Ajustes > Instalar (Chrome o Edge).
- **iPhone o iPad:** en Safari, Compartir > Agregar a inicio.

La aplicación abre sin internet, pero para ver y guardar datos necesita conexión.

## Límites de los planes gratuitos

- **Cloudflare Workers:** 100,000 visitas al día; permite uso comercial.
- **Supabase:** 1 GB para fotos, y una semana sin actividad pausa el proyecto (se reactiva desde el panel).
- **Resend:** sin dominio propio verificado, los correos solo llegan a la dirección de tu cuenta.

## Dónde está cada cosa

| Ruta | Contenido |
|---|---|
| `src/lib/fechas.ts` | Regla de los 6 meses y los 7 días de aviso |
| `src/lib/excel.ts` | Reporte de Excel |
| `src/lib/repoSupabase.ts` | Lectura y guardado de datos y fotos |
| `src/paginas/` | Pantallas |
| `worker/index.ts` | Worker de Cloudflare: sirve la app y envía el correo diario |
| `wrangler.jsonc` | Nombre del Worker y horario del correo |
| `vite.config.ts` | Nombre, colores e iconos de la PWA |
| `supabase/` | Tablas y permisos |
| `pruebas/` | Pruebas automáticas: `npm test` |

`npm audit` reporta alertas en componentes internos de ExcelJS y Workbox. Son partes para Node que no llegan al navegador; aquí ExcelJS solo crea archivos, no abre archivos ajenos. No uses `npm audit fix --force`: cambia a versiones viejas e incompatibles.
