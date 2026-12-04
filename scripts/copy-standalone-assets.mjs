// Com `output: "standalone"` (que a Hostinger ativa no build), o Next.js não
// copia public/ nem .next/static para o servidor gerado. Este script copia,
// para que logo, ícones, CSS e JS carreguem. Sem build standalone, não faz nada.
import { cpSync, existsSync } from "node:fs";

const standalone = ".next/standalone";
if (existsSync(standalone)) {
  if (existsSync("public")) cpSync("public", `${standalone}/public`, { recursive: true });
  if (existsSync(".next/static")) cpSync(".next/static", `${standalone}/.next/static`, { recursive: true });
  console.log("Arquivos estáticos copiados para .next/standalone");
}
