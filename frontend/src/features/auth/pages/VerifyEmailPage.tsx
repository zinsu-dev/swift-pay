import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useEffect, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { CheckCircle2 } from 'lucide-react';
import { Button, ErrorState, Input, useToast } from '@/components/ui';
import { resendVerification, verifyEmail } from '@/lib/api/auth';
import type { ApiError } from '@/types/api';
import type { VerifyEmailResponse } from '@/types/auth';

const resendSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
});

type ResendValues = z.infer<typeof resendSchema>;

function ResendForm(): React.JSX.Element {
  const { success } = useToast();
  const resend = useMutation<{ sent: boolean }, ApiError, string>({ mutationFn: resendVerification });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResendValues>({ resolver: zodResolver(resendSchema), defaultValues: { email: '' } });

  return (
    <form
      onSubmit={handleSubmit((values) =>
        resend.mutate(values.email, {
          onSuccess: () => success({ title: 'Email sent', description: 'Check your inbox for a new link.' }),
        }),
      )}
      noValidate
      className="mt-4 space-y-3"
    >
      <Input label="Email" type="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
      {resend.isError && (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
          {resend.error?.message ?? 'Could not resend. Try again.'}
        </p>
      )}
      <Button type="submit" variant="secondary" loading={resend.isPending} className="w-full">
        Resend verification email
      </Button>
    </form>
  );
}

/**
 * Verify-email — public page. Auto-verifies ?token=, otherwise explains the
 * inbox flow and offers a resend form.
 */
export function VerifyEmailPage(): React.JSX.Element {
  useDocumentTitle('Verify email');
  const [params] = useSearchParams();
  const token = params.get('token');
  const { success } = useToast();
  const started = useRef(false);

  const verify = useMutation<VerifyEmailResponse, ApiError, string>({ mutationFn: verifyEmail });
  const { mutate } = verify;

  useEffect(() => {
    if (token && !started.current) {
      started.current = true;
      mutate(token, { onSuccess: () => success({ title: 'Email verified' }) });
    }
  }, [token, mutate, success]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6">
        {token ? (
          <>
            {verify.isPending && (
              <div role="status" aria-label="Verifying email" className="flex flex-col items-center gap-3 py-8">
                <span aria-hidden className="size-10 animate-spin rounded-full border-[3px] border-border border-t-brand" />
                <p className="text-sm font-medium text-text-secondary">Verifying your email…</p>
              </div>
            )}
            {verify.isSuccess && (
              <div className="flex flex-col items-center gap-2 py-6 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-success/10">
                  <CheckCircle2 aria-hidden size={24} className="text-success" />
                </span>
                <h1 className="text-xl font-bold text-text">Email verified</h1>
                <p className="text-sm text-text-secondary">Your wallet is ready to use.</p>
                <Link to="/login" className="mt-3 block w-full">
                  <Button className="w-full">Continue to login</Button>
                </Link>
              </div>
            )}
            {verify.isError && (
              <>
                <ErrorState
                  title="Verification failed"
                  hint={verify.error?.message ?? 'This link is invalid or expired.'}
                  retryLabel="Try again"
                  onRetry={() => mutate(token)}
                />
                <ResendForm />
              </>
            )}
          </>
        ) : (
          <>
            <h1 className="text-2xl font-extrabold text-text">Check your inbox</h1>
            <p className="mt-1 text-sm text-text-secondary">
              We sent a verification link to your email. Open it on this device — or request a new one below.
            </p>
            <ResendForm />
            <p className="mt-4 text-center text-sm text-text-secondary">
              <Link to="/login" className="font-semibold text-brand hover:underline">
                Back to login
              </Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
