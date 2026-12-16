import { auth } from '../../firebaseConfig.js';

export type PaymentStatus = 'pending' | 'success' | 'failed' | 'cancelled' | 'timeout';

export interface PaymentRecord {
  id: string;
  emergencyId: string | null;
  clientRef: string | null;
  phone: string | null;
  amount: number;
  payerFirstName: string;
  payerSecondName: string | null;
  status: PaymentStatus;
  mpesaReceipt: string | null;
  transactionDate: string | null;
  resultCode: string | null;
  resultDesc: string | null;
  createdAt: string;
  updatedAt: string;
  reconciliationError: string | null;
}

interface StkPushInput {
  phone: string;
  amount: number;
  firstName: string;
  secondName?: string;
  emergencyId?: string;
  clientRef?: string;
}

interface StkPushResponse {
  id: string;
  status: 'pending';
}

function apiBaseUrl(): string {
  const configuredUrl = import.meta.env.VITE_API_URL;
  if (!configuredUrl) throw new Error('Payment service is not configured. Contact your administrator.');
  return configuredUrl.replace(/\/+$/, '');
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in again to make a payment.');
  const token = await user.getIdToken();
  const response = await fetch(`${apiBaseUrl()}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...init.headers,
    },
  });
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error('The payment service returned an unreadable response.');
  }
  if (!response.ok) {
    const message = body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
      ? body.error
      : 'The payment request could not be completed.';
    throw new Error(message);
  }
  return body as T;
}

export function normalizeMpesaPhone(input: string): string | null {
  const phone = input.trim().replace(/[\s-]/g, '');
  let normalized: string;
  if (/^0[17]\d{8}$/.test(phone)) normalized = `254${phone.slice(1)}`;
  else if (/^[17]\d{8}$/.test(phone)) normalized = `254${phone}`;
  else if (/^\+?254[17]\d{8}$/.test(phone)) normalized = phone.replace(/^\+/, '');
  else return null;
  return /^254(7|1)\d{8}$/.test(normalized) ? normalized : null;
}

export function startStkPush(input: StkPushInput): Promise<StkPushResponse> {
  return apiRequest('/api/payments/stk-push', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getPayment(paymentId: string): Promise<PaymentRecord> {
  return apiRequest(`/api/payments/${encodeURIComponent(paymentId)}`);
}

export async function getEmergencyPayments(emergencyId: string): Promise<PaymentRecord[]> {
  const response = await apiRequest<{ payments: PaymentRecord[] }>(
    `/api/payments/emergency/${encodeURIComponent(emergencyId)}`,
  );
  return response.payments;
}
