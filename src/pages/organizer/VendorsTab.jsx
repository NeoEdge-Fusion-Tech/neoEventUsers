import React, { useState, useEffect } from 'react';
import { Briefcase, CheckCircle, Clock, UserPlus, User, Mail, X } from 'lucide-react';
import api from '../../api/axios';
import { vendorService } from '../../api/vendor';
import {
  Card,
  Button,
  Badge,
  Input,
  Select,
  ConfirmDialog,
  EmptyState,
  useToast,
} from '../../components/ui';

export const VendorsTab = ({ eventId, vendors = [], onRefreshEvent }) => {
  const toast = useToast();
  const [vendorTypes, setVendorTypes] = useState([]);
  const [expandedVendorId, setExpandedVendorId] = useState(null);
  const [removingVendorId, setRemovingVendorId] = useState(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [inviteRole, setInviteRole] = useState('PHOTOGRAPHER');
  const [customInviteRole, setCustomInviteRole] = useState('');
  const [inviting, setInviting] = useState(false);
  const [invitationError, setInvitationError] = useState('');

  useEffect(() => {
    vendorService
      .getVendorTypes()
      .then((res) => setVendorTypes(res.data.results || res.data || []))
      .catch((err) => console.error(err));
  }, []);

  const handleInvite = async (e) => {
    e.preventDefault();
    setInviting(true);
    setInvitationError('');
    try {
      const finalRole = inviteRole === 'OTHER' && customInviteRole ? customInviteRole : inviteRole;
      await api.post(`/events/${eventId}/vendors/invite/`, {
        vendor_email: inviteEmail,
        vendor_name: inviteName,
        vendor_phone: invitePhone,
        role: finalRole,
      });
      setInviteEmail('');
      setInviteName('');
      setInvitePhone('');
      setInviteRole('PHOTOGRAPHER');
      setCustomInviteRole('');
      toast.success('Vendor invitation sent.');
      onRefreshEvent?.();
    } catch (err) {
      const msg =
        err.response?.data?.vendor_email?.[0] ||
        err.response?.data?.vendor_name?.[0] ||
        err.response?.data?.role?.[0] ||
        err.response?.data?.non_field_errors?.[0] ||
        err.response?.data?.[0] ||
        err.response?.data?.detail ||
        'Failed to send invite. Verify email is valid.';
      setInvitationError(msg);
    } finally {
      setInviting(false);
    }
  };

  const executeRemoveVendor = async () => {
    if (!confirmRemoveId) return;
    setRemovingVendorId(confirmRemoveId);
    try {
      await api.delete(`/events/${eventId}/vendors/${confirmRemoveId}/remove/`);
      toast.success('Vendor removed from event.');
      setExpandedVendorId(null);
      onRefreshEvent?.();
    } catch (err) {
      console.error(err);
      toast.error('Failed to remove vendor.');
    } finally {
      setRemovingVendorId(null);
      setConfirmRemoveId(null);
    }
  };

  return (
    <div className="responsive-dashboard-grid" style={{ gap: '1.5rem', alignItems: 'start' }}>
      <Card variant="elevated" padding="md">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem' }}>
          <Briefcase size={18} color="var(--primary)" aria-hidden="true" />
          <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 600 }}>Assigned Vendors</h2>
          <Badge variant="neutral" size="sm">
            {vendors.length}
          </Badge>
        </div>

        {vendors.length === 0 ? (
          <EmptyState
            icon={<Briefcase size={22} />}
            title="No vendors assigned yet"
            description="Invite photographers, videographers, DJs, or caterers using the form."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {vendors.map((v) => {
              const isExpanded = expandedVendorId === v.id;
              return (
                <div
                  key={v.id}
                  style={{
                    borderRadius: 'var(--radius-md)',
                    border: `1px solid ${isExpanded ? 'var(--primary-border)' : 'var(--border-subtle)'}`,
                    background: 'var(--surface)',
                    overflow: 'hidden',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedVendorId(isExpanded ? null : v.id)}
                    aria-expanded={isExpanded}
                    style={{
                      width: '100%',
                      padding: '0.9rem 1.1rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '1rem',
                      background: 'transparent',
                      color: 'inherit',
                      textAlign: 'left',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600, fontSize: 'var(--text-base)' }}>
                          {v.vendor_username || v.vendor_email}
                        </span>
                        <Badge variant="primary" size="sm">
                          {v.role_display || v.role}
                        </Badge>
                      </div>
                      <div
                        style={{
                          fontSize: 'var(--text-xs)',
                          color: v.is_confirmed ? 'var(--success)' : 'var(--on-surface-muted)',
                          marginTop: '0.2rem',
                          fontWeight: 600,
                        }}
                      >
                        {v.is_confirmed ? 'Account Registered' : 'Pending Registration'}
                      </div>
                    </div>
                    <span style={{ color: v.is_confirmed ? 'var(--success)' : 'var(--on-surface-muted)' }}>
                      {v.is_confirmed ? <CheckCircle size={17} /> : <Clock size={17} />}
                    </span>
                  </button>

                  {isExpanded && (
                    <div
                      style={{
                        padding: '1rem 1.1rem',
                        borderTop: '1px solid var(--border-subtle)',
                        background: 'var(--surface-low)',
                      }}
                    >
                      <div className="responsive-2col" style={{ gap: '0.85rem' }}>
                        <div>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)' }}>
                            Business Name
                          </div>
                          <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>
                            {v.vendor_business_name || 'N/A'}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)' }}>
                            Contact Name
                          </div>
                          <div style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>
                            {v.vendor_username || 'N/A'}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)' }}>
                            Email
                          </div>
                          <div style={{ fontSize: 'var(--text-sm)', wordBreak: 'break-all' }}>
                            {v.vendor_email}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)' }}>
                            Phone
                          </div>
                          <div style={{ fontSize: 'var(--text-sm)' }}>{v.vendor_phone || 'N/A'}</div>
                        </div>
                      </div>

                      <div
                        style={{
                          marginTop: '1rem',
                          paddingTop: '0.85rem',
                          borderTop: '1px solid var(--border-subtle)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.75rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <Badge variant={v.vendor_is_verified ? 'success' : 'warning'} size="sm">
                          {v.vendor_is_verified ? 'Verified Business' : 'Unverified Business'}
                        </Badge>
                        <Button
                          variant="danger"
                          size="sm"
                          loading={removingVendorId === v.id}
                          leftIcon={<X size={14} />}
                          onClick={() => setConfirmRemoveId(v.id)}
                        >
                          Remove Vendor
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card variant="elevated" padding="md">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '1rem' }}>
          <UserPlus size={17} color="var(--primary)" aria-hidden="true" />
          <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>Invite Vendor</h3>
        </div>

        <form onSubmit={handleInvite} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <Input
            label="Vendor Name"
            required
            icon={<User size={15} />}
            placeholder="Full name or studio"
            value={inviteName}
            onChange={(e) => setInviteName(e.target.value)}
          />
          <Input
            label="Phone Number"
            type="tel"
            required
            placeholder="+234..."
            value={invitePhone}
            onChange={(e) => setInvitePhone(e.target.value)}
          />
          <Input
            label="Email Address"
            type="email"
            required
            icon={<Mail size={15} />}
            placeholder="vendor@studio.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />
          <Select
            label="Service Role"
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value)}
            required
          >
            {vendorTypes.map((vt) => (
              <option key={vt} value={vt}>
                {vt.replace('_', ' ')}
              </option>
            ))}
            <option value="OTHER">Other (Specify)</option>
          </Select>

          {inviteRole === 'OTHER' && (
            <Input
              label="Custom Service Type"
              required
              placeholder="e.g. Live Band"
              value={customInviteRole}
              onChange={(e) => setCustomInviteRole(e.target.value)}
            />
          )}

          {invitationError && (
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--danger)', fontWeight: 600 }} role="alert">
              {invitationError}
            </div>
          )}

          <Button type="submit" variant="primary" loading={inviting} fullWidth>
            Send Invite
          </Button>
        </form>
      </Card>

      <ConfirmDialog
        open={Boolean(confirmRemoveId)}
        onClose={() => setConfirmRemoveId(null)}
        onConfirm={executeRemoveVendor}
        title="Remove Vendor"
        description="Are you sure you want to remove this vendor from the event?"
        confirmLabel="Remove"
        variant="danger"
        loading={Boolean(removingVendorId)}
      />
    </div>
  );
};

export default VendorsTab;
