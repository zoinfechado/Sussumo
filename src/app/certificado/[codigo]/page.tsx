import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { Suspense } from "react";
import { PublicHeader } from "@/components/PublicChrome";
import { PrintButton } from "@/components/PrintButton";
import { findCertificate } from "@/lib/courses";
import { formatDate, formatDateLong, hoursLabel } from "@/lib/format";
import styles from "./certificado.module.css";

export const metadata: Metadata = { title: "Certificado" };

async function Certificate({ params }: { params: PageProps<"/certificado/[codigo]">["params"] }) {
  const { codigo } = await params;
  const cert = await findCertificate(decodeURIComponent(codigo));
  const host = (await headers()).get("x-forwarded-host") ?? (await headers()).get("host") ?? "";

  if (!cert) {
    return (
      <div className={styles.status} data-state="invalid">
        <p>
          <strong>Certificado não encontrado.</strong> Confira o código em{" "}
          <Link href="/verificar">Verificar certificado</Link>.
        </p>
      </div>
    );
  }

  const valid = !cert.revoked_at;
  // Meio-dia evita que o fuso horário mude o dia.
  const day = (d: string) => formatDateLong(`${d}T12:00:00Z`);
  const period =
    cert.started_on && cert.finished_on
      ? cert.started_on === cert.finished_on
        ? `em ${day(cert.finished_on)}`
        : `realizado de ${day(cert.started_on)} a ${day(cert.finished_on)}`
      : `em ${formatDateLong(cert.issued_at)}`;
  return (
    <>
      <div className={styles.status} data-state={valid ? "valid" : "invalid"}>
        <p>
          {valid ? (
            <>
              <strong>Certificado válido.</strong> Emitido pela Sussumo em {formatDate(cert.issued_at)}.
            </>
          ) : (
            <>
              <strong>Certificado cancelado</strong> em {formatDate(cert.revoked_at!)}. Ele não tem
              mais validade.
            </>
          )}
        </p>
        {valid ? <PrintButton className={styles.print} /> : null}
      </div>

      <article className={styles.sheet} data-revoked={valid ? undefined : ""} aria-label="Certificado">
        <svg className={styles.moon} viewBox="0 0 600 600" aria-hidden="true">
          <circle className={styles.moonArc} cx="300" cy="300" r="280" />
          <circle className={styles.moonDisc} cx="300" cy="300" r="280" />
        </svg>

        <Image
          className={styles.logo}
          src="/brand/sussumo-logo.png"
          alt="Sussumo"
          width={946}
          height={688}
          priority
        />

        <div className={styles.body}>
          <p className={styles.kind}>Certificado de conclusão</p>
          <p className={styles.small}>Certificamos que</p>
          <p className={styles.name}>{cert.student_name}</p>
          {cert.student_cpf ? <p className={styles.small}>CPF {cert.student_cpf}</p> : null}
          <p className={styles.small}>concluiu o curso</p>
          <p className={styles.course}>{cert.course_title}</p>
          <p className={styles.small}>
            com carga horária de {hoursLabel(cert.workload_hours)}, {period}.
          </p>
        </div>

        <footer className={styles.foot}>
          <div>
            <span className={styles.footLabel}>Código de verificação</span>
            <span className={styles.code}>{cert.code}</span>
          </div>
          <div className={styles.footRight}>
            <span className={styles.footLabel}>Confira a validade em</span>
            <span>{host ? `${host}/verificar` : "/verificar"}</span>
          </div>
        </footer>
      </article>
    </>
  );
}

export default function CertificadoPage({ params }: PageProps<"/certificado/[codigo]">) {
  return (
    <div className={styles.page}>
      <div className={styles.chrome}>
        <PublicHeader />
      </div>
      <main className={styles.main}>
        <Suspense fallback={<p className={styles.loading}>Carregando certificado…</p>}>
          <Certificate params={params} />
        </Suspense>
      </main>
    </div>
  );
}
