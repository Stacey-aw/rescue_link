import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { useAuth, getDashboardPath } from '@/context/AuthContext';
import { Logo } from '@/components/ui/Logo';
import { PageIllustration } from '@/components/ui/PageIllustration';
import { Alert, AlertDescription } from '@/components/ui/primitives/alert';
import { Button } from '@/components/ui/primitives/button';
import { Input } from '@/components/ui/primitives/input';
import loginIllustration from '@/assets/logins.svg';

export function LoginPage() {
  const navigate = useNavigate();
  const { user, login, authError, authMessage } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate(getDashboardPath(user.role), { replace: true });
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      if (result.role) {
        navigate(getDashboardPath(result.role));
      } else {
        navigate('/');
      }
    } else if (result.error === 'pending') {
      navigate('/pending-approval');
    } else {
      setError(result.error || 'Login failed.');
    }
  };

  return (
    <main className="grid min-h-screen bg-background md:grid-cols-2">
      <section className="hidden items-center justify-center bg-secondary px-8 py-12 md:flex lg:px-16">
        <div className="flex w-full max-w-xl flex-col items-center gap-8">
          <div className="self-start"><Logo size="md" light /></div>
          <PageIllustration
            src={loginIllustration}
            alt=""
            aria-hidden="true"
            variant="drift"
            tone="accent"
            className="max-w-[85%]"
            containerClassName="w-full max-w-md"
          />
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-8 md:px-8 lg:px-16">
        <div className="w-full max-w-md">
          <div className="mx-auto mb-6 w-full max-w-48 md:hidden">
            <PageIllustration src={loginIllustration} alt="" aria-hidden="true" variant="drift" tone="accent" />
          </div>
          <div className="mb-8 flex justify-center md:hidden"><Logo size="sm" /></div>
          <h1 className="text-[length:var(--type-h1-size)] font-bold leading-[var(--type-h1-line)] tracking-tight">
            Welcome back
          </h1>
          <p className="mt-2 text-sm leading-5 text-muted-foreground">Log in to continue where you left off.</p>

          <div className="mt-6 space-y-3">
            {error && (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {authMessage && (
              <Alert className="border-warning-surface bg-warning-surface text-warning" role="status">
                <AlertCircle />
                <AlertDescription>{authMessage}</AlertDescription>
              </Alert>
            )}
            {authError && (
              <Alert className="border-warning-surface bg-warning-surface text-warning" role="status">
                <AlertCircle />
                <AlertDescription>{authError}</AlertDescription>
              </Alert>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div className="space-y-2">
              <label className="label" htmlFor="login-email">Email address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="pl-12"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="label" htmlFor="login-password">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="pl-12 pr-12"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className="absolute right-2 top-2"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </Button>
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="link" size="xs" className="text-sm">
                Forgot password?
              </Button>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <><Loader2 className="animate-spin" /> Logging in...</> : 'Log In'}
            </Button>
          </form>

          <p className="mt-8 text-center text-sm text-muted-foreground">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-foreground underline-offset-4 hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
