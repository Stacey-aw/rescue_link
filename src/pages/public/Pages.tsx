import { Link, useNavigate } from 'react-router-dom';
import { Building2, HeartPulse, Zap } from 'lucide-react';
import { Blob } from '@/components/ui/Blob';
import { Logo } from '@/components/ui/Logo';
import { PageIllustration } from '@/components/ui/PageIllustration';
import { Button } from '@/components/ui/primitives/button';
import errorsIllustration from '@/assets/errors.svg';
import homeIllustration from '@/assets/homepage.svg';
import emergencyPhoto from '@/assets/med-homepage.jpg';

const emergencySteps = [
  { label: 'Vitals', description: 'Capture incident details and available measurements.' },
  { label: 'Priority', description: 'Assign triage priority and required services.' },
  { label: 'Location', description: 'Set the patient pickup point.' },
  { label: 'Hospital', description: 'Review nearby facilities and select a destination.' },
  { label: 'Start trip', description: 'Check the route and start the trip.' },
];

export function HomePage() {
  return (
    <div className="min-h-screen">
      <div className="bg-grain-lime px-4 md:px-6 lg:px-8">
        <header className="mx-auto flex max-w-7xl items-center justify-between py-4">
          <Logo size="sm" />
          <Button variant="outline" asChild><Link to="/login">Log In</Link></Button>
        </header>

        <main className="mx-auto max-w-7xl">
          <section className="grid items-center gap-8 py-8 md:grid-cols-2 md:py-12">
            <div className="max-w-xl">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Rescue Link</p>
              <h1 className="text-[length:var(--type-display-size)] font-bold leading-[var(--type-display-line)] tracking-tight">
                Faster care, when it counts.
              </h1>
              <p className="mt-4 max-w-md text-base leading-6 text-muted-foreground">
                Connecting paramedics and hospitals in real time.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild><Link to="/register">Get Started</Link></Button>
                <Button variant="outline" asChild><Link to="/login">Log In</Link></Button>
              </div>
            </div>
            <Blob
              variant="asymmetric"
              tone="accent"
              size="100%"
              className="mx-auto aspect-[3/2] w-full max-w-[36rem]"
            >
              <img
                src={emergencyPhoto}
                alt="Paramedics bringing a patient into a hospital emergency department"
                className="h-full w-full object-cover"
              />
            </Blob>
          </section>

          <section className="border-t border-border/70 py-8" aria-labelledby="care-heading">
            <div className="mb-6">
              <h2 id="care-heading" className="text-[length:var(--type-h2-size)] font-bold leading-[var(--type-h2-line)]">
                Emergencies shouldn't wait.
              </h2>
              <p className="mt-2 text-sm leading-5 text-muted-foreground">
                Paramedics and hospitals, connected in seconds.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <article className="rounded-xl border border-border/80 bg-secondary p-4">
                <Zap className="mb-3 size-5 text-foreground" aria-hidden="true" />
                <h3 className="font-semibold">Faster response</h3>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">Paramedics reach patients sooner.</p>
              </article>
              <article className="rounded-xl border border-border/80 bg-secondary p-4">
                <Building2 className="mb-3 size-5 text-foreground" aria-hidden="true" />
                <h3 className="font-semibold">Instant handover</h3>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">Hospitals prepared before arrival.</p>
              </article>
              <article className="rounded-xl border border-border/80 bg-secondary p-4">
                <HeartPulse className="mb-3 size-5 text-foreground" aria-hidden="true" />
                <h3 className="font-semibold">Better care</h3>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">Right hospital, right time.</p>
              </article>
            </div>
          </section>

          <section className="border-t border-border/70 py-8" aria-labelledby="workflow-heading">
            <div>
              <div className="flex items-center justify-between gap-6">
                <h2 id="workflow-heading" className="text-[length:var(--type-h2-size)] font-bold leading-[var(--type-h2-line)]">
                  How it works
                </h2>
                <PageIllustration
                  src={homeIllustration}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  variant="petal"
                  tone="auxiliary"
                  className="max-w-[90%]"
                  containerClassName="hidden w-36 shrink-0 sm:block"
                />
              </div>
              <ol className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-5">
                  {emergencySteps.map((step, index) => (
                    <li key={step.label} className="rounded-xl border border-border/80 bg-secondary p-3">
                      <span className="mb-3 flex size-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">
                        {index + 1}
                      </span>
                      <h3 className="font-semibold">{step.label}</h3>
                      <p className="mt-1 text-xs leading-4 text-muted-foreground">{step.description}</p>
                    </li>
                  ))}
              </ol>
            </div>
          </section>
        </main>
      </div>

      <footer className="bg-[var(--surface-dark)] px-4 py-6 text-[var(--text-on-dark)] md:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <Logo size="sm" light />
            <p className="text-sm text-[var(--nav-text-muted)]">Faster emergency care, together.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-[var(--nav-text-muted)]">
            <a href="#" className="transition-colors hover:text-[var(--surface-primary)]">About</a>
            <a href="#" className="transition-colors hover:text-[var(--surface-primary)]">Privacy Notice</a>
            <a href="#" className="transition-colors hover:text-[var(--surface-primary)]">Terms &amp; Conditions</a>
            <a href="#" className="transition-colors hover:text-[var(--surface-primary)]">Contact</a>
          </nav>
          <p className="text-xs text-[var(--nav-text-muted)]">© {new Date().getFullYear()} Rescue Link</p>
        </div>
      </footer>
    </div>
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
          variant="petal"
          tone="accent"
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
