import type { Metadata } from "next"
import Link from "next/link"

import { LeaveLink } from "@/components/account/leave-link"
import { Logo } from "@/components/schedule/schedule-sidebar"
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site"
import { ACCOUNTS_ENABLED } from "@/lib/supabase/config"

export const metadata: Metadata = {
  title: "Aviso de privacidad",
  description: "Qué datos guarda Sin Topes, para qué, por cuánto tiempo y cómo pedir que se borren.",
  alternates: { canonical: "/privacy" },
}

/** Change it whenever the text changes: people must be able to tell which version they read. */
const VERSION = "27 de diciembre de 2026"

// The parts about accounts only show while accounts can be created.
export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-[calc(65ch+4rem)] px-4 pb-16 sm:px-8">
      <nav aria-label="Navegación" className="flex items-center justify-between gap-3 pt-3 sm:pt-6">
        <Link
          href="/"
          className="flex h-11 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Logo />
          <span className="text-[15px] font-semibold tracking-tight">{SITE_NAME}</span>
        </Link>
        <LeaveLink />
      </nav>

      <main className="pt-8 text-base leading-relaxed text-pretty sm:pt-12">
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-balance">Aviso de privacidad</h1>
        <p className="mt-2 text-sm text-muted-foreground">Versión del {VERSION}</p>
        <p className="mt-6">
          {SITE_NAME} guarda solo lo necesario para funcionar. No vendemos tus datos, no mostramos publicidad y no
          tomamos decisiones automáticas sobre ti.
        </p>

        <Section title="Quién responde por tus datos">
          <p>
            El responsable es {SITE_NAME}. Para cualquier pregunta o solicitud sobre tus datos, escribe a <Contact />.
          </p>
        </Section>

        <Section title="Qué datos guardamos">
          <Terms>
            <Term name="En tu dispositivo">
              Tu horario, tus preferencias, los enlaces que creaste y los horarios que comparaste quedan en tu
              navegador. Si no compartes{ACCOUNTS_ENABLED ? " ni tienes cuenta" : ""}, tu horario no sale de ahí.
            </Term>
            <Term name="Enlaces compartidos">
              Al crear un enlace guardamos el nombre que escribas y los ramos, horas y salas de ese horario. Cualquiera
              que tenga el enlace puede verlos.
            </Term>
            {ACCOUNTS_ENABLED ? (
              <Term name="Cuenta (opcional)">
                Tu correo, tus horarios y tu contraseña, guardada de forma que nadie puede leerla. También la fecha, la
                dirección IP y el navegador de cada sesión, y cookies para mantenerla abierta.
              </Term>
            ) : null}
            <Term name="Visitas">
              Estadísticas sin cookies: qué página se visitó, incluidos los enlaces compartidos, desde qué sitio se
              llegó, el país y el tipo de dispositivo. Los servidores también reciben tu dirección IP, que usamos para
              frenar abusos.
            </Term>
          </Terms>
        </Section>

        <Section title="Para qué los usamos">
          <p>
            {ACCOUNTS_ENABLED
              ? "Para guardar y mostrar tus horarios, enviarte los códigos de tu cuenta, "
              : "Para mostrar los horarios que compartes, "}
            proteger la app y saber cuánto se usa.
          </p>
          <p>
            {ACCOUNTS_ENABLED ? "La cuenta y los enlaces existen" : "Los enlaces existen"} porque tú decides crearlos, y
            puedes cambiar de opinión cuando quieras. La seguridad y las estadísticas se basan en nuestro interés en que
            la app funcione bien.
          </p>
        </Section>

        <Section title="Cuánto tiempo los guardamos">
          <Terms>
            <Term name="En tu dispositivo">Hasta que los borres o limpies los datos del navegador.</Term>
            <Term name="Enlaces compartidos">
              Hasta que desactives el enlace desde Compartir, o hasta que pasen 90 días sin que nadie lo abra.
            </Term>
            {ACCOUNTS_ENABLED ? (
              <Term name="Cuenta">
                Mientras la tengas. Si la eliminas, queda desactivada durante 6 meses por si te arrepientes: al entrar
                de nuevo la recuperas. Si no entras, la cuenta y sus horarios se borran para siempre. Para que se borren
                antes, escríbenos. Los enlaces que compartiste no se borran con la cuenta: desactívalos aparte.
              </Term>
            ) : null}
          </Terms>
        </Section>

        <Section title="Quién más los recibe">
          <p>Usamos estos servicios, que tratan los datos solo para que la app funcione:</p>
          <Terms>
            <Term name="Vercel">Publica la página y mide las visitas.</Term>
            <Term name="Upstash">Guarda los enlaces compartidos.</Term>
            {ACCOUNTS_ENABLED ? (
              <>
                <Term name="Supabase">Guarda las cuentas y sus horarios, en Estados Unidos.</Term>
                <Term name="Google (Gmail)">Envía los correos con los códigos.</Term>
                <Term name="Cloudflare">
                  Comprueba que eres una persona cuando usas los formularios de la cuenta. Para eso recibe tu dirección
                  IP y datos de tu navegador.
                </Term>
              </>
            ) : null}
          </Terms>
          <p>
            Son empresas extranjeras, así que tus datos pueden guardarse fuera de Chile, en países con reglas de
            protección distintas. También los entregaríamos si una autoridad lo exige por ley.
          </p>
        </Section>

        <Section title="Cómo los protegemos">
          <p>
            La conexión siempre va cifrada y los enlaces tienen direcciones al azar que no aparecen en los buscadores.
            {ACCOUNTS_ENABLED
              ? " Cada cuenta solo puede leer sus propios horarios. Quien administra la app puede acceder a la base de datos, y solo lo hace para mantenerla o ayudarte."
              : ""}
          </p>
        </Section>

        <Section title="Tus derechos">
          <p>Puedes pedirnos, gratis:</p>
          <ul className="grid list-disc gap-1.5 pl-5 marker:text-muted-foreground">
            <li>saber qué datos tuyos tenemos y recibir una copia,</li>
            <li>corregirlos o borrarlos,</li>
            <li>dejar de usarlos, o pausar su uso mientras revisamos tu solicitud.</li>
          </ul>
          <p>
            Varias cosas las haces directo en la app: descargar un respaldo desde Exportar, desactivar un enlace desde
            Compartir{ACCOUNTS_ENABLED ? " y eliminar tu cuenta desde Mi cuenta" : ""}. Para lo demás, escribe a{" "}
            <Contact />. Podemos pedirte que confirmes que los datos son tuyos.
          </p>
          <p>
            Te responderemos dentro del plazo que fija la ley chilena. Si no lo hacemos o no estás de acuerdo con la
            respuesta, puedes reclamar ante la autoridad que corresponda.
          </p>
        </Section>

        <Section title="Menores de edad">
          <p>
            {SITE_NAME} está pensada para estudiantes universitarios. Si tienes menos de 14 años, pide a tu madre, padre
            o tutor que autorice el uso de tus datos antes de{" "}
            {ACCOUNTS_ENABLED ? "crear una cuenta o " : ""}compartir un enlace.
          </p>
        </Section>

        <Section title="Si este aviso cambia">
          <p>
            Publicaremos la versión nueva en esta página, con su fecha.
            {ACCOUNTS_ENABLED ? " Si el cambio es importante, avisaremos por correo a quienes tengan cuenta." : ""}
          </p>
        </Section>
      </main>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10 grid gap-3">
      <h2 className="text-lg font-semibold tracking-tight text-balance">{title}</h2>
      {children}
    </section>
  )
}

function Terms({ children }: { children: React.ReactNode }) {
  return <dl className="grid gap-4">{children}</dl>
}

function Term({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="font-medium">{name}</dt>
      <dd className="text-foreground/85">{children}</dd>
    </div>
  )
}

function Contact() {
  return (
    <a
      href={`mailto:${CONTACT_EMAIL}`}
      className="rounded text-sky underline underline-offset-4 [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {CONTACT_EMAIL}
    </a>
  )
}
