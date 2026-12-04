import { redirect } from "next/navigation";

// O proxy já envia para /area-do-aluno quando há sessão.
// Quando o site institucional existir, a página inicial entra aqui.
export default function Home() {
  redirect("/entrar");
}
