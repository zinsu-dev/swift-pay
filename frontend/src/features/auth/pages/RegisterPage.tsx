import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Input, PasswordInput, useToast } from '@/components/ui';
import { safeReturnTo } from '@/app/returnTo';
import { useRegister } from '../useRegister';
import { registerSchema, type RegisterFormValues } from '../validation';

/** Register — name, email, strong password + confirmation, server errors mapped per field. */
export function RegisterPage(): React.JSX.Element {
  useDocumentTitle('Create account');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { success } = useToast();
  const registerMutation = useRegister();
  const target = safeReturnTo(params.get('returnTo'));

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = (values: RegisterFormValues): void => {
    registerMutation.mutate(
      { name: values.name, email: values.email, password: values.password },
      {
        onSuccess: () => {
          success({ title: 'Account created', description: 'Check your inbox to verify your email.' });
          navigate(target, { replace: true });
        },
        onError: (apiError) => {
          if (apiError.fieldErrors) {
            for (const [field, message] of Object.entries(apiError.fieldErrors)) {
              if (field === 'name' || field === 'email' || field === 'password' || field === 'confirmPassword') {
                setError(field, { message });
              } else {
                setError('root', { message });
              }
            }
            return;
          }
          setError('root', { message: apiError.message });
        },
      },
    );
  };

  const loginTo = params.get('returnTo')
    ? `/login?returnTo=${encodeURIComponent(params.get('returnTo') as string)}`
    : '/login';

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6">
        <h1 className="text-2xl font-extrabold text-text">Create account</h1>
        <p className="mt-1 text-sm text-text-secondary">Free wallet in 2 minutes. No card required.</p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-3">
          <Input
            label="Full name"
            autoComplete="name"
            placeholder="Adaeze Okafor"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <PasswordInput
            label="Password"
            placeholder="Min 8 chars, Aa + 0-9"
            error={errors.password?.message}
            {...register('password')}
          />
          <PasswordInput
            label="Confirm password"
            placeholder="Repeat your password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          {errors.root?.message && (
            <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
              {errors.root.message}
            </p>
          )}

          <Button type="submit" size="lg" loading={registerMutation.isPending} className="w-full">
            Create free account
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-text-secondary">
          Have an account?{' '}
          <Link to={loginTo} className="font-semibold text-brand hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
