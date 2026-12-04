import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { PublicFooter, PublicHeader, VerifyForm } from "@/components/PublicChrome";
import { CourseCover } from "@/components/CourseCover";
import { listPublishedCourses } from "@/lib/courses";
import { hoursLabel } from "@/lib/format";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import styles from "@/components/site.module.css";

export const metadata: Metadata = {
  title: { absolute: "Sussumo | Cursos e certificados" },
  description:
    "Cursos Sussumo com aulas em vídeo, PDF e texto, e certificado com código de verificação.",
};

const hours = hoursLabel;

async function Courses() {
  const courses = hasSupabaseEnv() && process.env.SUPABASE_SERVICE_ROLE_KEY ? await listPublishedCourses() : [];
  if (courses.length === 0) {
    return <p className={styles.emptyNote}>Os cursos aparecem aqui assim que forem publicados.</p>;
  }
  return (
    <ul className={styles.courseList}>
      {courses.map((c) => (
        <li key={c.id}>
          <CourseCover path={c.cover_path} className={styles.courseCover} />
          <div>
            <h3>{c.title}</h3>
            {c.summary ? <p>{c.summary}</p> : null}
          </div>
          <div className={styles.courseMeta}>
            <strong>{hours(c.workload_hours)}</strong>
            {c.lessonCount === 1 ? "1 aula" : `${c.lessonCount} aulas`}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <>
      <PublicHeader />
      <main>
        <section className={styles.hero}>
          <div className={`${styles.wrap} ${styles.heroInner}`}>
            <div>
              <h1>Aprenda no seu ritmo e comprove o que concluiu.</h1>
              <p className={styles.heroLead}>
                Os cursos Sussumo reúnem aulas em vídeo, materiais em PDF e textos de
                apoio. Ao terminar, você gera um certificado com código de verificação.
              </p>
              <div className={styles.actions}>
                <Link href="/entrar" className={styles.primary}>
                  Entrar na área do aluno
                </Link>
                <Link href="/verificar" className={styles.secondary}>
                  Verificar certificado
                </Link>
              </div>
            </div>
            <div className={styles.emblem} aria-hidden="true">
              <svg viewBox="0 0 400 400">
                <circle className={styles.emblemArc} cx="200" cy="200" r="190" />
                <circle className={styles.emblemDisc} cx="200" cy="200" r="190" />
              </svg>
              <div className={styles.emblemKanji}>
                <Image src="/brand/sussumo-kanji.png" alt="" width={299} height={289} priority />
              </div>
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="como-funciona">
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <h2 id="como-funciona">Como funciona</h2>
              <p>Do primeiro acesso ao certificado, em três etapas.</p>
            </div>
            <ol className={styles.steps}>
              <li>
                <h3>Matrícula</h3>
                <p>A administração da Sussumo cria a sua conta e matricula você nos cursos.</p>
              </li>
              <li>
                <h3>Aulas</h3>
                <p>Assista aos vídeos, leia os textos e baixe os materiais. Marque cada aula ao concluir.</p>
              </li>
              <li>
                <h3>Certificado</h3>
                <p>Com todas as aulas concluídas, gere o certificado. Ele traz um código que qualquer pessoa pode conferir aqui no site.</p>
              </li>
            </ol>
          </div>
        </section>

        <section className={styles.section} id="cursos" aria-labelledby="cursos-titulo">
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <h2 id="cursos-titulo">Cursos</h2>
              <p>Para se matricular, fale com a administração da Sussumo.</p>
            </div>
            <Suspense fallback={<p className={styles.emptyNote}>Carregando cursos…</p>}>
              <Courses />
            </Suspense>
          </div>
        </section>

        <section className={`${styles.section} ${styles.verifyBand}`} aria-labelledby="verificar">
          <div className={`${styles.wrap} ${styles.verifyBandInner}`}>
            <div className={styles.sectionHead}>
              <h2 id="verificar">Recebeu um certificado Sussumo?</h2>
              <p>Digite o código impresso no certificado para confirmar se ele é válido.</p>
            </div>
            <VerifyForm />
          </div>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}
