import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PublicFooter, PublicHeader, VerifyForm } from "@/components/PublicChrome";
import { findCertificate, normalizeCode } from "@/lib/courses";
import { formatDate, hoursLabel } from "@/lib/format";
import styles from "@/components/site.module.css";

export const metadata: Metadata = { title: "Verificar certificado" };

async function Result({ searchParams }: { searchParams: PageProps<"/verificar">["searchParams"] }) {
  const { codigo } = await searchParams;
  if (typeof codigo !== "string" || !codigo.trim()) return <VerifyForm autoFocus />;

  const cert = await findCertificate(codigo);
  const shown = normalizeCode(codigo);
  return (
    <>
      <VerifyForm defaultValue={shown} />
      {!cert ? (
        <div className={styles.result} data-state="invalid" role="status">
          <p className={styles.resultTitle}>Certificado não encontrado</p>
          <p>
            Nenhum certificado Sussumo tem o código {shown}. Confira se o código foi
            digitado como está no certificado.
          </p>
        </div>
      ) : cert.revoked_at ? (
        <div className={styles.result} data-state="invalid" role="status">
          <p className={styles.resultTitle}>Certificado cancelado</p>
          <p>
            O certificado {cert.code}, de {cert.student_name}, foi cancelado pela
            Sussumo em {formatDate(cert.revoked_at)} e não tem mais validade.
          </p>
        </div>
      ) : (
        <div className={styles.result} data-state="valid" role="status">
          <p className={styles.resultTitle}>Certificado válido</p>
          <dl>
            <dt>Aluno</dt>
            <dd>{cert.student_name}</dd>
            <dt>Curso</dt>
            <dd>{cert.course_title}</dd>
            <dt>Carga horária</dt>
            <dd>{hoursLabel(cert.workload_hours)}</dd>
            <dt>Emitido em</dt>
            <dd>{formatDate(cert.issued_at)}</dd>
            <dt>Código</dt>
            <dd>{cert.code}</dd>
          </dl>
          <Link href={`/certificado/${cert.code}`}>Ver o certificado</Link>
        </div>
      )}
    </>
  );
}

export default function VerificarPage({ searchParams }: PageProps<"/verificar">) {
  return (
    <>
      <PublicHeader current="verificar" />
      <main className={styles.verifyPage}>
        <div className={styles.wrap}>
          <h1>Verificar certificado</h1>
          <p className={styles.lead}>
            Todo certificado Sussumo tem um código no formato SSM-XXXX-XXXX. Digite o
            código para ver se o certificado é válido e a quem ele pertence.
          </p>
          <Suspense fallback={<VerifyForm />}>
            <Result searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
