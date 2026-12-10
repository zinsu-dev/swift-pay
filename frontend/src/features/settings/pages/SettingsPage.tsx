import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { BadgeCheck, LogOut, MonitorSmartphone, Moon, Sun } from 'lucide-react';
import { Avatar, Button, Input, Modal, PasswordInput, useToast } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/features/auth/useAuth';
import { useLogout } from '@/features/auth/useLogout';
import { useChangePassword, useLogoutAllDevices, useUpdateProfile } from '../hooks';
import { changePasswordSchema, settingsProfileSchema, type ChangePasswordValues, type SettingsProfileValues } from '../validation';

const REQUIRE_PIN = import.meta.env.VITE_REQUIRE_PIN === 'true';

/** Settings: profile, password, appearance, sessions, and PIN info. */
export function SettingsPage(): React.JSX.Element {
  useDocumentTitle('Settings');
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  const profileForm = useForm<SettingsProfileValues>({
    resolver: zodResolver(settingsProfileSchema),
    defaultValues: { name: user?.name ?? '' },
  });
  // Fill the name once auth resolves (defaults only apply on first render).
  const profileName = user?.name ?? '';
  useEffect(() => {
    if (profileName && !profileForm.formState.isDirty && profileForm.getValues('name') !== profileName) {
      profileForm.reset({ name: profileName });
    }
  }, [profileName, profileForm]);
  const updateProfile = useUpdateProfile();

  const passwordForm = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });
  const changePassword = useChangePassword();
  const logout = useLogout();
  const logoutAll = useLogoutAllDevices();

  const handleLogout = (): void => {
    logout.mutate(undefined, {
      onSuccess: () => navigate('/login', { replace: true }),
    });
  };

  const handleLogoutAll = (): void => {
    setConfirmLogoutAll(false);
    logoutAll.mutate(undefined, {
      onSuccess: () => {
        success({ title: 'Signed out everywhere' });
        navigate('/login', { replace: true });
      },
      onError: (apiError) => toastError({ title: 'Could not sign out everywhere', description: apiError.message }),
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Settings" description="Manage your profile, security, and appearance." />

      <section aria-label="Profile" className="rounded-xl border border-border bg-surface p-4">
        <div className="flex items-center gap-3">
          <Avatar name={user?.name ?? 'Wallet user'} />
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-text">Profile</h2>
            <p className="truncate text-sm text-text-secondary">{user?.email ?? ''}</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
            <BadgeCheck aria-hidden size={14} />
            Verified
          </span>
        </div>
        <form
          onSubmit={profileForm.handleSubmit((values) => {
            updateProfile.mutate(values, {
              onSuccess: (updated) => {
                profileForm.reset({ name: updated.name });
                success({ title: 'Profile updated' });
              },
              onError: (apiError) => toastError({ title: 'Could not update profile', description: apiError.message }),
            });
          })}
          noValidate
          className="mt-4 space-y-3"
        >
          <Input label="Full name" autoComplete="name" error={profileForm.formState.errors.name?.message} {...profileForm.register('name')} />
          <Input label="Email" value={user?.email ?? ''} readOnly disabled helper="Email addresses can't be changed. Contact support if yours is wrong." />
          <Button type="submit" loading={updateProfile.isPending} disabled={!profileForm.formState.isDirty}>
            Save changes
          </Button>
        </form>
      </section>

      <section aria-label="Change password" className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-base font-bold text-text">Change password</h2>
        <p className="mt-0.5 text-sm text-text-secondary">Use at least 12 characters with upper and lower case letters and a number.</p>
        <form
          onSubmit={passwordForm.handleSubmit((values) =>
            changePassword.mutate(
              { currentPassword: values.currentPassword, newPassword: values.newPassword },
              {
                onSuccess: () => {
                  passwordForm.reset();
                  success({ title: 'Password changed', description: 'Use your new password next time you sign in.' });
                },
                onError: (apiError) => {
                  if (apiError.code === 'VALIDATION_ERROR' && apiError.fieldErrors?.currentPassword) {
                    passwordForm.setError('currentPassword', { message: apiError.fieldErrors.currentPassword });
                    return;
                  }
                  toastError({ title: 'Could not change password', description: apiError.message });
                },
              },
            ),
          )}
          noValidate
          className="mt-4 space-y-3"
        >
          <PasswordInput label="Current password" autoComplete="current-password" error={passwordForm.formState.errors.currentPassword?.message} {...passwordForm.register('currentPassword')} />
          <PasswordInput label="New password" autoComplete="new-password" error={passwordForm.formState.errors.newPassword?.message} {...passwordForm.register('newPassword')} />
          <PasswordInput label="Confirm new password" autoComplete="new-password" error={passwordForm.formState.errors.confirmPassword?.message} {...passwordForm.register('confirmPassword')} />
          <Button type="submit" loading={changePassword.isPending}>
            Update password
          </Button>
        </form>
      </section>

      <section aria-label="Appearance" className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-base font-bold text-text">Appearance</h2>
        <div role="radiogroup" aria-label="Theme" className="mt-3 grid grid-cols-3 gap-2">
          {(
            [
              { id: 'light', label: 'Light', Icon: Sun },
              { id: 'dark', label: 'Dark', Icon: Moon },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={theme === id}
              onClick={() => setTheme(id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-md border text-sm font-semibold transition-colors ${
                theme === id ? 'border-brand bg-brand-soft text-brand' : 'border-border text-text-secondary hover:bg-brand-soft/60'
              }`}
            >
              <Icon aria-hidden size={18} />
              {label}
            </button>
          ))}
          <button
            type="button"
            role="radio"
            aria-checked={false}
            onClick={() => setTheme(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')}
            title="Match this device's system theme once"
            className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-md border border-border text-sm font-semibold text-text-secondary transition-colors hover:bg-brand-soft/60"
          >
            <span aria-hidden className="flex items-center"><MonitorSmartphone size={18} /></span>
            System
          </button>
        </div>
      </section>

      <section aria-label="Sessions" className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-base font-bold text-text">Sessions</h2>
        <p className="mt-0.5 text-sm text-text-secondary">Signed in as {user?.name ?? 'you'} on this device.</p>
        <div className="mt-3 flex flex-col gap-2">
          <Button variant="secondary" onClick={handleLogout} loading={logout.isPending} className="w-full sm:w-auto">
            <LogOut aria-hidden size={16} />
            Log out of this device
          </Button>
          <Button variant="ghost" onClick={() => setConfirmLogoutAll(true)} className="w-full sm:w-auto">
            Log out of all devices
          </Button>
        </div>
      </section>

      {REQUIRE_PIN && (
        <section aria-label="Transaction PIN" className="rounded-xl border border-border bg-surface p-4">
          <h2 className="text-base font-bold text-text">Transaction PIN</h2>
          <p className="mt-0.5 text-sm text-text-secondary">A 4-digit PIN is required before every transfer.</p>
          <Button
            variant="secondary"
            className="mt-3"
            disabled
            title="Contact support to reset your transaction PIN after identity verification."
          >
            Change transaction PIN
          </Button>
          <p className="mt-1 text-xs text-text-secondary">PIN resets need identity verification — contact support.</p>
        </section>
      )}

      <Modal
        open={confirmLogoutAll}
        onOpenChange={setConfirmLogoutAll}
        title="Log out everywhere?"
        description="This ends your session on this device and every other device, including phones you may have lost."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmLogoutAll(false)} disabled={logoutAll.isPending}>
              Cancel
            </Button>
            <Button variant="danger" loading={logoutAll.isPending} onClick={handleLogoutAll}>
              Log out everywhere
            </Button>
          </>
        }
      >
        <p className="text-sm text-text-secondary">You will need to sign in again on each device.</p>
      </Modal>
    </div>
  );
}
