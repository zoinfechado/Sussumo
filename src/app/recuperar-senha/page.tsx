import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { ForgotForm } from "@/components/forms";

export const metadata: Metadata = { title: "Redefinir senha" };

export default function RecuperarSenhaPage() {
  return (
    <AuthShell
      title="Redefinir senha"
      intro="Informe o e-mail da sua conta. Enviaremos um link para você criar uma nova senha."
      footer={
        <>
          Lembrou a senha? <Link href="/entrar">Entrar</Link>
        </>
      }
    >
      <ForgotForm />
    </AuthShell>
  );
}
