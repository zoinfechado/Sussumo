import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/lib/auth-actions";
import { getViewer } from "@/lib/session";
import styles from "./app.module.css";

async function Account({ from }: { from: string }) {
  const viewer = await getViewer(from);
  return (
    <div className={styles.account}>
      <nav className={styles.nav} aria-label="Principal">
        <Link href="/area-do-aluno" aria-current={from === "/area-do-aluno" ? "page" : undefined}>
          Área do aluno
        </Link>
        {viewer.isAdmin ? (
          <>
            <Link href="/admin/cursos" aria-current={from === "/admin/cursos" ? "page" : undefined}>
              Cursos
            </Link>
            <Link href="/admin" aria-current={from === "/admin" ? "page" : undefined}>
              Alunos
            </Link>
          </>
        ) : null}
      </nav>
      <span className={styles.who}>{viewer.fullName || viewer.email}</span>
      <form action={signOut}>
        <button type="submit" className={styles.signOut}>
          Sair
        </button>
      </form>
    </div>
  );
}

/** Barra superior das páginas logadas. */
export function AppHeader({ from }: { from: string }) {
  return (
    <header className={styles.topbar}>
      <div className={styles.topbarInner}>
        <Link href="/area-do-aluno" className={styles.logo} aria-label="Sussumo, área do aluno">
          <Image src="/brand/sussumo-simbolo.png" alt="" width={494} height={478} priority />
          <Image src="/brand/sussumo-nome.png" alt="" width={946} height={128} priority />
        </Link>
        <Suspense fallback={<div className={styles.account} />}>
          <Account from={from} />
        </Suspense>
      </div>
    </header>
  );
}
