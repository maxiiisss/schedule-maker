import type { Metadata } from "next"
import Link from "next/link"

import { BackLink } from "@/components/account/leave-link"
import { Logo } from "@/components/schedule/schedule-sidebar"
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site"
import { ACCOUNTS_ENABLED } from "@/lib/supabase/config"

export const metadata: Metadata = {
  title: "Política de Privacidad",
  description: "Tratamiento de datos personales en Sin Topes: datos recopilados, finalidades, plazos de conservación y derechos de los Usuarios.",
  alternates: { canonical: "/privacy" },
}

/** Change it whenever the text changes: people must be able to tell which version they read. */
const VERSION = "27 de diciembre de 2026"

// The parts about accounts only show while accounts can be created.
export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-[calc(65ch+4rem)] px-4 pb-16 sm:px-8">
      <nav aria-label="Navegación" className="flex pt-3 sm:pt-6">
        <Link
          href="/"
          className="flex h-11 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Logo />
          <span className="text-[15px] font-semibold tracking-tight">{SITE_NAME}</span>
        </Link>
      </nav>

      <main className="pt-8 text-base leading-relaxed text-pretty sm:pt-12">
        <BackLink />
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-balance">Política de Privacidad</h1>
        <p className="mt-2 text-sm text-muted-foreground">Última actualización: {VERSION}</p>
        <p className="mt-6">
          La presente Política de Privacidad describe cómo {SITE_NAME} (en adelante, la «Aplicación») recopila, utiliza,
          conserva y comunica los datos personales de quienes la utilizan (en adelante, los «Usuarios»), y los derechos
          que les asisten conforme a la legislación chilena sobre protección de datos personales.
        </p>

        <Section title="1. Responsable del tratamiento">
          <p>
            El responsable del tratamiento de los datos personales es {SITE_NAME}. Las consultas y solicitudes
            relacionadas con esta política deben dirigirse a <Contact />.
          </p>
        </Section>

        <Section title="2. Datos que se recopilan">
          <Terms>
            {ACCOUNTS_ENABLED ? (
              <>
                <Term name="Datos de la cuenta">
                  Dirección de correo electrónico y contraseña, esta última almacenada mediante una función criptográfica
                  irreversible.
                </Term>
                <Term name="Horarios">
                  Nombre de los horarios, asignaturas, días, horas y salas que el Usuario guarda en su cuenta.
                </Term>
              </>
            ) : null}
            <Term name="Enlaces compartidos">
              Nombre asignado por el Usuario y contenido del horario que decide compartir. Toda persona que disponga del
              enlace puede acceder a esa información.
            </Term>
            <Term name="Datos técnicos">
              Dirección IP{ACCOUNTS_ENABLED ? ", fecha y navegador de cada inicio de sesión" : ""} y estadísticas de uso:
              páginas visitadas, incluidos los enlaces compartidos, sitio de procedencia, país y tipo de dispositivo.
            </Term>
          </Terms>
          <p>
            {ACCOUNTS_ENABLED ? "Cuando la Aplicación se utiliza sin una cuenta, los" : "Los"} horarios y las preferencias
            se almacenan únicamente en el navegador del Usuario, salvo que este cree un enlace para compartirlos.
          </p>
        </Section>

        <Section title="3. Finalidades y bases de licitud">
          <p>Los datos personales se tratan con las siguientes finalidades:</p>
          <List>
            {ACCOUNTS_ENABLED ? (
              <>
                <li>Crear y administrar la cuenta del Usuario y almacenar sus horarios.</li>
                <li>Enviar los códigos de verificación necesarios para operar la cuenta.</li>
              </>
            ) : null}
            <li>Publicar los horarios que el Usuario decide compartir.</li>
            <li>Resguardar la seguridad de la Aplicación y prevenir usos abusivos.</li>
            <li>Elaborar estadísticas sobre el uso de la Aplicación.</li>
          </List>
          <p>
            {ACCOUNTS_ENABLED
              ? "La administración de la cuenta y la publicación de enlaces se basan"
              : "La publicación de enlaces se basa"}{" "}
            en el consentimiento del Usuario, que puede retirarse en cualquier momento sin afectar la licitud del
            tratamiento previo. La seguridad y las estadísticas se basan en el interés legítimo del responsable en el
            correcto funcionamiento del servicio.
          </p>
        </Section>

        <Section title="4. Plazos de conservación">
          <Terms>
            {ACCOUNTS_ENABLED ? (
              <Term name="Cuenta y horarios">
                Se conservan mientras la cuenta se encuentre activa. Solicitada su eliminación, la cuenta permanece
                desactivada durante seis (6) meses, período en el que el Usuario puede recuperarla iniciando sesión.
                Transcurrido ese plazo, la cuenta y sus horarios se eliminan de forma definitiva. El Usuario puede
                solicitar su eliminación anticipada por correo electrónico.
              </Term>
            ) : null}
            <Term name="Enlaces compartidos">
              Hasta que el Usuario los desactive o transcurran noventa (90) días sin visitas.
              {ACCOUNTS_ENABLED ? " La eliminación de la cuenta no los desactiva." : ""}
            </Term>
            <Term name="Datos en el navegador">Hasta que el Usuario los elimine de su dispositivo.</Term>
          </Terms>
        </Section>

        <Section title="5. Encargados y transferencia internacional">
          <p>Para prestar el servicio, la Aplicación recurre a los siguientes proveedores:</p>
          <Terms>
            <Term name="Vercel">Alojamiento de la Aplicación y estadísticas de uso.</Term>
            <Term name="Upstash">Almacenamiento de los enlaces compartidos.</Term>
            {ACCOUNTS_ENABLED ? (
              <>
                <Term name="Supabase">Autenticación y almacenamiento de cuentas y horarios, en Estados Unidos.</Term>
                <Term name="Google">Envío de correos electrónicos de verificación.</Term>
                <Term name="Cloudflare">
                  Verificación contra accesos automatizados, para la cual recibe la dirección IP y datos del navegador.
                </Term>
              </>
            ) : null}
          </Terms>
          <p>
            Estos proveedores pueden tratar los datos fuera de Chile, en países cuya normativa de protección de datos
            puede diferir de la chilena. Los datos podrán comunicarse, además, a las autoridades competentes cuando una
            obligación legal lo exija.
          </p>
        </Section>

        <Section title="6. Cookies y almacenamiento local">
          <p>
            {ACCOUNTS_ENABLED ? "La Aplicación utiliza cookies estrictamente necesarias para mantener la sesión iniciada. " : ""}
            Los horarios, las preferencias, los enlaces creados y los horarios comparados se guardan en el almacenamiento
            local del navegador. Las estadísticas de uso se obtienen sin cookies.
          </p>
        </Section>

        <Section title="7. Seguridad de la información">
          <p>
            Se aplican medidas técnicas y organizativas para proteger los datos, entre ellas el cifrado de las
            comunicaciones{ACCOUNTS_ENABLED ? ", el control de acceso a los horarios de cada cuenta" : ""} y el uso de
            direcciones aleatorias, excluidas de los buscadores, para los enlaces compartidos.
            {ACCOUNTS_ENABLED
              ? " El acceso administrativo a la base de datos se limita a labores de mantenimiento y soporte."
              : ""}
          </p>
        </Section>

        <Section title="8. Derechos de los Usuarios">
          <p>El Usuario puede ejercer gratuitamente los siguientes derechos respecto de sus datos personales:</p>
          <List>
            <li>Acceso: conocer los datos tratados y obtener una copia.</li>
            <li>Rectificación: corregir datos inexactos, desactualizados o incompletos.</li>
            <li>Supresión: solicitar la eliminación de sus datos.</li>
            <li>Oposición: oponerse a un tratamiento determinado.</li>
            <li>Portabilidad: recibir sus datos en un formato electrónico de uso común.</li>
            <li>Bloqueo: suspender temporalmente el tratamiento mientras se resuelve una solicitud.</li>
          </List>
          <p>
            Las solicitudes deben enviarse a <Contact />. El responsable podrá requerir antecedentes para verificar la
            identidad del solicitante y responderá dentro de los plazos que establece la ley. Si la solicitud es
            rechazada o no recibe respuesta, el Usuario puede reclamar ante la autoridad competente.
          </p>
          <p>
            La Aplicación permite, además, descargar un respaldo de los horarios desde «Exportar» y desactivar enlaces
            desde «Compartir»{ACCOUNTS_ENABLED ? ", así como solicitar la eliminación de la cuenta desde «Mi cuenta»" : ""}.
          </p>
        </Section>

        <Section title="9. Menores de edad">
          <p>
            La Aplicación está dirigida a estudiantes de educación superior. El tratamiento de datos de menores de catorce
            (14) años requiere la autorización de su madre, padre o representante legal.
          </p>
        </Section>

        <Section title="10. Modificaciones">
          <p>
            Esta política puede actualizarse para reflejar cambios en la Aplicación o en la legislación. La versión vigente
            se publicará en esta página con su fecha de actualización.
            {ACCOUNTS_ENABLED ? " Los cambios sustanciales se informarán por correo electrónico a los Usuarios con cuenta." : ""}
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

function List({ children }: { children: React.ReactNode }) {
  return <ul className="grid list-disc gap-1.5 pl-5 marker:text-muted-foreground">{children}</ul>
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
