import { useMutation } from '@tanstack/react-query'
import { type ChangeEvent, type FormEvent, type ReactNode, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Logo } from '../../components/Logo'
import { Button, TextField } from '../../components/ui'
import { ApiError } from '../../lib/api'
import { useAuth } from '../../lib/useAuth'

function useRedirectBack() {
  const location = useLocation()
  const navigate = useNavigate()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  return () => navigate(from, { replace: true })
}

function AuthShell({ title, children, footer }: { title: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 rounded-2xl border border-line bg-white p-6 sm:p-8">
      <Logo />
      <h1 className="text-2xl font-extrabold">{title}</h1>
      {children}
      <p className="text-sm text-muted">{footer}</p>
    </div>
  )
}

export function LoginPage() {
  const { login } = useAuth()
  const done = useRedirectBack()
  const [form, setForm] = useState({ login: '', password: '' })
  const submit = useMutation({ mutationFn: () => login(form.login.trim(), form.password), onSuccess: done })
  const error = submit.error instanceof ApiError ? submit.error : null

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    submit.mutate()
  }

  return (
    <AuthShell title="Sign in" footer={<>New to Shopatok? <Link to="/register" className="font-bold text-brand">Create an account</Link></>}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <TextField label="Email or mobile number" autoComplete="username" required value={form.login}
          onChange={(e) => setForm({ ...form, login: e.target.value })} error={error?.field('login')} />
        <TextField label="Password" type="password" autoComplete="current-password" required value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} error={error?.field('password')} />
        {error && !error.field('login') && !error.field('password') && <p role="alert" className="text-sm text-danger">{error.message}</p>}
        <Button type="submit" size="lg" loading={submit.isPending}>Sign in</Button>
      </form>
    </AuthShell>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const done = useRedirectBack()
  const [form, setForm] = useState({ name: '', email: '', mobile: '', password: '', password_confirmation: '' })
  const submit = useMutation({
    mutationFn: () => register({ ...form, mobile: form.mobile.trim() || undefined }),
    onSuccess: done,
  })
  const error = submit.error instanceof ApiError ? submit.error : null
  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value })

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    submit.mutate()
  }

  return (
    <AuthShell title="Create your account" footer={<>Already have an account? <Link to="/login" className="font-bold text-brand">Sign in</Link></>}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <TextField label="Full name" autoComplete="name" required value={form.name} onChange={set('name')} error={error?.field('name')} />
        <TextField label="Email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} error={error?.field('email')} />
        <TextField label="Mobile number" type="tel" autoComplete="tel" placeholder="09171234567" value={form.mobile} onChange={set('mobile')}
          error={error?.field('mobile')} hint="Optional. Lets you sign in with your number." />
        <TextField label="Password" type="password" autoComplete="new-password" required value={form.password} onChange={set('password')}
          error={error?.field('password')} hint="At least 8 characters." />
        <TextField label="Confirm password" type="password" autoComplete="new-password" required value={form.password_confirmation} onChange={set('password_confirmation')} />
        {error && Object.keys(error.errors).length === 0 && <p role="alert" className="text-sm text-danger">{error.message}</p>}
        <Button type="submit" size="lg" loading={submit.isPending}>Create account</Button>
      </form>
    </AuthShell>
  )
}
