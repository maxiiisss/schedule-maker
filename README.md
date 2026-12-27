# Sin Topes

Planificador de horarios semanales para estudiantes universitarios. En Chile, un «tope» es el choque entre dos ramos que caen a la misma hora: la idea es armar la semana sin ninguno. Pones tus ramos en una grilla, la guardas en tu dispositivo, la compartes con un enlace corto y la comparas con la de tus compañeros para encontrar las horas en que todos están libres.

**En producción:** <https://schedule-maker-gray.vercel.app>

## ✨ Qué puedes hacer

**Armar tu horario**
- Agregar ramos con nombre, sala, horario, días y color. Cada ramo puede tener varios horarios (por ejemplo, cátedra y laboratorio): elige el ramo con los chips de arriba del formulario.
- Escribir las horas en formato 24 h con precisión de minuto. En el celular basta con `1030`, `930` o `9`: se convierten solas en `10:30`, `09:30` y `09:00`.
- Cualquier hora del día (00:00 a 23:59). La grilla muestra de 08:00 a 22:00 y se amplía sola para incluir los ramos fuera de ese rango.
- Ver la semana completa o un solo día, con o sin fin de semana. La grilla marca el día de hoy y la hora actual.
- Los ramos que se superponen se reparten lado a lado.
- Resaltar un ramo para ver todos sus bloques, y deshacer cuando eliminas un ramo o limpias el horario.

**Guardar**
- Se guarda solo en el navegador y se recupera al volver. Con una cuenta, también se guarda en ella, se ve en todos tus dispositivos y puedes tener varios, incluidos los que otras personas te compartan.
- Descargar una **captura PNG**, un **respaldo JSON**, o restaurar desde un respaldo.

**Compartir**
- El botón **Compartir** crea un enlace corto (`/v/<id>`) listo para WhatsApp, con vista previa. Se puede ponerle un nombre al horario («Primer semestre 2026») y desactivar el enlace cuando quieras.
- Quien abre el enlace ve el horario en solo lectura y puede **agregarlo al suyo** (suma los ramos sin borrar los que ya tiene y omite los repetidos), **compararlo** con el suyo o **reemplazar** el suyo. Sirve también para pasar tu horario del computador al celular.

**Comparar**
- Con **Comparar** ves tu horario junto al de hasta 5 personas, cada una con su color, y la grilla marca las **horas libres en común** y el mejor hueco. Cada horario se puede renombrar, ocultar y quitar.

**En el celular**
- Encabezado de una fila, menús emergentes, botón flotante para agregar ramo y hojas inferiores que se cierran arrastrando.
- Funciona también en horizontal, sin zoom accidental y sin que la página se mueva detrás de una hoja abierta.

## 🚀 Inicio rápido

### Requisitos
- Node.js 20.9 o superior
- pnpm (también funciona con npm)

### Instalación

```bash
git clone https://github.com/maxiiisss/schedule-maker.git
cd schedule-maker

pnpm install
pnpm dev
```

Abre [http://localhost:3000](http://localhost:3000). No necesitas configurar nada para probar la app: sin variables de entorno, compartir usa un almacenamiento en memoria que se borra al reiniciar.

## 🧪 Desarrollo

```bash
pnpm typecheck           # revisar tipos
pnpm test                # pruebas del dominio (Vitest)
pnpm build               # construir para producción
pnpm start               # servir la versión construida
```

Las pruebas cubren la lógica de `lib/schedule/` (horas, topes, columnas, mezcla, comparación y validación). GitHub Actions corre tipos, pruebas y build en cada PR hacia `develop` y `main`. No hay linter. Más comandos en [COMMANDS.md](COMMANDS.md).

## 🌐 Compartir por enlace (Upstash Redis)

Los enlaces se guardan en **Upstash Redis**. Para que funcionen fuera de tu computador:

1. Instala la integración de **Upstash** desde el Marketplace de Vercel, en el proyecto. Define `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` (ver [.env.example](.env.example)). Márcalas para Production y Preview.
2. Vuelve a desplegar: las variables nuevas no se aplican a despliegues ya hechos.

Sin esas variables, en desarrollo se usa memoria y en producción `POST /api/share` responde 503 (el resto de la app funciona).

Cómo se comporta:
- Caducan a los **90 días sin visitas** (cada visita los renueva).
- El id es aleatorio de 10 caracteres y las páginas llevan `noindex`. Quien creó el enlace guarda un token secreto en su navegador para poder desactivarlo; en el servidor solo queda su hash.
- La API valida el horario con las mismas reglas del formulario, limita el tamaño (60 ramos, textos de 80 caracteres) y permite 10 peticiones por minuto por IP.
- La vista previa de cada enlace se genera en `app/v/[id]/opengraph-image.tsx`, y la de la página principal en `app/opengraph-image.tsx`.

## 👤 Cuentas opcionales (Supabase)

La app funciona completa sin cuenta. El registro y el inicio de sesión con correo y contraseña aparecen solo si `NEXT_PUBLIC_ACCOUNTS=on` y están definidas `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. El interruptor va aparte porque la integración de Supabase agrega las otras dos a Vercel por su cuenta.

Con las cuentas encendidas, la primera visita a `/` sin nada guardado va una sola vez a `/login`, con la opción «Seguir sin cuenta». Los buscadores no se redirigen. «Mantener la sesión iniciada» viene desmarcada: si nadie la marca, la sesión termina al cerrar el navegador y su horario se quita de ese dispositivo al volver a abrir la app.

Para probar en local (necesita Docker): `npx supabase start`, copia la URL y la clave `sb_publishable_…` a `.env.local` junto con `NEXT_PUBLIC_ACCOUNTS=on`, y corre la app en el puerto 3000. Los correos no se envían: se ven en http://127.0.0.1:54324.

En el proyecto de Supabase en la nube hay que configurar a mano, dentro de Authentication:
1. **Site URL:** la dirección pública de la app.
2. **Emails:** los asuntos de `supabase/config.jsonc` y las plantillas de `supabase/templates/`. Sin ellas, los correos llevan un enlace en vez del código que pide la app.
3. **SMTP propio:** Resend con un dominio verificado, o Gmail con una contraseña de aplicación si no hay dominio. El envío incluido solo manda 2 correos por hora y a miembros del equipo.
4. Confirmación de correo activada, contraseñas de al menos 8 caracteres y códigos (**Email OTP length**) de 6 números que vencen en 15 minutos (**Email OTP expiration**, 900 segundos). Activa también **Secure password change**: así una sesión abierta hace más de un día no basta para cambiar la contraseña.
5. **Tablas:** ejecuta en el SQL Editor los archivos de `supabase/migrations/`, en orden. Cada persona solo puede leer y cambiar sus propios horarios. `delete_account` permite eliminar la propia cuenta sin usar la clave secreta, y pide haber escrito un código enviado al correo en los últimos 10 minutos. La cuenta queda desactivada: si la persona inicia sesión la recupera, y si no, una tarea diaria (`pg_cron`) la borra para siempre a los 6 meses.
6. Confirmación de teléfono activada, aunque no se usen teléfonos: apagada, el registro revela qué correos ya tienen cuenta.
7. **CAPTCHA:** crea un widget de Cloudflare Turnstile en modo Managed para tu dominio. La clave del sitio va en `NEXT_PUBLIC_TURNSTILE_SITE_KEY`; la secreta, solo en **Authentication → Attack Protection** de Supabase. Publica primero la app con la clave del sitio y activa después la protección: al revés, nadie podría entrar. Para probar en local sirven las [claves de prueba](https://developers.cloudflare.com/turnstile/troubleshooting/testing/).

## 🛠️ Tecnologías

- **Next.js 16** (App Router, Turbopack), **React 19** y **TypeScript**
- **Tailwind CSS 4** y componentes basados en shadcn / Base UI
- **Lucide React** para los íconos
- **html-to-image** para la captura PNG
- **Upstash Redis** (`@upstash/redis`, `@upstash/ratelimit`) para los enlaces compartidos
- **Supabase** (`@supabase/ssr`) para las cuentas opcionales
- **Vercel** para el despliegue

## 📁 Estructura

```
app/
├── page.tsx, layout.tsx          # Página principal y metadatos
├── v/[id]/                       # Página pública de un horario compartido (+ vista previa)
├── api/share/                    # Crear, leer y desactivar enlaces
├── not-found.tsx                 # 404 propio
├── icon.svg, apple-icon.png, favicon.ico, opengraph-image.tsx, robots.ts, sitemap.ts
components/
├── schedule/                     # Grilla, bloques, formulario, diálogos, menús y modal
├── share/                        # Panel para compartir y vista de solo lectura
├── compare/                      # Diálogo y barra para comparar horarios
└── ui/                           # Botón base
hooks/                            # Estado del horario, vista, personas, hora actual, bloqueo de scroll
lib/
├── schedule/                     # Dominio: tipos, validación, tiempo, colores, comparación, mezcla
└── share/                        # Esquema, ids, almacenamiento (Upstash) y cliente de la API
```

## 📝 Notas técnicas

- **Qué se guarda en el navegador** (`localStorage`): `schedule:v1` (tu horario), `schedule:view:v1` (vista elegida), `schedule:people:v1` (horarios que comparas), `schedule:share:v1` y `schedule:share-title` (tu último enlace). Nada de esto sale del dispositivo, salvo el horario que decides compartir y, si entras a una cuenta, tu horario. En ese caso `schedule:account` recuerda cuál es y cómo estaba la última vez que se guardó.
- **Horas:** un ramo debe terminar el mismo día que empieza. Las horas libres en común cuentan solo en los días en que alguien tiene clases, con huecos de al menos 30 minutos.
- **Los horarios que comparas son una copia** del momento en que se compartieron. Si alguien cambia el suyo, hay que agregar su enlace nuevo.
- **Horarios en la cuenta:** la copia del navegador es siempre la que se ve, así que todo funciona sin conexión; [schedule-sync.ts](lib/account/schedule-sync.ts) la iguala con la de la cuenta. Si dos dispositivos cambian el mismo horario, se combinan ramo por ramo. Al salir, el horario de la cuenta se quita del navegador.
- **Zoom desactivado en celulares a propósito** (pellizco y doble toque). Reduce la accesibilidad para quien necesita ampliar la página; se revierte en `app/layout.tsx`.
- La dirección pública del sitio (canonical, `sitemap.xml`, vista previa) sale de `VERCEL_PROJECT_PRODUCTION_URL`, que Vercel define solo; en local se usa `http://localhost:3000`.

## 🌿 Ramas y publicación

- `develop` es la rama de trabajo y `main` es lo que está desplegado en producción.
- Cada cambio va en una rama propia hacia `develop`; para publicar se abre un PR de `develop` a `main`.
- El código, los nombres de rama y los comentarios van en inglés; los textos de la interfaz están en español.

## 📄 Licencia

Proyecto personal. Libre para usar y modificar.
