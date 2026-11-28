import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Input } from '../../components/ui';
import { env } from '../../config';
import { useAuthStore } from '../../stores';

const schema = z.object({
  identifier: z.string().min(3, 'Administrator email or username is required'),
  password: z.string().min(4, 'Password is required'),
});

type AdminLoginForm = z.infer<typeof schema>;

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginAdmin, isLoading, adminSessionExpired, clearAdminExpired } = useAuthStore();
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AdminLoginForm>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '', password: '' },
  });

  const onSubmit = async (vals: AdminLoginForm) => {
    setLoginError(null);
    clearAdminExpired();
    try {
      await loginAdmin(vals.identifier, vals.password);
      toast.success('Signed in to Administrator Dashboard');
      navigate('/admin', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      setLoginError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Administrator Sign In</h1>
        <p className="text-sm text-text-secondary mt-1">
          Yoginee Healthcare Operations &amp; Store Management
        </p>
      </div>

      {adminSessionExpired && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>Your administrator session expired. Please sign in again.</span>
        </div>
      )}

      {env.dataMode === 'mock' && env.isDev && !env.isProd ? (
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-950 space-y-1">
          <p className="font-semibold flex items-center gap-1.5">
            <ShieldAlert className="h-4 w-4 text-amber-700" /> DEVELOPMENT DEMONSTRATION ONLY
          </p>
          <p>
            Demo mode is active. Switch <code>VITE_DATA_MODE=api</code> for MySQL-backed
            administrator authentication.
          </p>
        </div>
      ) : (
        <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-xs text-blue-900">
          Connected to Laravel API mode ({env.apiBaseUrl}). Server-side administrator credentials required.
        </div>
      )}

      {loginError && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-error font-medium">
          {loginError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Admin Email or Username"
          placeholder="admin@yoginee.com"
          {...register('identifier')}
          error={errors.identifier?.message}
        />
        <Input
          label="Password"
          type={showPass ? 'text' : 'password'}
          placeholder="Enter password"
          {...register('password')}
          error={errors.password?.message}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowPass((s) => !s)}
              aria-label="Toggle password visibility"
              className="cursor-pointer"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />
        <Button type="submit" fullWidth size="lg" loading={isLoading}>
          Sign In to Admin Panel
        </Button>
      </form>
    </div>
  );
};
