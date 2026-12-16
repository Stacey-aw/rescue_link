import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/primitives/alert';
import { Badge } from '@/components/ui/primitives/badge';
import { Button } from '@/components/ui/primitives/button';
import { Input } from '@/components/ui/primitives/input';
import { normalizeMpesaPhone, startStkPush, getPaymentStatus, type PaymentRecord, type PaymentStatus } from '@/services/payments';
import { updateDispatchCase } from '@/services/dispatchFirestore';

const WAIT_TIMEOUT_MS = 90_000;
const POLL_INTERVAL_MS = 3_000;

interface PaymentFormProps {
  emergencyId?: string;
  defaultPhone?: string;
  onSkip?: () => void;
  onPaymentUpdate?: (payment: PaymentRecord) => void;
  onAmountChange?: (amount: number | undefined) => void;
}

function paymentMessage(status: PaymentStatus, resultCode: string | null, resultDesc: string | null = null): string {
  if (status === 'paid') return 'Payment received successfully.';
  if (status === 'cancelled') return 'The payment was cancelled on the phone.';
  if (status === 'timeout') return 'The M-Pesa prompt timed out. Try again when ready.';
  if (resultCode === '2001' || /pin/i.test(resultDesc || '')) return 'M-Pesa could not verify the PIN. Check it and try again.';
  if (resultCode === '1' || /insufficient|funds/i.test(resultDesc || '')) return 'There are insufficient M-Pesa funds for this payment.';
  return 'M-Pesa could not complete this payment. Try again.';
}

function statusVariant(status: PaymentStatus) {
  if (status === 'paid') return 'default';
  if (status === 'pending') return 'secondary';
  return 'destructive';
}

export function PaymentForm({
  emergencyId,
  defaultPhone = '',
  onSkip,
  onPaymentUpdate,
  onAmountChange,
}: PaymentFormProps) {
  const [firstName, setFirstName] = useState('');
  const [secondName, setSecondName] = useState('');
  const [phone, setPhone] = useState(() => normalizeMpesaPhone(defaultPhone) || defaultPhone);
  const [amount, setAmount] = useState('');
  const [firstNameTouched, setFirstNameTouched] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [amountTouched, setAmountTouched] = useState(false);
  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const [trackingId, setTrackingId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [waitingExpired, setWaitingExpired] = useState(false);
  const [pollError, setPollError] = useState('');
  const pollStartedAt = useRef(0);
  const lastNotifiedStatus = useRef<PaymentStatus | null>(null);
  const paymentUpdateCallback = useRef(onPaymentUpdate);

  useEffect(() => {
    paymentUpdateCallback.current = onPaymentUpdate;
  }, [onPaymentUpdate]);

  const normalizedPhone = normalizeMpesaPhone(phone);
  const firstNameError = firstNameTouched && !firstName.trim() ? 'Payer first name is required.' : '';
  const phoneError = (phoneTouched || Boolean(phone)) && !normalizedPhone
    ? 'Use a Kenyan M-Pesa number, such as 0712345678 or 254712345678.'
    : '';
  const parsedAmount = Number(amount);
  const amountValid = /^\d+$/.test(amount.trim()) && Number.isSafeInteger(parsedAmount) && parsedAmount >= 1;
  const amountError = (amountTouched || Boolean(amount)) && !amountValid
    ? 'Enter a whole-number amount of at least KES 1.'
    : '';
  const formValid = Boolean(firstName.trim() && normalizedPhone && amountValid);

  useEffect(() => {
    if (!trackingId || waitingExpired) return undefined;
    let active = true;
    let polling = false;
    const poll = async () => {
      if (!active || polling) return;
      if (Date.now() - pollStartedAt.current >= WAIT_TIMEOUT_MS) {
        setWaitingExpired(true);
        setTrackingId('');
        return;
      }
      polling = true;
      try {
        const next = await getPaymentStatus(trackingId);
        if (!active) return;
        setPayment(next);
        paymentUpdateCallback.current?.(next);
        setPollError('');
        if (next.status !== 'pending') {
          setTrackingId('');
          if (next.status === 'paid') {
            const confirmed = { ...next, amount: next.amount ?? Number(amount), payerFirstName: firstName, payerSecondName: secondName || undefined, phone: next.phone || normalizedPhone, paidAt: next.paidAt || new Date().toISOString() };
            setPayment(confirmed);
            paymentUpdateCallback.current?.(confirmed);
            if (emergencyId) void updateDispatchCase(emergencyId, { payment: { ...confirmed, paid: true } } as any).catch(() => toast.error('Payment confirmed, but could not be saved to the emergency record.'));
          }
          if (lastNotifiedStatus.current !== next.status) {
            lastNotifiedStatus.current = next.status;
            if (next.status === 'paid') toast.success(paymentMessage(next.status, next.resultCode, next.resultDesc));
            else toast.error(paymentMessage(next.status, next.resultCode, next.resultDesc));
          }
        }
      } catch (error) {
        if (active) setPollError(error instanceof Error ? error.message : 'Payment status could not be checked.');
      } finally {
        polling = false;
      }
    };
    void poll();
    const interval = window.setInterval(() => void poll(), POLL_INTERVAL_MS);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [trackingId, waitingExpired, amount, firstName, secondName, normalizedPhone, emergencyId]);

  const submit = async () => {
    if (!formValid || !normalizedPhone || isSubmitting) return;
    setIsSubmitting(true);
    setPollError('');
    setWaitingExpired(false);
    lastNotifiedStatus.current = null;
    try {
      const result = await startStkPush({
        phone: normalizedPhone,
        amount: parsedAmount,
        firstName: firstName.trim(),
        secondName: secondName.trim() || undefined,
      });
      pollStartedAt.current = Date.now();
      setPayment({
        checkoutRequestId: result.checkoutRequestId,
        merchantRequestId: result.merchantRequestId,
        phone: normalizedPhone,
        amount: parsedAmount,
        payerFirstName: firstName.trim(),
        payerSecondName: secondName.trim() || null,
        status: 'pending',
      });
      setTrackingId(result.checkoutRequestId);
      toast.info('Check your phone and enter your M-Pesa PIN.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The payment prompt could not be sent.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const tryAgain = () => {
    setPayment(null);
    setTrackingId('');
    setWaitingExpired(false);
    setPollError('');
    lastNotifiedStatus.current = null;
  };

  const stopChecking = () => {
    setWaitingExpired(true);
    setTrackingId('');
  };

  if (payment && payment.status !== 'pending') {
    return (
      <div className="space-y-4">
        <Alert className={payment.status === 'paid' ? 'border-success/30 bg-success-surface' : 'border-warning/30 bg-warning-surface'}>
          <Smartphone aria-hidden="true" />
          <AlertTitle>{paymentMessage(payment.status, payment.resultCode, payment.resultDesc)}</AlertTitle>
          <AlertDescription>
            {payment.status === 'paid' && payment.receiptNumber
              ? `M-Pesa receipt: ${payment.receiptNumber}`
              : payment.status === 'paid'
                ? 'Your payment has been confirmed.'
                : payment.resultDesc || 'No money was confirmed as received.'}
          </AlertDescription>
        </Alert>
        <Badge variant={statusVariant(payment.status)}>{payment.status === 'paid' ? 'Paid' : payment.status}</Badge>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={tryAgain} className="bg-accent text-accent-foreground hover:bg-accent-hover">
            Try again
          </Button>
          {onSkip && <Button type="button" variant="outline" onClick={onSkip}>Skip for now</Button>}
        </div>
      </div>
    );
  }

  if (payment?.status === 'pending') {
    return (
      <div className="space-y-4">
        <Alert className="border-info/30 bg-info-surface">
          <Smartphone aria-hidden="true" />
          <AlertTitle>Check your phone and enter your M-Pesa PIN</AlertTitle>
          <AlertDescription>
            We are checking the payment status.
          </AlertDescription>
        </Alert>
        <Badge variant="secondary">Payment pending</Badge>
        {pollError && <p className="text-sm text-destructive" role="status">{pollError}</p>}
        {waitingExpired ? (
          <Alert className="border-warning/30 bg-warning-surface">
            <AlertTitle>No M-Pesa response yet</AlertTitle>
            <AlertDescription>The request may still complete.</AlertDescription>
          </Alert>
        ) : (
          <p className="text-sm text-muted-foreground">Waiting for M-Pesa to confirm the transaction…</p>
        )}
        <div className="flex flex-wrap gap-2">
          {waitingExpired ? (
              <Button type="button" onClick={tryAgain}>Try again</Button>
          ) : (
            <Button type="button" variant="outline" onClick={stopChecking}>Stop checking</Button>
          )}
          {onSkip && <Button type="button" variant="outline" onClick={onSkip}>Skip for now</Button>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm font-medium">
          <span>First name <span className="text-destructive">*</span></span>
          <Input
            autoComplete="given-name"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            onBlur={() => setFirstNameTouched(true)}
            aria-invalid={Boolean(firstNameError)}
          />
          {firstNameError && <span className="block text-xs text-destructive" role="alert">{firstNameError}</span>}
        </label>
        <label className="space-y-2 text-sm font-medium">
          <span>Second name <span className="text-muted-foreground">(optional)</span></span>
          <Input autoComplete="family-name" value={secondName} onChange={(event) => setSecondName(event.target.value)} />
        </label>
        <label className="space-y-2 text-sm font-medium">
          <span>M-Pesa phone</span>
          <Input
            autoComplete="tel"
            inputMode="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            onBlur={() => {
              setPhoneTouched(true);
              if (normalizedPhone) setPhone(normalizedPhone);
            }}
            aria-invalid={Boolean(phoneError)}
            placeholder="254712345678"
          />
          {phoneError && <span className="block text-xs text-destructive" role="alert">{phoneError}</span>}
        </label>
        <label className="space-y-2 text-sm font-medium">
          <span>Amount (KES)</span>
          <Input
            inputMode="numeric"
            pattern="[0-9]*"
            value={amount}
            onChange={(event) => { setAmount(event.target.value); onAmountChange?.(/^\d+$/.test(event.target.value) && Number(event.target.value) >= 1 ? Number(event.target.value) : undefined); }}
            onBlur={() => setAmountTouched(true)}
            aria-invalid={Boolean(amountError)}
            placeholder="Enter amount"
          />
          {amountError && <span className="block text-xs text-destructive" role="alert">{amountError}</span>}
        </label>
      </div>
      {pollError && <p className="text-sm text-destructive" role="alert">{pollError}</p>}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={() => void submit()}
          disabled={!formValid || isSubmitting}
          className="bg-accent text-accent-foreground hover:bg-accent-hover"
        >
          {isSubmitting ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Smartphone aria-hidden="true" />}
          {isSubmitting ? 'Sending prompt…' : 'Complete payment'}
        </Button>
        {onSkip && <Button type="button" variant="outline" onClick={onSkip}>Skip for now</Button>}
      </div>
    </div>
  );
}
