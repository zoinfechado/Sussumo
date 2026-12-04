"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  requestPasswordReset,
  signIn,
  signUp,
  updatePassword,
  type FormState,
} from "@/lib/auth-actions";
import { Field } from "./Field";
import { Notice } from "./Notice";
import { SubmitButton } from "./SubmitButton";
import styles from "./auth.module.css";

const initial: FormState = {};

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signIn, initial);
  return (
    <form action={action} className={styles.form} noValidate>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <input type="hidden" name="next" value={next ?? ""} />
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        autoFocus
      />
      <Field
        label="Senha"
        name="password"
        type="password"
        autoComplete="current-password"
        error={state.fieldErrors?.password}
        action={
          <Link href="/recuperar-senha" className={styles.inlineLink}>
            Esqueci minha senha
          </Link>
        }
      />
      <SubmitButton pending="Entrando…">Entrar</SubmitButton>
    </form>
  );
}

export function SignupForm() {
  const [state, action] = useActionState(signUp, initial);
  return (
    <form action={action} className={styles.form} noValidate>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <Field
        label="Nome completo"
        name="name"
        autoComplete="name"
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
        hint="É o nome que vai aparecer nos seus certificados."
        autoFocus
      />
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <Field
        label="Senha"
        name="password"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        hint="Pelo menos 8 caracteres."
      />
      <SubmitButton pending="Criando conta…">Criar conta</SubmitButton>
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState(requestPasswordReset, initial);
  if (state.success) return <Notice tone="success">{state.success}</Notice>;
  return (
    <form action={action} className={styles.form} noValidate>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <Field
        label="E-mail da conta"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        autoFocus
      />
      <SubmitButton pending="Enviando…">Enviar link</SubmitButton>
    </form>
  );
}

export function ResetForm() {
  const [state, action] = useActionState(updatePassword, initial);
  return (
    <form action={action} className={styles.form} noValidate>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <Field
        label="Nova senha"
        name="password"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        hint="Pelo menos 8 caracteres."
        autoFocus
      />
      <Field
        label="Repita a nova senha"
        name="confirm"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.confirm}
      />
      <SubmitButton pending="Salvando…">Salvar nova senha</SubmitButton>
    </form>
  );
}
