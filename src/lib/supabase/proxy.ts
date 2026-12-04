import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv, hasSupabaseEnv } from "./env";

const PROTECTED = ["/area-do-aluno", "/admin", "/cursos"];
const GUEST_ONLY = ["/entrar"];

function matches(pathname: string, list: string[]) {
  return list.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Renova a sessão do Supabase a cada requisição e aplica as regras de acesso. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!hasSupabaseEnv()) return response;

  const { url, key } = getSupabaseEnv();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Não coloque código entre createServerClient e getClaims().
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const { pathname, search } = request.nextUrl;

  const redirectTo = (path: string) => {
    const target = request.nextUrl.clone();
    target.pathname = path;
    target.search = "";
    if (path === "/entrar") {
      target.searchParams.set("next", pathname + search);
    }
    const redirect = NextResponse.redirect(target);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  };

  // A página pediu um novo login porque o Supabase não reconheceu a sessão.
  // Apaga o cookie e mostra a tela de entrada, sem mandar de volta para a
  // área do aluno (o que criaria um vaivém infinito entre as duas páginas).
  if (pathname === "/entrar" && request.nextUrl.searchParams.has("sessao")) {
    if (signedIn) await supabase.auth.signOut({ scope: "local" });
    return response;
  }

  if (!signedIn && matches(pathname, PROTECTED)) return redirectTo("/entrar");
  if (signedIn && matches(pathname, GUEST_ONLY)) return redirectTo("/area-do-aluno");

  return response;
}
