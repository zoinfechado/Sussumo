import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth-messages";
import { getSiteUrl } from "@/lib/site-url";

/**
 * Destino dos links enviados por e-mail (confirmação de cadastro e
 * redefinição de senha). Aceita o formato token_hash, recomendado para SSR,
 * e o formato code (PKCE), usado pelos modelos de e-mail padrão do Supabase.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  // Atrás do proxy da hospedagem, request.nextUrl.origin pode ser o endereço
  // interno do servidor; por isso usamos a URL pública do site.
  const origin = await getSiteUrl();
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  const supabase = await createClient();
  let ok = false;

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    ok = !error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  }

  if (ok) {
    const dest = type === "recovery" ? "/redefinir-senha" : next;
    return NextResponse.redirect(new URL(dest, origin));
  }
  return NextResponse.redirect(new URL("/entrar?aviso=link-invalido", origin));
}
