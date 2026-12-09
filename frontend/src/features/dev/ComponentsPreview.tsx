import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Moon, Plus, Send, Sun, Trash2 } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { formatNaira } from '@/lib/money';
import {
  Avatar,
  BalanceCard,
  Button,
  ConfirmDialog,
  DataTable,
  Drawer,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  MoneyInput,
  Pagination,
  PasswordInput,
  PinInput,
  SearchField,
  Select,
  Skeleton,
  StatusBadge,
  Tabs,
  TransactionRow,
  useToast,
  type DataColumn,
} from '@/components/ui';

interface DemoUser {
  id: string;
  name: string;
  bank: string;
  kobo: number;
  status: 'pending' | 'success' | 'failed';
}

const DEMO_USERS: DemoUser[] = [
  { id: 'u1', name: 'Adaeze Okafor', bank: 'GTBank', kobo: 24575000, status: 'success' },
  { id: 'u2', name: 'Tunde Bakare', bank: 'Kuda', kobo: 1230000, status: 'success' },
  { id: 'u3', name: 'Fatima Bello', bank: 'OPay', kobo: 8800000, status: 'pending' },
  { id: 'u4', name: 'Emeka Nwosu', bank: 'First Bank', kobo: 315000, status: 'failed' },
  { id: 'u5', name: 'Aisha Musa', bank: 'Moniepoint', kobo: 15000000, status: 'success' },
  { id: 'u6', name: 'Chiamaka Eze', bank: 'OPay', kobo: 4200000, status: 'pending' },
  { id: 'u7', name: 'Ibrahim Danjuma', bank: 'Zenith', kobo: 67000000, status: 'success' },
  { id: 'u8', name: 'Ngozi Felix', bank: 'Access', kobo: 980000, status: 'success' },
  { id: 'u9', name: 'Seun Adeleke', bank: 'Kuda', kobo: 2300000, status: 'failed' },
  { id: 'u10', name: 'Hauwa Sani', bank: 'Jaiz', kobo: 11400000, status: 'success' },
];

const STATUS_LABEL: Record<DemoUser['status'], string> = {
  pending: 'Pending KYC',
  success: 'Active',
  failed: 'Frozen',
};

const USER_COLUMNS: Array<DataColumn<DemoUser>> = [
  {
    key: 'name',
    header: 'User',
    sortable: true,
    sortValue: (u) => u.name,
    render: (u) => (
      <span className="flex items-center gap-2">
        <Avatar name={u.name} size="sm" />
        <span className="font-semibold">{u.name}</span>
      </span>
    ),
  },
  { key: 'bank', header: 'Bank', sortable: true, sortValue: (u) => u.bank, hideOnMobile: true, render: (u) => u.bank },
  {
    key: 'balance',
    header: 'Balance',
    sortable: true,
    sortValue: (u) => u.kobo,
    render: (u) => (
      <span className="money font-bold" data-testid={`balance-${u.id}`}>
        {formatNaira(u.kobo)}
      </span>
    ),
  },
  { key: 'status', header: 'Status', render: (u) => <StatusBadge status={u.status} label={STATUS_LABEL[u.status]} /> },
];

const BANKS = [
  { value: 'gtb', label: 'GTBank' },
  { value: 'kuda', label: 'Kuda' },
  { value: 'opay', label: 'OPay' },
  { value: 'moniepoint', label: 'Moniepoint' },
];

function PreviewSection({ title, children }: { title: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <section aria-label={title} className="rounded-xl border border-border bg-surface p-4 md:p-5">
      <h2 className="mb-3 text-lg font-bold text-text">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

/**
 * DEV ONLY — visual catalog of every component in every state.
 * Route: /dev/components. Never linked from production UI.
 */
export function ComponentsPreview(): React.JSX.Element {
  const { theme, toggle } = useTheme();
  const { success, error, info } = useToast();
  const dark = theme === 'dark';

  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [moneyKobo, setMoneyKobo] = useState<number | null>(null);
  const [pin4, setPin4] = useState('');
  const [pin6, setPin6] = useState('');
  const [pinError, setPinError] = useState<string | undefined>();
  const [bank, setBank] = useState('');
  const [query, setQuery] = useState('Adaeze');
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(0);
  const [bigPage, setBigPage] = useState(0);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-4 bg-background p-4 pb-16 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-text-muted">SwiftPay • Dev only</p>
          <h1 className="text-2xl font-extrabold text-text">Component library</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Every component, every state. <Link to="/" className="font-semibold text-brand">← Back to smoke test</Link>
          </p>
        </div>
        <button
          type="button"
          onClick={toggle}
          aria-pressed={dark}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border bg-surface text-text"
        >
          {dark ? <Sun aria-hidden size={18} /> : <Moon aria-hidden size={18} />}
        </button>
      </header>

      <PreviewSection title="Buttons — variants, sizes, states">
        <div className="flex flex-wrap gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <Button size="icon" aria-label="Send money"><Send /></Button>
          <Button size="icon" variant="secondary" aria-label="Add"><Plus /></Button>
          <Button size="icon" variant="danger" aria-label="Delete"><Trash2 /></Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button loading>Sending…</Button>
          <Button disabled>Disabled</Button>
          <Button variant="secondary" disabled>Disabled secondary</Button>
        </div>
      </PreviewSection>

      <PreviewSection title="Inputs — label, helper, error, disabled">
        <div className="grid gap-3 md:grid-cols-2">
          <Input label="Full name" placeholder="Adaeze Okafor" helper="As on your BVN." />
          <Input label="Phone" placeholder="0803…" error="Enter a valid Nigerian phone." />
          <Input label="Disabled" placeholder="Can't type here" disabled />
          <PasswordInput label="Password" placeholder="••••••••" />
        </div>
      </PreviewSection>

      <PreviewSection title="MoneyInput — ₦ prefix, live grouping, kobo output">
        <MoneyInput label="Amount" helper="Minimum ₦100.00" onValueChange={setMoneyKobo} />
        <p className="text-sm text-text-secondary" aria-live="polite">
          Reported kobo: <strong className="money text-text">{moneyKobo === null ? 'null' : moneyKobo.toLocaleString('en-NG')}</strong>
          {moneyKobo !== null && <span className="money"> ({formatNaira(moneyKobo)})</span>}
        </p>
        <MoneyInput label="Controlled (250000 kobo)" valueKobo={250000} onValueChange={() => undefined} />
        <MoneyInput label="With error" error="Enter an amount." onValueChange={() => undefined} />
      </PreviewSection>

      <PreviewSection title="PinInput — 4/6 boxes, paste, masked, error">
        <PinInput length={4} value={pin4} onChange={(v) => { setPin4(v); setPinError(v.length > 0 && v.length < 4 ? 'Enter all 4 digits.' : undefined); }} error={pinError} />
        <PinInput length={6} value={pin6} onChange={setPin6} masked label="6-digit masked" />
      </PreviewSection>

      <PreviewSection title="Select + SearchField">
        <div className="grid gap-3 md:grid-cols-2">
          <Select label="Bank" options={BANKS} value={bank} onValueChange={setBank} placeholder="Choose bank" helper="Where should we settle?" />
          <Select label="With error" options={BANKS} error="Pick a bank to continue." placeholder="Choose bank" />
        </div>
        <SearchField label="Search" value={query} onChange={setQuery} placeholder="Search transactions…" />
        <SearchField label="Empty search" value="" onChange={() => undefined} placeholder="Type to see the clear button…" />
      </PreviewSection>

      <PreviewSection title="Overlays — Modal, Drawer, ConfirmDialog">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setModalOpen(true)}>Open modal</Button>
          <Button variant="secondary" onClick={() => setDrawerOpen(true)}>Open drawer</Button>
          <Button variant="danger" onClick={() => { setConfirmLoading(false); setConfirmOpen(true); }}>Delete wallet…</Button>
        </div>
        <Modal
          open={modalOpen}
          onOpenChange={setModalOpen}
          title="Confirm transfer"
          description="Check the details — transfers can't be reversed."
          footer={<><Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={() => setModalOpen(false)}>Send ₦25,000.00</Button></>}
        >
          <p className="rounded-md bg-brand-soft p-3 text-sm text-text">To <strong>Chiamaka Eze • OPay</strong> — arrives in seconds.</p>
        </Modal>
        <Drawer open={drawerOpen} onOpenChange={setDrawerOpen} title="Transaction details" description="Bottom sheet on mobile, side panel on desktop.">
          <p className="text-sm text-text-secondary">Receipt, reference, and report-issue actions live here.</p>
          <Button onClick={() => setDrawerOpen(false)} className="mt-4 w-full">Done</Button>
        </Drawer>
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Delete wallet?"
          message="This removes SwiftPay from this device. Your money stays safe with the bank."
          destructive
          loading={confirmLoading}
          confirmLabel="Yes, delete"
          onConfirm={() => { setConfirmLoading(true); setTimeout(() => { setConfirmLoading(false); setConfirmOpen(false); }, 800); }}
        />
      </PreviewSection>

      <PreviewSection title="Toasts">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => success({ title: 'Transfer sent', description: '₦25,000.00 to Chiamaka' })}>Success toast</Button>
          <Button variant="secondary" size="sm" onClick={() => error({ title: 'Transfer failed', description: 'Check your network and retry' })}>Error toast</Button>
          <Button variant="secondary" size="sm" onClick={() => info({ title: 'Maintenance', description: '11pm–1am tonight' })}>Info toast</Button>
        </div>
      </PreviewSection>

      <PreviewSection title="Skeletons, Empty, Error">
        <div className="grid gap-2">
          <Skeleton variant="line" />
          <Skeleton variant="line" className="w-2/3" />
          <div className="flex items-center gap-3">
            <Skeleton variant="circle" />
            <div className="flex-1 space-y-2"><Skeleton variant="line" /><Skeleton variant="line" className="w-1/2" /></div>
          </div>
          <Skeleton variant="card" />
        </div>
        <EmptyState title="No transactions yet" hint="Send your first transfer." actionLabel="Send money" />
        <ErrorState title="Couldn't load wallet" hint="Check your data connection." onRetry={() => info({ title: 'Retrying…' })} />
      </PreviewSection>

      <PreviewSection title="StatusBadge, Avatar, Tabs, Pagination">
        <div className="flex flex-wrap gap-2">
          <StatusBadge status="pending" />
          <StatusBadge status="success" />
          <StatusBadge status="failed" />
          <StatusBadge status="success" label="Completed" />
        </div>
        <div className="flex items-center gap-3">
          <Avatar name="Adaeze Okafor" size="sm" />
          <Avatar name="Tunde Bakare" />
          <Avatar name="Fatima Bello" size="lg" />
          <Avatar name="Emeka Nwosu" src="https://picsum.photos/seed/swiftpay/112" />
        </div>
        <Tabs tabs={[{ id: 'all', label: 'All' }, { id: 'in', label: 'Money in' }, { id: 'out', label: 'Money out' }]} value={tab} onChange={setTab} ariaLabel="Filter transactions" />
        <Pagination page={page} pageCount={4} onChange={setPage} />
        <Pagination page={bigPage} pageCount={12} onChange={setBigPage} />
      </PreviewSection>

      <PreviewSection title="BalanceCard + TransactionRow">
        <BalanceCard kobo={24575000} />
        <BalanceCard kobo={0} loading />
        <div className="divide-y divide-border rounded-xl border border-border bg-surface px-2">
          <TransactionRow title="Salary — Paystack" date="Today, 09:12" amountKobo={18000000} type="credit" category="Income" />
          <TransactionRow title="Transfer to Chiamaka" date="Today, 08:40" amountKobo={2500000} type="debit" category="Transfer" />
          <TransactionRow title="MTN Airtime" date="Yesterday" amountKobo={200000} type="debit" category="Airtime" />
        </div>
      </PreviewSection>

      <PreviewSection title="DataTable — sort, paginate, mobile cards">
        <DataTable columns={USER_COLUMNS} rows={DEMO_USERS} getRowId={(u) => u.id} pageSize={4} />
        <h3 className="pt-2 text-sm font-bold text-text">Loading state</h3>
        <DataTable columns={USER_COLUMNS} rows={[]} getRowId={(u: DemoUser) => u.id} loading />
        <h3 className="pt-2 text-sm font-bold text-text">Empty state</h3>
        <DataTable columns={USER_COLUMNS} rows={[]} getRowId={(u: DemoUser) => u.id} emptyTitle="No users found" emptyHint="Invite users or adjust your search." />
      </PreviewSection>
    </main>
  );
}
