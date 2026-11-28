import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button, FileUpload, Input, Skeleton } from '../../components/ui';
import { getAdminSettingsService } from '../../services';
import { paiseToRupees, rupeesToPaise } from '../../utils';

export const SettingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: () => getAdminSettingsService().getPublic(),
  });

  const [businessName, setBusinessName] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [logoUrls, setLogoUrls] = useState<string[]>([]);
  const [shippingRupees, setShippingRupees] = useState(49);
  const [freeThresholdRupees, setFreeThresholdRupees] = useState(499);
  const [codAvailable, setCodAvailable] = useState(true);
  const [codChargeRupees, setCodChargeRupees] = useState(29);
  const [promoText, setPromoText] = useState('');
  const [announcementEnabled, setAnnouncementEnabled] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setBusinessName(settings.businessName);
    setBusinessEmail(settings.businessEmail);
    setBusinessPhone(settings.businessPhone);
    setBusinessAddress(settings.businessAddress);
    setLogoUrls(settings.logoUrl ? [settings.logoUrl] : []);
    setShippingRupees(paiseToRupees(settings.shippingChargePaise));
    setFreeThresholdRupees(paiseToRupees(settings.freeShippingThresholdPaise));
    setCodAvailable(settings.codAvailable);
    setCodChargeRupees(paiseToRupees(settings.codChargePaise));
    setPromoText(settings.promoText);
    setAnnouncementEnabled(settings.announcementEnabled);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await getAdminSettingsService().update({
        businessName,
        businessEmail,
        businessPhone,
        businessAddress,
        logoUrl: logoUrls[0] ?? '',
        shippingChargePaise: rupeesToPaise(shippingRupees),
        freeShippingThresholdPaise: rupeesToPaise(freeThresholdRupees),
        codAvailable,
        codChargePaise: rupeesToPaise(codChargeRupees),
        promoText,
        announcementEnabled,
      });
      await queryClient.invalidateQueries({ queryKey: ['settings'] });
      toast.success('Website settings saved');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return <Skeleton className="h-96 rounded-xl" />;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Website Settings</h1>
        <p className="text-sm text-text-secondary">
          Configure store identity, shipping fees, and Cash on Delivery rules.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-white border border-border rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold font-sans">Business Identity</h2>
          <FileUpload
            label="Website Logo (Optional)"
            multiple={false}
            maxFiles={1}
            urls={logoUrls}
            onChange={setLogoUrls}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Business Name"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
            />
            <Input
              label="Business Email"
              type="email"
              value={businessEmail}
              onChange={(e) => setBusinessEmail(e.target.value)}
            />
            <Input
              label="Business Phone"
              value={businessPhone}
              onChange={(e) => setBusinessPhone(e.target.value)}
            />
            <Input
              label="Business Address"
              value={businessAddress}
              onChange={(e) => setBusinessAddress(e.target.value)}
            />
          </div>
        </div>

        <div className="bg-white border border-border rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold font-sans">Shipping &amp; Cash on Delivery</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Standard Shipping (₹)"
              type="number"
              value={shippingRupees}
              onChange={(e) => setShippingRupees(Number(e.target.value))}
            />
            <Input
              label="Free Shipping Above (₹)"
              type="number"
              value={freeThresholdRupees}
              onChange={(e) => setFreeThresholdRupees(Number(e.target.value))}
            />
            <Input
              label="COD Handling Fee (₹)"
              type="number"
              value={codChargeRupees}
              onChange={(e) => setCodChargeRupees(Number(e.target.value))}
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={codAvailable}
              onChange={(e) => setCodAvailable(e.target.checked)}
              className="accent-primary h-4 w-4"
            />
            Enable Cash on Delivery (COD) at Checkout
          </label>
        </div>

        <div className="bg-white border border-border rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold font-sans">Promotional Display</h2>
          <Input
            label="Default Promotional Text"
            value={promoText}
            onChange={(e) => setPromoText(e.target.value)}
          />
          <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={announcementEnabled}
              onChange={(e) => setAnnouncementEnabled(e.target.checked)}
              className="accent-primary h-4 w-4"
            />
            Show Announcement Bar on Storefront
          </label>
        </div>

        <Button type="submit" size="lg" loading={saving}>
          Save Settings
        </Button>
      </form>
    </div>
  );
};
