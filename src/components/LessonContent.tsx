import { signedFileUrl, videoEmbed, type Lesson } from "@/lib/courses";
import styles from "./course.module.css";

/** Texto simples: linhas em branco separam parágrafos. */
export function RichText({ text }: { text: string }) {
  if (!text.trim()) return null;
  return (
    <div className={styles.prose}>
      {text
        .trim()
        .split(/\n\s*\n/)
        .map((para, i) => (
          <p key={i}>
            {para.split("\n").map((line, j, arr) => (
              <span key={j}>
                {line}
                {j < arr.length - 1 ? <br /> : null}
              </span>
            ))}
          </p>
        ))}
    </div>
  );
}

export async function LessonContent({ lesson }: { lesson: Lesson }) {
  const fileUrl = lesson.file_path ? await signedFileUrl(lesson.file_path) : null;
  const downloadUrl = lesson.file_path
    ? await signedFileUrl(lesson.file_path, lesson.file_name ?? undefined)
    : null;

  let media: React.ReactNode = null;
  if (lesson.kind === "video") {
    const embed = lesson.video_url ? videoEmbed(lesson.video_url) : null;
    if (embed?.type === "iframe") {
      media = (
        <div className={styles.video}>
          <iframe
            src={embed.src}
            title={lesson.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      );
    } else {
      const src = embed?.src ?? fileUrl;
      media = src ? (
        <div className={styles.video}>
          <video src={src} controls preload="metadata" playsInline />
        </div>
      ) : (
        <p className={styles.missing}>O vídeo desta aula não está disponível.</p>
      );
    }
  } else if (lesson.kind === "pdf") {
    media = fileUrl ? (
      <>
        <div className={styles.pdf}>
          <iframe src={fileUrl} title={lesson.title} />
        </div>
        <div className={styles.fileBar}>
          <span>{lesson.file_name}</span>
          <a href={fileUrl} target="_blank" rel="noreferrer">Abrir em nova aba</a>
          {downloadUrl ? <a href={downloadUrl}>Baixar PDF</a> : null}
        </div>
      </>
    ) : (
      <p className={styles.missing}>O PDF desta aula não está disponível.</p>
    );
  } else if (lesson.kind === "arquivo") {
    media = downloadUrl ? (
      <div className={styles.fileCard}>
        <div>
          <p className={styles.fileName}>{lesson.file_name}</p>
          <p className={styles.fileHint}>Material para baixar</p>
        </div>
        <a href={downloadUrl} className={styles.fileButton}>
          Baixar arquivo
        </a>
      </div>
    ) : (
      <p className={styles.missing}>O arquivo desta aula não está disponível.</p>
    );
  }

  return (
    <>
      {media}
      <RichText text={lesson.body} />
    </>
  );
}
