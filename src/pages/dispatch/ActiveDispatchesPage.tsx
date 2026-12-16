import { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Eye, Clock, Siren } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Alert, AlertDescription } from '@/components/ui/primitives/alert';
import { Badge as ShadcnBadge } from '@/components/ui/primitives/badge';
import { Button as ShadcnButton } from '@/components/ui/primitives/button';
import { Skeleton } from '@/components/ui/primitives/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/primitives/dialog';
import { triageCategories } from '@/data/dispatchConstants';
import { useDispatchCases, useDispatchHospitals } from '@/hooks/useDispatchData';
import { DispatchDataState } from '@/components/dispatch/DispatchDataState';
import { PaymentForm } from '@/components/dispatch/PaymentForm';
import { getEmergencyPayments, type PaymentRecord } from '@/services/payments';
import type { EmergencyCase } from '@/types';

function DispatchPaymentBlock({ emergencyCase }: { emergencyCase: EmergencyCase }) {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const fetching = useRef(false);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      if (fetching.current) return;
      fetching.current = true;
      try {
        const nextPayments = await getEmergencyPayments(emergencyCase.id);
        if (active) {
          setPayments(nextPayments);
          setError('');
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Payment details could not be loaded.');
      } finally {
        fetching.current = false;
        if (active) setLoading(false);
      }
    };
    void refresh();
    const interval = window.setInterval(() => void refresh(), 5_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [emergencyCase.id]);

  const successful = payments.filter((payment) => payment.status === 'success');
  const latest = successful[0] || payments.find((payment) => payment.status === 'pending') || payments[0];
  const isPaid = successful.length > 0;
  const isPending = !isPaid && payments.some((payment) => payment.status === 'pending');
  const badgeLabel = isPaid ? 'Paid' : isPending ? 'Pending' : 'Unpaid';
  const badgeStyle = isPaid
    ? 'bg-success-surface text-success'
    : isPending
      ? 'bg-warning-surface text-warning'
      : 'bg-secondary text-muted-foreground';
  const payerName = latest
    ? [latest.payerFirstName, latest.payerSecondName].filter(Boolean).join(' ')
    : '';

  const applyPaymentUpdate = (updated: PaymentRecord) => {
    setPayments((current) => [updated, ...current.filter((payment) => payment.id !== updated.id)]);
  };

  return (
    <div className="min-w-[190px] space-y-2" onClick={(event) => event.stopPropagation()}>
      {loading ? (
        <div className="space-y-2" aria-label="Loading payment details">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-4 w-32" />
        </div>
      ) : (
        <>
          <ShadcnBadge variant="outline" className={`border-transparent ${badgeStyle}`}>{badgeLabel}</ShadcnBadge>
          {latest && (
            <div className="space-y-0.5 text-xs text-navy-600">
              {Number.isFinite(latest.amount) && <p>KES {latest.amount.toLocaleString()}</p>}
              {payerName && <p>{payerName}</p>}
              {latest.phone && <p>{latest.phone}</p>}
              {isPaid && latest.mpesaReceipt && <p className="font-medium">Receipt: {latest.mpesaReceipt}</p>}
            </div>
          )}
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          {!isPaid && !isPending && (
            <ShadcnButton type="button" size="sm" onClick={() => setDialogOpen(true)}>
              Complete payment
            </ShadcnButton>
          )}
          {isPending && <p className="text-xs text-warning" role="status">Waiting for M-Pesa confirmation.</p>}
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[calc(100vh-3rem)] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Complete payment</DialogTitle>
            <DialogDescription>Enter the payer details and send an M-Pesa prompt.</DialogDescription>
          </DialogHeader>
          <PaymentForm
            key={emergencyCase.id}
            emergencyId={emergencyCase.id}
            clientRef={emergencyCase.payment_client_ref}
            defaultPhone={emergencyCase.next_of_kin_phone}
            onPaymentUpdate={applyPaymentUpdate}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ActiveDispatchesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const liveCases = useDispatchCases();
  const hospitals = useDispatchHospitals();

  const cases = useMemo(() => {
    let list = liveCases.data.filter((c) => !['completed', 'cancelled'].includes(c.status));
    if (search) list = list.filter((c) => c.case_reference.toLowerCase().includes(search.toLowerCase()));
    if (statusFilter) list = list.filter((c) => c.status === statusFilter);
    return list;
  }, [liveCases.data, search, statusFilter]);

  const elapsed = (time: string) => {
    const diff = Date.now() - new Date(time).getTime();
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  return (
    <div>
      <PageHeader
        title="Active Dispatches"
        description="Live monitoring of all active emergency dispatches."
        breadcrumbs={[{ label: 'Paramedic Dispatch' }, { label: 'Active Dispatches' }]}
      />

      <Card className="mb-4">
        <div className="p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-300" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-10" placeholder="Search by case ID..." />
          </div>
          <select className="input sm:w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="dispatched">Dispatched</option>
            <option value="in_transit">In Transit</option>
            <option value="arrived">Arrived</option>
            <option value="hospital_confirmed">Hospital Confirmed</option>
          </select>
        </div>
      </Card>

      {(liveCases.loading || hospitals.loading || liveCases.error || hospitals.error) ? <DispatchDataState loading={liveCases.loading || hospitals.loading} error={liveCases.error || hospitals.error} retry={() => { liveCases.retry(); hospitals.retry(); }} /> : <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-navy-50">
                <th className="text-left text-xs font-semibold text-navy-400 uppercase px-4 py-3">Case ID</th>
                <th className="text-left text-xs font-semibold text-navy-400 uppercase px-4 py-3">Triage</th>
                <th className="text-left text-xs font-semibold text-navy-400 uppercase px-4 py-3">Location</th>
                <th className="text-left text-xs font-semibold text-navy-400 uppercase px-4 py-3">Hospital</th>
                <th className="text-left text-xs font-semibold text-navy-400 uppercase px-4 py-3">Status</th>
                <th className="text-left text-xs font-semibold text-navy-400 uppercase px-4 py-3">Payment</th>
                <th className="text-left text-xs font-semibold text-navy-400 uppercase px-4 py-3">Elapsed</th>
                <th className="text-left text-xs font-semibold text-navy-400 uppercase px-4 py-3">Last Update</th>
                <th className="text-right text-xs font-semibold text-navy-400 uppercase px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {cases.map((c) => {
                const triage = triageCategories.find((t) => t.id === c.triage_category);
                const hospital = hospitals.data.find((item) => item.id === c.assigned_hospital_id);
                return (
                  <tr key={c.id} className="border-b border-navy-50/50 hover:bg-navy-50/30 cursor-pointer" onClick={() => navigate(`/dispatch/active/${c.id}`)}>
                    <td className="px-4 py-3 text-sm font-medium text-navy-800 flex items-center gap-2">
                      {triage?.priority === 1 && <Siren size={14} className="text-triage-red animate-pulse" />}
                      {c.case_reference}
                    </td>
                    <td className="px-4 py-3"><Badge variant={triage?.color === 'triage-red' ? 'triage-red' : triage?.color === 'triage-orange' ? 'triage-orange' : 'info'}>{triage?.label}</Badge></td>
                    <td className="px-4 py-3 text-sm text-navy-500 max-w-[120px] truncate">{c.location_address || `${c.patient_latitude.toFixed(2)}, ${c.patient_longitude.toFixed(2)}`}</td>
                    <td className="px-4 py-3 text-sm text-navy-500">{hospital?.name || c.external_destination?.name || '—'}{c.external_destination && <span className="ml-1 text-xs text-amber-700">(External)</span>}</td>
                    <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3"><DispatchPaymentBlock emergencyCase={c} /></td>
                    <td className="px-4 py-3"><span className="text-sm font-medium text-navy-700 flex items-center gap-1"><Clock size={12} />{elapsed(c.created_time)}</span></td>
                    <td className="px-4 py-3 text-sm text-navy-400">{new Date(c.updated_time).toLocaleTimeString()}</td>
                    <td className="px-4 py-3"><div className="flex justify-end"><button className="p-1.5 rounded text-navy-500 hover:bg-navy-50"><Eye size={16} /></button></div></td>
                  </tr>
                );
              })}
              {cases.length === 0 && <tr><td colSpan={9} className="text-center py-12 text-sm text-navy-400">No active dispatches.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>}
    </div>
  );
}
