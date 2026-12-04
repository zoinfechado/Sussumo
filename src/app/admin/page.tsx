import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";
import { CreateStudentForm } from "@/components/forms";
import { Notice } from "@/components/Notice";
import { createAdminClient } from "@/lib/supabase/admin";
import { getViewer } from "@/lib/session";
import styles from "@/components/app.module.css";

export const metadata: Metadata = { title: "Administração" };

const dateFmt = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

async function Accounts() {
  let users;
  try {
    const admin = createAdminClient();
    const [{ data, error }, { data: roles }] = await Promise.all([
      admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
      admin.from("profiles").select("id, full_name, role"),
    ]);
    if (error) throw error;
    const byId = new Map((roles ?? []).map((r) => [r.id as string, r]));
    users = data.users
      .map((u) => ({
        id: u.id,
        email: u.email ?? "",
        name: byId.get(u.id)?.full_name || (u.user_metadata?.full_name as string | undefined) || "",
        isAdmin: byId.get(u.id)?.role === "admin",
        createdAt: u.created_at,
        lastSignIn: u.last_sign_in_at,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  } catch (e) {
    return <Notice tone="error">{e instanceof Error ? e.message : "Não foi possível carregar as contas."}</Notice>;
  }

  if (users.length === 0) {
    return (
      <div className={styles.empty}>
        <p className={styles.emptyTitle}>Nenhuma conta ainda.</p>
        <p>As contas que você criar aparecem aqui.</p>
      </div>
    );
  }

  return (
    <>
      <p className={styles.count}>
        {users.length === 1 ? "1 conta" : `${users.length} contas`}
      </p>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col">E-mail</th>
              <th scope="col">Criada em</th>
              <th scope="col">Último acesso</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  {u.name || <span className={styles.muted}>Sem nome</span>}
                  {u.isAdmin ? <span className={styles.tag}>admin</span> : null}
                </td>
                <td>{u.email}</td>
                <td>{dateFmt.format(new Date(u.createdAt))}</td>
                <td>
                  {u.lastSignIn ? (
                    dateFmt.format(new Date(u.lastSignIn))
                  ) : (
                    <span className={styles.muted}>Nunca entrou</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

async function AdminContent() {
  const viewer = await getViewer("/admin");
  if (!viewer.isAdmin) redirect("/area-do-aluno");

  return (
    <>
      <div className={styles.greeting}>
        <h1>Contas de alunos</h1>
        <p>Só a administração cria contas. O aluno entra com o e-mail e a senha que você definir aqui.</p>
      </div>

      <div className={styles.adminGrid}>
        <section className={styles.panel} aria-labelledby="nova-conta">
          <h2 id="nova-conta">Criar conta</h2>
          <CreateStudentForm />
        </section>

        <section className={styles.panel} aria-labelledby="contas">
          <h2 id="contas">Contas criadas</h2>
          <Accounts />
        </section>
      </div>
    </>
  );
}

export default function AdminPage() {
  return (
    <div className={styles.page}>
      <AppHeader from="/admin" />
      <main className={styles.container}>
        <Suspense fallback={<div className={styles.loading}>Carregando…</div>}>
          <AdminContent />
        </Suspense>
      </main>
    </div>
  );
}
