import type { AuthError } from "@supabase/supabase-js";

/** Traduz os erros do Supabase Auth para mensagens que dizem o que fazer. */
export function authErrorMessage(error: AuthError | null | undefined): string {
  switch (error?.code) {
    case "invalid_credentials":
      return "E-mail ou senha incorretos. Confira os dados ou fale com a administração da Sussumo.";
    case "email_not_confirmed":
      return "Esta conta ainda não foi ativada. Fale com a administração da Sussumo.";
    case "user_already_exists":
    case "email_exists":
      return "Já existe uma conta com este e-mail.";
    case "weak_password":
      return "Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.";
    case "email_address_invalid":
      return "Este endereço de e-mail não é aceito. Confira se foi digitado corretamente.";
    case "session_not_found":
    case "refresh_token_not_found":
      return "Sua sessão expirou. Entre novamente para continuar.";
    default:
      return "Não foi possível concluir agora. Verifique sua conexão e tente de novo.";
  }
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 8;

/** Aceita apenas caminhos internos, para evitar redirecionamento para outros sites. */
export function safeNext(value: FormDataEntryValue | string | null | undefined, fallback = "/area-do-aluno") {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : fallback;
}
