export const COVER_BUCKET = "capas";
export const COVER_TYPES = "image/jpeg,image/png,image/webp";
export const COVER_MAX_BYTES = 5 * 1024 * 1024;

/** Endereço público da capa de um curso no Supabase Storage. */
export function coverUrl(path: string | null | undefined) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!path || !base) return null;
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${COVER_BUCKET}/${encoded}`;
}
