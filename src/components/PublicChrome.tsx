import Image from "next/image";
import Link from "next/link";
import styles from "./site.module.css";

export function PublicHeader({ current }: { current?: "verificar" }) {
  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href="/" className={styles.logo} aria-label="Sussumo, página inicial">
          <Image src="/brand/sussumo-simbolo.png" alt="" width={494} height={478} priority />
          <Image src="/brand/sussumo-nome.png" alt="" width={946} height={128} priority />
        </Link>
        <nav className={styles.nav} aria-label="Principal">
          <Link href="/#cursos">Cursos</Link>
          <Link href="/verificar" aria-current={current === "verificar" ? "page" : undefined}>
            Verificar certificado
          </Link>
          <Link href="/entrar" className={styles.navCta}>
            Entrar
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <Image src="/brand/sussumo-logo.png" alt="Sussumo" width={946} height={688} className={styles.footerLogo} />
        <p>
          <span lang="ja">進</span> quer dizer avançar.
        </p>
        <nav aria-label="Rodapé">
          <Link href="/verificar">Verificar certificado</Link>
          <Link href="/entrar">Área do aluno</Link>
        </nav>
      </div>
    </footer>
  );
}

export function VerifyForm({ defaultValue, autoFocus }: { defaultValue?: string; autoFocus?: boolean }) {
  return (
    <form action="/verificar" method="get" className={styles.verifyForm} role="search">
      <label htmlFor="codigo">Código do certificado</label>
      <div className={styles.verifyRow}>
        <input
          id="codigo"
          name="codigo"
          placeholder="SSM-XXXX-XXXX"
          defaultValue={defaultValue}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
          autoFocus={autoFocus}
        />
        <button type="submit">Verificar</button>
      </div>
    </form>
  );
}
