import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  CheckCircle,
  DollarSign,
  Briefcase,
  Image as ImageIcon,
  Tag,
  Send,
  Edit,
  AlertCircle,
  Globe,
  Lock,
  Link2,
  RefreshCw,
  BarChart3,
} from 'lucide-react';
import api from '../api/axios';
import { formatCurrency } from '../utils/currency';
import { Card, Badge, Tabs, Skeleton, EmptyState, Button, ConfirmDialog, useToast } from '../components/ui';
import { ParticipantsTab } from './organizer/ParticipantsTab';
import { EditEventTab } from './organizer/EditEventTab';
import { PromoCodesTab } from './organizer/PromoCodesTab';
import { GalleryTab } from './organizer/GalleryTab';
import { VendorsTab } from './organizer/VendorsTab';
import { BroadcastsTab } from './organizer/BroadcastsTab';
import { AnalyticsTab } from './organizer/AnalyticsTab';

const OrganizerEventDetails = () => {
  const { eventId } = useParams();
  const toast = useToast();
  const [event, setEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [regsLoading, setRegsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('participants');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resettingLink, setResettingLink] = useState(false);

  const fetchEventData = useCallback(async () => {
    try {
      const res = await api.get(`/events/${eventId}/`);
      setEvent(res.data);
    } catch (err) {
      console.error('Failed to load event details', err);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  const fetchRegistrations = useCallback(async () => {
    setRegsLoading(true);
    try {
      const res = await api.get(`/events/${eventId}/registrations/`);
      setRegistrations(res.data.results || res.data || []);
    } catch (err) {
      console.error('Failed to load registrations', err);
    } finally {
      setRegsLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchEventData();
    fetchRegistrations();
  }, [fetchEventData, fetchRegistrations]);

  const stats = useMemo(() => {
    const registered = registrations.length;
    const checkedIn = registrations.filter((r) => r.checked_in).length;
    const revenue = registrations.reduce((sum, r) => sum + parseFloat(r.ticket_type_price || 0), 0);
    return {
      registered,
      checkedIn,
      revenue,
      vendors: (event?.vendors || []).length,
    };
  }, [registrations, event]);

  const tabs = useMemo(
    () => [
      { key: 'analytics', label: 'Analytics', icon: <BarChart3 size={15} /> },
      { key: 'participants', label: 'Participants', count: stats.registered, icon: <Users size={15} /> },
      { key: 'checked_in', label: 'Checked In', count: stats.checkedIn, icon: <CheckCircle size={15} /> },
      { key: 'gallery', label: 'Gallery', icon: <ImageIcon size={15} /> },
      { key: 'vendors', label: 'Vendors', count: stats.vendors, icon: <Briefcase size={15} /> },
      { key: 'promo_codes', label: 'Promo Codes', icon: <Tag size={15} /> },
      { key: 'broadcasts', label: 'Broadcasts', icon: <Send size={15} /> },
      { key: 'edit', label: 'Edit Event', icon: <Edit size={15} /> },
    ],
    [stats]
  );

  if (loading) {
    return (
      <div className="responsive-page-pad">
        <Skeleton width="180px" height="1.2rem" style={{ marginBottom: '1rem' }} />
        <Skeleton width="45%" height="2rem" style={{ marginBottom: '1.5rem' }} />
        <div className="responsive-4col" style={{ gap: '1rem', marginBottom: '1.5rem' }}>
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} height="92px" borderRadius="14px" />
          ))}
        </div>
        <Skeleton height="360px" borderRadius="14px" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="responsive-page-pad">
        <EmptyState
          icon={<AlertCircle size={24} />}
          title="Event not found"
          description="This event may have been deleted or you may not have permission to manage it."
          action={
            <Link to="/owner/dashboard" style={{ textDecoration: 'none' }}>
              <Button variant="primary">Back to Events</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const handleCopyShareLink = () => {
    if (!event) return;
    const url =
      event.is_public === false && event.share_token
        ? `${window.location.origin}/register/${event.id}?invite=${event.share_token}`
        : `${window.location.origin}/register/${event.id}`;
    navigator.clipboard?.writeText(url);
    toast.success(
      event.is_public === false
        ? 'Private invite link copied to clipboard.'
        : 'Public event link copied to clipboard.'
    );
  };

  const handleRegenerateShareLink = async () => {
    setResettingLink(true);
    try {
      const res = await api.post(`/events/${eventId}/regenerate-share-link/`);
      const newToken = res.data?.share_token;
      if (newToken) {
        setEvent((prev) => ({ ...prev, share_token: newToken }));
        const newUrl = `${window.location.origin}/register/${event.id}?invite=${newToken}`;
        navigator.clipboard?.writeText(newUrl);
      }
      toast.success('Invite link reset. Previous links are now invalid, and the new link is copied.');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to reset invite link.');
    } finally {
      setResettingLink(false);
      setResetConfirmOpen(false);
    }
  };

  return (
    <div className="responsive-page-pad">
      <div style={{ marginBottom: '1rem' }}>
        <Link
          to="/owner/dashboard"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            color: 'var(--on-surface-variant)',
            textDecoration: 'none',
            fontSize: 'var(--text-sm)',
            fontWeight: 500,
          }}
        >
          <ArrowLeft size={15} aria-hidden="true" /> Back to Events
        </Link>
      </div>

      <header
        className="responsive-row"
        style={{
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>{event.title}</h1>
            <Badge variant="primary" size="sm">
              {event.status}
            </Badge>
            <Badge variant={event.is_public === false ? 'warning' : 'success'} size="sm">
              {event.is_public === false ? (
                <>
                  <Lock size={11} /> Private
                </>
              ) : (
                <>
                  <Globe size={11} /> Public
                </>
              )}
            </Badge>
          </div>
          <div
            style={{
              display: 'flex',
              gap: '1.25rem',
              color: 'var(--on-surface-variant)',
              fontSize: 'var(--text-sm)',
              marginTop: '0.45rem',
              flexWrap: 'wrap',
            }}
          >
            {event.start_date && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <Calendar size={14} color="var(--primary)" aria-hidden="true" />
                {new Date(event.start_date).toLocaleDateString()}
              </span>
            )}
            {event.venue_name && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <MapPin size={14} color="var(--primary)" aria-hidden="true" />
                {event.venue_name}
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Link2 size={14} />}
            onClick={handleCopyShareLink}
          >
            {event.is_public === false ? 'Copy Invite Link' : 'Copy Share Link'}
          </Button>
          {event.is_public === false && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<RefreshCw size={14} />}
              onClick={() => setResetConfirmOpen(true)}
            >
              Reset Link
            </Button>
          )}
        </div>
      </header>

      {/* KPI Strip */}
      <div className="responsive-4col" style={{ gap: '1rem', marginBottom: '1.5rem' }}>
        <Card variant="elevated" padding="sm">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)', fontWeight: 600 }}>
            <Users size={14} color="var(--primary)" /> Registered
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem' }}>
            {stats.registered}
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)', fontWeight: 500 }}>
              {' '}/ {event.max_participants || '∞'}
            </span>
          </div>
        </Card>

        <Card variant="elevated" padding="sm">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)', fontWeight: 600 }}>
            <CheckCircle size={14} color="var(--success)" /> Checked In
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem', color: 'var(--success)' }}>
            {stats.checkedIn}
          </div>
        </Card>

        <Card variant="elevated" padding="sm">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)', fontWeight: 600 }}>
            <DollarSign size={14} color="var(--primary)" /> Ticket Revenue
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem' }}>
            {formatCurrency(stats.revenue, event.currency)}
          </div>
        </Card>

        <Card variant="elevated" padding="sm">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)', fontWeight: 600 }}>
            <Briefcase size={14} color="var(--info)" /> Vendors
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem' }}>
            {stats.vendors}
          </div>
        </Card>
      </div>

      {/* Tab Navigation */}
      <div style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem' }}>
        <Tabs tabs={tabs} activeKey={activeTab} onChange={setActiveTab} ariaLabel="Event management sections" />
      </div>

      {/* Active Tab Content */}
      {activeTab === 'analytics' && <AnalyticsTab eventId={eventId} event={event} />}

      {(activeTab === 'participants' || activeTab === 'checked_in') && (
        <ParticipantsTab
          eventId={eventId}
          event={event}
          registrations={registrations}
          loading={regsLoading}
          mode={activeTab}
          onRefreshRegistrations={fetchRegistrations}
        />
      )}

      {activeTab === 'gallery' && (
        <GalleryTab
          eventId={eventId}
          event={event}
          onEventChange={(patch) => setEvent((prev) => ({ ...prev, ...patch }))}
          onRefreshEvent={fetchEventData}
        />
      )}

      {activeTab === 'vendors' && (
        <VendorsTab eventId={eventId} vendors={event.vendors || []} onRefreshEvent={fetchEventData} />
      )}

      {activeTab === 'promo_codes' && (
        <PromoCodesTab eventId={eventId} currency={event.currency} />
      )}

      {activeTab === 'broadcasts' && <BroadcastsTab eventId={eventId} />}

      {activeTab === 'edit' && (
        <EditEventTab eventId={eventId} event={event} onRefreshEvent={fetchEventData} />
      )}

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={handleRegenerateShareLink}
        title="Reset Private Invite Link"
        description="This will immediately invalidate the current invite link. Guests who haven't registered yet will need the new link."
        confirmLabel="Reset Link"
        variant="danger"
        loading={resettingLink}
      />
    </div>
  );
};

export default OrganizerEventDetails;
