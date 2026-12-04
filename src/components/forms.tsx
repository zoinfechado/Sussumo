"use client";

import { useActionState } from "react";
import { signIn, type FormState } from "@/lib/auth-actions";
import { createStudent } from "@/lib/admin-actions";
import { Field } from "./Field";
import { Notice } from "./Notice";
import { SubmitButton } from "./SubmitButton";
import styles from "./auth.module.css";

const initial: FormState = {};

export function LoginForm() {
  const [state, action] = useActionState(signIn, initial);
  return (
    <form action={action} className={styles.form} noValidate>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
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
      />
      <SubmitButton pending="Entrando…">Entrar</SubmitButton>
    </form>
  );
}

export function CreateStudentForm({ courseId }: { courseId?: string } = {}) {
  const [state, action] = useActionState(createStudent, initial);
  return (
    <form action={action} className={styles.form} noValidate>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {state.success ? <Notice tone="success">{state.success}</Notice> : null}
      {courseId ? <input type="hidden" name="course_id" value={courseId} /> : null}
      <Field
        label="Nome completo"
        name="name"
        autoComplete="off"
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
        hint="É o nome que vai aparecer nos certificados."
      />
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="off"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <Field
        label="Senha inicial"
        name="password"
        type="password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        hint="Pelo menos 8 caracteres. Passe essa senha para o aluno."
      />
      <SubmitButton pending="Criando conta…">
        {courseId ? "Criar aluno e matricular" : "Criar conta de aluno"}
      </SubmitButton>
    </form>
  );
}
