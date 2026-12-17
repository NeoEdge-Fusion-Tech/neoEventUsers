import React, { useState, useEffect, useCallback } from 'react';
import { Tag } from 'lucide-react';
import api from '../../api/axios';
import { getCurrencySymbol } from '../../utils/currency';
import { Card, Button, Badge, Input, Skeleton, EmptyState, useToast } from '../../components/ui';

export const PromoCodesTab = ({ eventId, currency }) => {
  const toast = useToast();
  const [promoCodes, setPromoCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    code: '',
    valid_until: '',
    max_uses: 1,
    discount_percentage: '',
    discount_amount: '',
    is_active: true,
  });

  const fetchPromoCodes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/events/${eventId}/promo-codes/`);
      setPromoCodes(res.data.results || res.data || []);
    } catch (err) {
      console.error('Failed to load promo codes', err);
      toast.error('Failed to load promo codes.');
    } finally {
      setLoading(false);
    }
  }, [eventId, toast]);

  useEffect(() => {
    fetchPromoCodes();
  }, [fetchPromoCodes]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: form.code,
        max_uses: form.max_uses,
        is_active: form.is_active,
      };
      if (form.valid_until) payload.valid_until = form.valid_until;
      if (form.discount_percentage) payload.discount_percentage = form.discount_percentage;
      if (form.discount_amount) payload.discount_amount = form.discount_amount;

      await api.post(`/events/${eventId}/promo-codes/`, payload);
      setForm({
        code: '',
        valid_until: '',
        max_uses: 1,
        discount_percentage: '',
        discount_amount: '',
        is_active: true,
      });
      toast.success('Promo code created.');
      fetchPromoCodes();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create promo code.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (id, isActive) => {
    try {
      await api.patch(`/promo-codes/${id}/`, { is_active: !isActive });
      toast.success(`Promo code ${isActive ? 'deactivated' : 'activated'}.`);
      fetchPromoCodes();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update promo code.');
    }
  };

  return (
    <Card variant="elevated" padding="md">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.5rem' }}>
        <Tag size={18} color="var(--primary)" aria-hidden="true" />
        <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 600 }}>Promo Codes</h2>
      </div>

      <div className="responsive-2col" style={{ gap: '1.75rem', alignItems: 'start' }}>
        <Card variant="flat" padding="md">
          <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, marginBottom: '1rem' }}>
            Create Promo Code
          </h3>
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <Input
              label="Promo Code"
              required
              placeholder="e.g. EARLYBIRD20"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
            />
            <Input
              label="Max Uses"
              type="number"
              min="1"
              required
              value={form.max_uses}
              onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
            />
            <div className="responsive-2col" style={{ gap: '0.85rem' }}>
              <Input
                label="Discount %"
                type="number"
                step="0.01"
                placeholder="e.g. 15"
                value={form.discount_percentage}
                onChange={(e) =>
                  setForm({ ...form, discount_percentage: e.target.value, discount_amount: '' })
                }
              />
              <Input
                label="Flat Discount"
                type="number"
                step="0.01"
                placeholder="e.g. 100"
                value={form.discount_amount}
                onChange={(e) =>
                  setForm({ ...form, discount_amount: e.target.value, discount_percentage: '' })
                }
              />
            </div>
            <Input
              label="Valid Until (Optional)"
              type="datetime-local"
              value={form.valid_until}
              onChange={(e) => setForm({ ...form, valid_until: e.target.value })}
            />
            <Button type="submit" variant="primary" loading={saving} fullWidth>
              Create Promo Code
            </Button>
          </form>
        </Card>

        <div>
          <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, marginBottom: '1rem' }}>
            Active Promo Codes
          </h3>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[1, 2].map((n) => (
                <Skeleton key={n} height="84px" borderRadius="12px" />
              ))}
            </div>
          ) : promoCodes.length === 0 ? (
            <EmptyState
              icon={<Tag size={22} />}
              title="No promo codes yet"
              description="Create a discount code to boost early registrations or reward VIPs."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {promoCodes.map((promo) => (
                <Card
                  key={promo.id}
                  variant="flat"
                  padding="sm"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}
                >
                  <div>
                    <div style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--primary)' }}>
                      {promo.code}
                    </div>
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--on-surface-variant)' }}>
                      {promo.discount_percentage ? `${promo.discount_percentage}% off` : ''}
                      {promo.discount_amount ? `${getCurrencySymbol(currency)}${promo.discount_amount} off` : ''}
                      {' · '}Uses: {promo.current_uses} / {promo.max_uses}
                    </div>
                    {promo.valid_until && (
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)', marginTop: '0.2rem' }}>
                        Expires {new Date(promo.valid_until).toLocaleString()}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.45rem' }}>
                    <Badge variant={promo.is_valid ? 'success' : 'danger'} size="sm">
                      {promo.is_valid ? 'Valid' : 'Inactive'}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleActive(promo.id, promo.is_active)}
                    >
                      {promo.is_active ? 'Deactivate' : 'Activate'}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

export default PromoCodesTab;
