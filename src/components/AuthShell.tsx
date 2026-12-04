import Image from "next/image";
import Link from "next/link";
import styles from "./auth.module.css";

type Props = {
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

/** Moldura das telas de acesso: painel da marca à esquerda, formulário à direita. */
export function AuthShell({ title, intro, children, footer }: Props) {
  return (
    <div className={styles.shell}>
      <aside className={styles.brand}>
        <Link href="/entrar" className={styles.brandLogo}>
          <Image
            src="/brand/sussumo-logo.png"
            alt="Sussumo"
            width={946}
            height={688}
            priority
          />
        </Link>

        <svg
          className={styles.moon}
          viewBox="0 0 600 600"
          aria-hidden="true"
          focusable="false"
        >
          <circle className={styles.moonArc} cx="300" cy="300" r="280" />
          <circle className={styles.moonDisc} cx="300" cy="300" r="280" />
        </svg>

        <div className={styles.brandText}>
          <p className={styles.brandHeading}>Cada curso concluído é um passo à frente.</p>
          <p className={styles.brandLine}>
            Acompanhe suas aulas, retome de onde parou e baixe seus
            certificados sempre que precisar.
          </p>
        </div>
      </aside>

      <main className={styles.formSide}>
        <div className={styles.formWrap}>
          <Link href="/entrar" className={styles.mobileLogo}>
            <Image
              src="/brand/sussumo-logo.png"
              alt="Sussumo"
              width={946}
              height={688}
              priority
            />
          </Link>
          <h1 className={styles.title}>{title}</h1>
          {intro ? <div className={styles.intro}>{intro}</div> : null}
          {children}
          {footer ? <div className={styles.footer}>{footer}</div> : null}
        </div>
      </main>
    </div>
  );
}
