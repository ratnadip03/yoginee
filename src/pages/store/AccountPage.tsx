import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../stores';
import type { Address } from '../../types';
import { generateId } from '../../utils';

const profileSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Valid 10-digit mobile number required'),
});

const addressSchema = z.object({
  name: z.string().min(2, 'Recipient name required'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Valid 10-digit mobile number required'),
  houseNumber: z.string().min(1, 'House/Flat number required'),
  street: z.string().min(2, 'Street required'),
  area: z.string().min(2, 'Area required'),
  city: z.string().min(2, 'City required'),
  state: z.string().min(2, 'State required'),
  pinCode: z.string().regex(/^\d{6}$/, '6-digit PIN code required'),
});

export const AccountPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { customer, updateCustomerProfile, logoutCustomer } = useAuthStore();
  const needsPhoneCompletion = Boolean(customer && !customer.phone);
  const [manageSection, setManageSection] = useState<'none' | 'profile' | 'addresses'>(
    searchParams.get('complete_profile') === '1' || needsPhoneCompletion ? 'profile' : 'none',
  );

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: customer?.name ?? '', phone: customer?.phone ?? '' },
  });

  const addrForm = useForm<z.infer<typeof addressSchema>>({
    resolver: zodResolver(addressSchema),
  });

  useEffect(() => {
    if (customer) {
      profileForm.reset({ name: customer.name ?? '', phone: customer.phone ?? '' });
    }
  }, [customer, profileForm]);

  useEffect(() => {
    if (searchParams.get('linked') === '1') {
      toast.success('Google Sign-In linked to your account.');
    } else if (searchParams.get('oauth_error') === 'email_mismatch') {
      toast.error('The selected Google email does not match your account email.');
    }
  }, [searchParams]);

  if (!customer) return null;

  const onSaveProfile = async (vals: z.infer<typeof profileSchema>) => {
    try {
      await updateCustomerProfile(vals);
      toast.success('Profile updated');
      const nextPath = searchParams.get('next');
      if (nextPath && nextPath.startsWith('/') && !nextPath.startsWith('/admin') && nextPath !== '/account') {
        navigate(nextPath, { replace: true });
      } else {
        setManageSection('none');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const onAddAddress = async (vals: z.infer<typeof addressSchema>) => {
    const newAddr: Address = {
      ...vals,
      id: `addr-${generateId().slice(0, 6)}`,
      isDefault: customer.addresses.length === 0,
    };
    await updateCustomerProfile({ addresses: [...customer.addresses, newAddr] });
    toast.success('Address saved');
    addrForm.reset();
  };

  const removeAddress = async (id?: string) => {
    await updateCustomerProfile({
      addresses: customer.addresses.filter((a) => a.id !== id),
    });
    toast.success('Address removed');
  };

  const handleLogout = async () => {
    await logoutCustomer();
    toast.success('Signed out successfully.');
    navigate('/', { replace: true });
  };

  return (
    <main className="page-shell">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>Account</span>
        <span>/</span>
        <Link to="/shop">Shop collection</Link>
      </nav>

      <span className="eyebrow">Your account</span>
      <h1>
        Hello, <em>{customer.name || 'there'}.</em>
      </h1>

      {!customer.phone && (
        <div className="mt-4 p-4 border border-[#d4bd92] bg-[#f7f4ec] text-xs text-[#1d1916]">
          <strong>Complete your profile:</strong> Please add your 10-digit mobile number below so
          we can coordinate order dispatch and delivery.
        </div>
      )}

      <div className="account-grid">
        <Link to="/wishlist" className="account-card">
          <span className="eyebrow">Saved</span>
          <h2>Your wishlist</h2>
          <p>Products you have saved for later.</p>
        </Link>

        <Link to="/account/orders" className="account-card">
          <span className="eyebrow">Orders &amp; Tracking</span>
          <h2>Your orders</h2>
          <p>View order history and manual dispatch progress.</p>
        </Link>

        <button type="button" className="account-card" onClick={() => void handleLogout()}>
          <span className="eyebrow">Session</span>
          <h2>Sign out</h2>
          <p>End your session on this device ({customer.email}).</p>
        </button>
      </div>

      <div className="mt-12 border-t border-[var(--line)] pt-8">
        <div className="flex flex-wrap items-center gap-6 mb-6 text-[11px]">
          <button
            type="button"
            className="text-link"
            onClick={() => setManageSection((s) => (s === 'profile' ? 'none' : 'profile'))}
          >
            Edit profile details
          </button>
          <button
            type="button"
            className="text-link"
            onClick={() => setManageSection((s) => (s === 'addresses' ? 'none' : 'addresses'))}
          >
            Manage saved addresses ({customer.addresses.length})
          </button>
          {customer.googleConnected ? (
            <span className="text-[#5c534a]">Google Sign-In: Connected</span>
          ) : (
            <a href="/auth/google/redirect?mode=link&redirect=%2Faccount" className="text-link">
              Link Google account
            </a>
          )}
        </div>

        {manageSection === 'profile' && (
          <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="auth-form max-w-md">
            <label>
              Full name
              <input {...profileForm.register('name')} />
            </label>
            {profileForm.formState.errors.name && (
              <p className="auth-error">{profileForm.formState.errors.name.message}</p>
            )}
            <label>
              Mobile number
              <input {...profileForm.register('phone')} placeholder="10-digit mobile number" />
            </label>
            {profileForm.formState.errors.phone && (
              <p className="auth-error">{profileForm.formState.errors.phone.message}</p>
            )}
            <button type="submit" className="primary-button">
              Save details
            </button>
          </form>
        )}

        {manageSection === 'addresses' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-4">
            <div className="space-y-4">
              {customer.addresses.map((addr, i) => (
                <div key={addr.id ?? i} className="account-card">
                  <span className="eyebrow">{addr.isDefault ? 'Default' : 'Address'}</span>
                  <p className="mt-2 font-medium">{addr.name}</p>
                  <p>
                    {addr.houseNumber}, {addr.street}, {addr.area}, {addr.city}, {addr.state} -{' '}
                    {addr.pinCode}
                  </p>
                  <p className="mt-1">Mobile: {addr.phone}</p>
                  <button
                    type="button"
                    className="text-link mt-3"
                    onClick={() => void removeAddress(addr.id)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={addrForm.handleSubmit(onAddAddress)} className="auth-form !my-0">
              <label>
                Recipient name
                <input {...addrForm.register('name')} />
              </label>
              <label>
                Mobile number
                <input {...addrForm.register('phone')} />
              </label>
              <label>
                House / Flat no.
                <input {...addrForm.register('houseNumber')} />
              </label>
              <label>
                Street
                <input {...addrForm.register('street')} />
              </label>
              <label>
                Area / Locality
                <input {...addrForm.register('area')} />
              </label>
              <label>
                City
                <input {...addrForm.register('city')} />
              </label>
              <label>
                State
                <input {...addrForm.register('state')} />
              </label>
              <label>
                PIN code
                <input {...addrForm.register('pinCode')} />
              </label>
              <button type="submit" className="primary-button">
                Add address
              </button>
            </form>
          </div>
        )}
      </div>
    </main>
  );
};
