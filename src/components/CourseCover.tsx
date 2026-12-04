import { coverUrl } from "@/lib/cover";
import styles from "./cover.module.css";

/** Capa do curso em 16:9. Sem imagem, mostra um fundo neutro com o símbolo da marca. */
export function CourseCover({
  path,
  size = "card",
  className,
}: {
  path: string | null | undefined;
  size?: "thumb" | "card" | "wide";
  className?: string;
}) {
  const src = coverUrl(path);
  return (
    <div className={[styles.cover, styles[size], className].filter(Boolean).join(" ")} data-empty={src ? undefined : ""}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" decoding="async" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/brand/sussumo-simbolo.png" alt="" className={styles.mark} />
      )}
    </div>
  );
}
