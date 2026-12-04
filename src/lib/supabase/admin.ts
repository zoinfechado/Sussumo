import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./env";

/**
 * Cliente com a chave service_role: ignora as regras de segurança do banco.
 * Só pode ser usado no servidor, depois de confirmar que quem pediu é admin.
 */
export function createAdminClient() {
  const { url } = getSupabaseEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    throw new Error(
      "Defina SUPABASE_SERVICE_ROLE_KEY (Supabase > Project Settings > API) para criar contas.",
    );
  }
  return createSupabaseClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
