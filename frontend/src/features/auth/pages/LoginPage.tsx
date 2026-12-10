import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Input, PasswordInput, useToast } from '@/components/ui';
import { safeReturnTo } from '@/app/returnTo';
import { useLogin } from '../useLogin';
import { loginSchema, type LoginFormValues } from '../validation';

/** Login — generic errors only (never reveal whether email or password was wrong). */
export function LoginPage(): React.JSX.Element {
  useDocumentTitle('Log in');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { success } = useToast();
  const login = useLogin();
  const target = safeReturnTo(params.get('returnTo'));

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const demoEmail: string | undefined = import.meta.env.VITE_DEMO_EMAIL;
  const demoPassword: string | undefined = import.meta.env.VITE_DEMO_PASSWORD;
  const canDemo = Boolean(demoEmail && demoPassword);

  const submit = (values: LoginFormValues): void => {
    login.mutate(values, {
      onSuccess: () => {
        success({ title: 'Welcome back' });
        navigate(target, { replace: true });
      },
      onError: (apiError) => {
        if (apiError.code === 'VALIDATION_ERROR' && apiError.fieldErrors) {
          for (const [field, message] of Object.entries(apiError.fieldErrors)) {
            if (field === 'email' || field === 'password') setError(field, { message });
            else setError('root', { message });
          }
          return;
        }
        if (apiError.code === 'INVALID_CREDENTIALS') {
          setError('root', { message: 'Invalid email or password.' });
          return;
        }
        setError('root', { message: apiError.message });
      },
    });
  };

  const registerTo = params.get('returnTo')
    ? `/register?returnTo=${encodeURIComponent(params.get('returnTo') as string)}`
    : '/register';

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6">
        <h1 className="text-2xl font-extrabold text-text">Welcome back</h1>
        <p className="mt-1 text-sm text-text-secondary">Log in to your SwiftPay wallet.</p>

        <form onSubmit={handleSubmit(submit)} noValidate className="mt-5 space-y-3">
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <PasswordInput label="Password" placeholder="••••••••" error={errors.password?.message} {...register('password')} />

          {errors.root?.message && (
            <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
              {errors.root.message}
            </p>
          )}

          <Button type="submit" size="lg" loading={login.isPending} className="w-full">
            Log in
          </Button>

          {canDemo && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                if (demoEmail && demoPassword) submit({ email: demoEmail, password: demoPassword });
              }}
              disabled={login.isPending}
              className="w-full"
            >
              Use demo account
            </Button>
          )}
        </form>

        <p className="mt-4 text-center text-sm text-text-secondary">
          New here?{' '}
          <Link to={registerTo} className="font-semibold text-brand hover:underline">
            Create account
          </Link>
        </p>
      </div>
    </main>
  );
}
