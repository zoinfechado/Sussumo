import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/AuthShell";
import styles from "@/components/auth.module.css";

export const metadata: Metadata = { title: "Confirme seu e-mail" };

async function Intro({ searchParams }: { searchParams: PageProps<"/cadastro/confirme">["searchParams"] }) {
  const { email } = await searchParams;
  return (
    <p>
      Enviamos um link de confirmação para{" "}
      {typeof email === "string" ? <strong>{email}</strong> : "o seu e-mail"}. Abra
      o link para ativar a conta e entrar.
    </p>
  );
}

export default function ConfirmePage({ searchParams }: PageProps<"/cadastro/confirme">) {
  return (
    <AuthShell
      title="Confirme seu e-mail"
      intro={
        <Suspense fallback={<p>Enviamos um link de confirmação para o seu e-mail.</p>}>
          <Intro searchParams={searchParams} />
        </Suspense>
      }
      footer={
        <>
          E-mail errado? <Link href="/cadastro">Criar a conta de novo</Link>
        </>
      }
    >
      <div className={styles.stack}>
        <p>Não chegou em alguns minutos? Procure na pasta de spam ou promoções.</p>
        <Link href="/entrar" className={styles.secondary}>
          Ir para a tela de entrada
        </Link>
      </div>
    </AuthShell>
  );
}
