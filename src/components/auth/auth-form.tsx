"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { ApiError, errorMessage } from "@/api/client"
import { useLogin, useSession, useSignup } from "@/api/hooks/use-auth"
import { useHydrated } from "@/hooks/use-hydrated"
import { cn } from "@/lib/cn"
import { useStore } from "@/lib/store"
import { EyeClosedIcon, EyeOpenIcon, SpinnerIcon } from "./icons"

export type AuthMode = "signup" | "login"

type Field = "name" | "email" | "password"
type Errors = Partial<Record<Field, string>>

const COPY = {
  signup: {
    title: "Create a PostOS Account",
    subtitle: "Sign up for a free account & start creating.",
    submit: "Sign Up",
    busy: "Creating account…",
    switchPrompt: "Already have an account?",
    switchLabel: "Login",
    switchHref: "/login",
  },
  login: {
    title: "Log in to PostOS",
    subtitle: "Welcome back — pick up where you left off.",
    submit: "Log In",
    busy: "Logging in…",
    switchPrompt: "New to PostOS?",
    switchLabel: "Sign up",
    switchHref: "/signup",
  },
} as const

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate(mode: AuthMode, values: Record<Field, string>): Errors {
  const errors: Errors = {}
  if (mode === "signup" && !values.name.trim()) errors.name = "Tell us what to call you."
  if (!values.email.trim()) errors.email = "Enter your work email."
  else if (!EMAIL.test(values.email.trim())) errors.email = "That email doesn’t look right."
  if (!values.password) errors.password = "Enter a password."
  else if (mode === "signup" && values.password.length < 8)
    errors.password = "Use at least 8 characters."
  return errors
}

/** Sign-up / log-in form, backed by the PostOS API's cookie session. */
export function AuthForm({ mode }: { mode: AuthMode }) {
  const copy = COPY[mode]
  const router = useRouter()
  const login = useLogin()
  const signup = useSignup()
  const [values, setValues] = React.useState<Record<Field, string>>({
    name: "",
    email: "",
    password: "",
  })
  const [errors, setErrors] = React.useState<Errors>({})
  const [showPassword, setShowPassword] = React.useState(false)
  const [notice, setNotice] = React.useState<string | null>(null)
  const busy = login.isPending || signup.isPending || notice !== null

  // Already signed in? Only ask when this browser has been signed in before (a
  // remembered scope, cleared on sign-out), so signed-out visits make no 401s.
  const hydrated = useHydrated()
  const remembered = useStore((state) => state.workspaceId !== null)
  const resetScope = useStore((state) => state.reset)
  const session = useSession({ enabled: hydrated && remembered })
  React.useEffect(() => {
    if (session.data) router.replace("/home")
    else if (session.error instanceof ApiError && session.error.status === 401) resetScope()
  }, [session.data, session.error, router, resetScope])

  const nameRef = React.useRef<HTMLInputElement>(null)
  const emailRef = React.useRef<HTMLInputElement>(null)
  const passwordRef = React.useRef<HTMLInputElement>(null)

  function update(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
    setNotice(null)
  }

  /** Put API errors on the field they belong to where we can. */
  function showApiError(error: unknown) {
    if (error instanceof ApiError) {
      if (error.code === "EMAIL_TAKEN") return setErrors({ email: "That email already has an account — log in instead." })
      if (error.code === "AUTH_INVALID_CREDENTIALS") return setErrors({ password: "Email or password is incorrect." })
      const fieldErrors: Errors = {}
      for (const detail of error.details ?? []) {
        if (detail.field === "name" || detail.field === "email" || detail.field === "password") {
          fieldErrors[detail.field] ??= detail.message
        }
      }
      if (Object.keys(fieldErrors).length) return setErrors(fieldErrors)
    }
    setErrors({ password: errorMessage(error) })
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const found = validate(mode, values)
    setErrors(found)
    const first = (["name", "email", "password"] as const).find((field) => found[field])
    if (first) {
      const refs = { name: nameRef, email: emailRef, password: passwordRef }
      refs[first].current?.focus()
      return
    }
    setNotice(null)
    const email = values.email.trim()
    const onSuccess = () => {
      setNotice(mode === "signup" ? "Account ready — opening your workspace…" : "Signed in — opening your workspace…")
      router.push("/home")
    }
    if (mode === "signup") {
      signup.mutate({ name: values.name.trim(), email, password: values.password }, { onSuccess, onError: showApiError })
    } else {
      login.mutate({ email, password: values.password }, { onSuccess, onError: showApiError })
    }
  }

  return (
    <div key={mode} className="animate-rise-in w-full max-w-[400px]">
      <header className="text-center">
        <h1 className="text-[20px] leading-tight font-normal tracking-[0.005em] text-ink">
          {copy.title}
        </h1>
        <p className="mt-4 text-[15px] tracking-[0.02em] text-ink-muted">{copy.subtitle}</p>
      </header>

      <form onSubmit={submit} noValidate className="mt-[52px] flex flex-col gap-3">
        {mode === "signup" ? (
          <TextField
            ref={nameRef}
            id="name"
            label="Name"
            autoComplete="name"
            value={values.name}
            error={errors.name}
            onChange={(value) => update("name", value)}
          />
        ) : null}

        <TextField
          ref={emailRef}
          id="email"
          label="Work Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={values.email}
          error={errors.email}
          onChange={(value) => update("email", value)}
        />

        <TextField
          ref={passwordRef}
          id="password"
          label="Password"
          type={showPassword ? "text" : "password"}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          value={values.password}
          error={errors.password}
          onChange={(value) => update("password", value)}
          trailing={
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="flex size-9 items-center justify-center rounded-[10px] text-ink-soft transition-colors hover:bg-black/[0.04] focus-visible:outline-2 focus-visible:outline-brand"
            >
              {showPassword ? (
                <EyeOpenIcon className="size-[18px]" />
              ) : (
                <EyeClosedIcon className="size-[18px]" />
              )}
            </button>
          }
        />

        <button
          type="submit"
          disabled={busy}
          className="mt-1 flex h-[59px] w-full items-center justify-center gap-2.5 rounded-[12px] bg-ink text-[19px] tracking-[0.02em] text-white transition-[background-color,transform] duration-150 hover:bg-black active:scale-[0.995] disabled:cursor-not-allowed disabled:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {busy ? <SpinnerIcon className="size-5 animate-spin" /> : null}
          {busy ? copy.busy : copy.submit}
        </button>
      </form>

      {mode === "signup" ? (
        <p className="mt-4 text-center text-[12.5px] leading-relaxed text-ink-muted">
          By creating an account you agree to our{" "}
          <Link
            href="/privacy"
            className="underline decoration-ink/50 underline-offset-[3px] transition-colors hover:text-ink hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Privacy Policy
          </Link>
          .
        </p>
      ) : null}

      <p
        role="status"
        className={cn(
          "overflow-hidden text-center text-[12.5px] leading-relaxed text-ink-muted transition-[max-height,opacity,margin] duration-300",
          notice ? "mt-4 max-h-16 opacity-100" : "mt-0 max-h-0 opacity-0",
        )}
      >
        {notice ? (
          <>
            <span aria-hidden className="mr-1.5 inline-block size-1.5 -translate-y-px rounded-full bg-success" />
            {notice}
          </>
        ) : null}
      </p>

      <p className="mt-[30px] text-center font-mono text-[11px] tracking-[0.02em] text-ink-soft">
        <Link
          href={copy.switchHref}
          className="underline decoration-ink/50 underline-offset-[3px] transition-colors hover:text-ink hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {copy.switchPrompt} {copy.switchLabel}
        </Link>
      </p>
    </div>
  )
}

type TextFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  trailing?: React.ReactNode
  ref?: React.Ref<HTMLInputElement>
} & Pick<React.ComponentProps<"input">, "type" | "autoComplete" | "inputMode">

/** Placeholder-as-label field, with a real (visually hidden) label for screen readers. */
function TextField({ id, label, value, onChange, error, trailing, ref, ...input }: TextFieldProps) {
  const errorId = `${id}-error`
  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          name={id}
          placeholder={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "h-[56px] w-full rounded-[16px] border bg-surface px-[19px] text-[16px] tracking-[0.02em] text-ink outline-none transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-ink-muted/90",
            "hover:border-line-strong focus:border-ink/40 focus:bg-white focus:shadow-[0_0_0_4px_rgb(22_22_22/0.06)]",
            error
              ? "border-danger/60 focus:border-danger focus:shadow-[0_0_0_4px_rgb(217_45_32/0.1)]"
              : "border-line",
            trailing ? "pr-14" : null,
          )}
          {...input}
        />
        {trailing ? <div className="absolute inset-y-0 right-2.5 flex items-center">{trailing}</div> : null}
      </div>
      {error ? (
        <p id={errorId} className="mt-1.5 pl-1 text-[12.5px] text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}
