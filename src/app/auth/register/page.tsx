'use client'

import { useState, FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, UserPlus, BookOpen, AlertCircle, CheckCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/utils'

interface FormState {
  fullName: string
  username: string
  email: string
  password: string
  confirmPassword: string
  role: 'student' | 'contributor'
}

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: 'At least 8 characters', pass: password.length >= 8 },
    { label: 'Contains a number', pass: /\d/.test(password) },
    { label: 'Contains uppercase letter', pass: /[A-Z]/.test(password) },
  ]
  const passed = checks.filter(c => c.pass).length

  const strength = ['', 'Weak', 'Fair', 'Strong']
  const colors = ['', 'bg-red-400', 'bg-amber-400', 'bg-emerald-400']

  if (!password) return null

  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1.5">
        {[1, 2, 3].map(i => (
          <div
            key={i}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors',
              i <= passed ? colors[passed] : 'bg-slate-200 dark:bg-slate-700'
            )}
          />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-0.5">
          {checks.map(({ label, pass }) => (
            <span
              key={label}
              className={cn(
                'text-[10px] flex items-center gap-1',
                pass ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
              )}
            >
              <CheckCircle size={9} className={pass ? '' : 'opacity-30'} />
              {label}
            </span>
          ))}
        </div>
        {passed > 0 && (
          <span className={cn('text-xs font-medium', colors[passed].replace('bg-', 'text-'))}>
            {strength[passed]}
          </span>
        )}
      </div>
    </div>
  )
}

export default function RegisterPage() {
  const { signUp } = useAuth()
  const router = useRouter()

  const [form, setForm] = useState<FormState>({
    fullName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const update = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (!form.username.trim()) {
      setError('Please choose a username.')
      return
    }

    setLoading(true)
    const { error: authError } = await signUp(
      form.email.trim(),
      form.password,
      form.fullName.trim(),
      form.username.trim().toLowerCase().replace(/\s+/g, '_')
    )

    if (authError) {
      setError(
        authError.message.includes('already registered')
          ? 'This email is already in use. Try signing in instead.'
          : authError.message
      )
      setLoading(false)
      return
    }

    setSuccess(true)
    setTimeout(() => router.push('/auth/login'), 3000)
  }

  if (success) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 mb-4">
            <CheckCircle size={28} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Account created!</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            Check your inbox to confirm your email address, then sign in.
          </p>
          <Link href="/auth/login" className="btn-primary mt-6 justify-center">
            Go to sign in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white mb-4 shadow-glow">
            <BookOpen size={22} strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Create your account</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
            Join thousands of students sharing academic resources
          </p>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-card p-8">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Error */}
            {error && (
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-sm">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                {error}
              </div>
            )}

            {/* Full name */}
            <div>
              <label htmlFor="fullName" className="form-label">Full name</label>
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                value={form.fullName}
                onChange={update('fullName')}
                placeholder="Thabo Nkosi"
                required
                className="form-input"
              />
            </div>

            {/* Username */}
            <div>
              <label htmlFor="username" className="form-label">Username</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">@</span>
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  value={form.username}
                  onChange={update('username')}
                  placeholder="thabo_nkosi"
                  required
                  className="form-input pl-7"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="form-label">Email address</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={update('email')}
                placeholder="you@university.ac.za"
                required
                className="form-input"
              />
            </div>

            {/* Role */}
            <div>
              <label htmlFor="role" className="form-label">I am a</label>
              <div className="grid grid-cols-2 gap-3">
                {(['student', 'contributor'] as const).map(r => (
                  <label
                    key={r}
                    className={cn(
                      'flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors',
                      form.role === r
                        ? 'border-brand-400 bg-brand-50 dark:border-brand-600 dark:bg-brand-950/40'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    )}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={r}
                      checked={form.role === r}
                      onChange={() => setForm(prev => ({ ...prev, role: r }))}
                      className="sr-only"
                    />
                    <div className={cn(
                      'h-3.5 w-3.5 rounded-full border-2 flex items-center justify-center transition-colors',
                      form.role === r ? 'border-brand-600 dark:border-brand-400' : 'border-slate-300 dark:border-slate-600'
                    )}>
                      {form.role === r && (
                        <div className="h-1.5 w-1.5 rounded-full bg-brand-600 dark:bg-brand-400" />
                      )}
                    </div>
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300 capitalize">{r}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="form-label">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={update('password')}
                  placeholder="Min. 8 characters"
                  required
                  className="form-input pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <PasswordStrength password={form.password} />
            </div>

            {/* Confirm password */}
            <div>
              <label htmlFor="confirmPassword" className="form-label">Confirm password</label>
              <input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={update('confirmPassword')}
                placeholder="Re-enter your password"
                required
                className={cn(
                  'form-input',
                  form.confirmPassword && form.confirmPassword !== form.password
                    ? 'border-red-400 focus:ring-red-400'
                    : ''
                )}
              />
              {form.confirmPassword && form.confirmPassword !== form.password && (
                <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !form.email || !form.password || !form.fullName}
              className="btn-primary w-full mt-2"
            >
              {loading ? (
                <>
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating account…
                </>
              ) : (
                <>
                  <UserPlus size={16} />
                  Create account
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-slate-600 dark:text-slate-400 mt-6">
            Already have an account?{' '}
            <Link href="/auth/login" className="text-brand-600 dark:text-brand-400 font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
