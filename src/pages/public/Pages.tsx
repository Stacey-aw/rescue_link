import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';
import { PageIllustration } from '@/components/ui/PageIllustration';
import { Button } from '@/components/ui/primitives/button';
import errorsIllustration from '@/assets/errors.svg';
import homeIllustration from '@/assets/homepage.svg';

export function HomePage() {
  return (
    <main className="min-h-screen bg-background px-4 py-6 md:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-12">
        <header className="flex items-center justify-between">
          <Logo size="sm" />
          <Button variant="outline" asChild><Link to="/login">Log In</Link></Button>
        </header>

        <section className="grid flex-1 items-center gap-8 md:grid-cols-2 md:gap-12 lg:gap-16">
          <div className="order-2 max-w-xl md:order-1">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Rescue Link</p>
            <h1 className="text-[length:var(--type-display-size)] font-bold leading-[var(--type-display-line)] tracking-tight">
              Your space, made simple.
            </h1>
            <p className="mt-4 max-w-md text-base leading-6 text-muted-foreground">
              Everything you need, in one place. No clutter.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild><Link to="/register">Get Started</Link></Button>
              <Button variant="outline" asChild><Link to="/login">Log In</Link></Button>
            </div>
          </div>
          <PageIllustration
            src={homeIllustration}
            alt=""
            aria-hidden="true"
            className="max-w-[85%]"
            containerClassName="order-1 mx-auto w-full max-w-lg md:order-2"
          />
        </section>

        <section className="rounded-2xl bg-secondary px-6 py-8 md:px-8">
          <h2 className="text-[length:var(--type-h2-size)] font-bold leading-[var(--type-h2-line)]">Made for you.</h2>
          <p className="mt-2 text-sm leading-5 text-muted-foreground">Fast, simple, and easy to use.</p>
        </section>
      </div>
    </main>
  );
}

interface ErrorPageProps {
  title: string;
  description: string;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel: string;
  onSecondary: () => void;
}

function ErrorPage({ title, description, primaryLabel, onPrimary, secondaryLabel, onSecondary }: ErrorPageProps) {
  return (
    <main className="flex min-h-screen items-center bg-background px-4 py-8 md:px-6 lg:px-8">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-8 md:grid-cols-2 md:gap-12">
        <PageIllustration
          src={errorsIllustration}
          alt=""
          aria-hidden="true"
          className="max-w-[85%]"
          containerClassName="mx-auto w-full max-w-md"
        />
        <section className="mx-auto w-full max-w-lg">
          <Logo size="sm" />
          <h1 className="mt-8 text-[length:var(--type-h1-size)] font-bold leading-[var(--type-h1-line)] tracking-tight">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-5 text-muted-foreground">{description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button onClick={onPrimary}>{primaryLabel}</Button>
            <Button variant="outline" onClick={onSecondary}>{secondaryLabel}</Button>
          </div>
        </section>
      </div>
    </main>
  );
}

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <ErrorPage
      title="Lost? Let's get you back."
      description="This page doesn't exist or was moved."
      primaryLabel="Go Home"
      onPrimary={() => navigate('/')}
      secondaryLabel="Go Back"
      onSecondary={() => navigate(-1)}
    />
  );
}

export function NetworkErrorPage() {
  const navigate = useNavigate();
  return (
    <ErrorPage
      title="No connection."
      description="Check your internet and try again."
      primaryLabel="Try Again"
      onPrimary={() => window.location.reload()}
      secondaryLabel="Go Home"
      onSecondary={() => navigate('/')}
    />
  );
}

export function GeneralErrorPage() {
  const navigate = useNavigate();
  return (
    <ErrorPage
      title="Something went wrong."
      description="We couldn't load this. Try again."
      primaryLabel="Try Again"
      onPrimary={() => window.location.reload()}
      secondaryLabel="Go Home"
      onSecondary={() => navigate('/')}
    />
  );
}
