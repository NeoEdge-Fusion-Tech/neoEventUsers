import React, { useState, useMemo } from 'react';
import {
  Search,
  Download,
  CheckCircle,
  Clock,
  ShieldCheck,
  Users,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import api from '../../api/axios';
import { Card, Button, Badge, Input, Select, Modal, Skeleton, EmptyState, useToast } from '../../components/ui';

const buildEventDays = (event) => {
  if (!event?.start_date) return [];
  const days = event.number_of_days || 1;
  const startDate = new Date(event.start_date);
  const list = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const value = `${yyyy}-${mm}-${dd}`;
    const weekday = d.toLocaleDateString(undefined, { weekday: 'short' });
    list.push({ value, label: `Day ${i + 1} (${value}, ${weekday})` });
  }
  return list;
};

export const ParticipantsTab = ({
  eventId,
  event,
  registrations = [],
  loading = false,
  mode = 'participants', // 'participants' | 'checked_in'
  onRefreshRegistrations,
}) => {
  const toast = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [checkInFilter, setCheckInFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('ALL');
  const [expandedRows, setExpandedRows] = useState({});
  const [exporting, setExporting] = useState(false);

  const [checkInTarget, setCheckInTarget] = useState(null);
  const [checkInDate, setCheckInDate] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);

  const eventDays = useMemo(() => buildEventDays(event), [event]);

  const getRemainingDays = (reg) => {
    const checkedDates = new Set((reg.checkin_history || []).map((ch) => ch.date));
    return eventDays.filter((d) => !checkedDates.has(d.value));
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((r) => {
      if (mode === 'checked_in') {
        if (!r.checked_in) return false;
        if (dateFilter !== 'ALL') {
          const hasDate = (r.checkin_history || []).some((ch) => ch.date === dateFilter);
          if (!hasDate) return false;
        }
      } else {
        if (checkInFilter === 'CHECKED_IN' && !r.checked_in) return false;
        if (checkInFilter === 'NOT_CHECKED_IN' && r.checked_in) return false;
      }

      if (!q) return true;
      const haystack = [
        r.attendee_name_display,
        r.attendee_email_display,
        r.ticket_type_name,
        r.group_name,
        r.registration_code,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [registrations, mode, checkInFilter, dateFilter, searchQuery]);

  const openCheckInModal = (reg) => {
    const remaining = getRemainingDays(reg);
    setCheckInTarget(reg);
    setCheckInDate(remaining[0]?.value || eventDays[0]?.value || new Date().toISOString().slice(0, 10));
  };

  const handleManualCheckIn = async (e) => {
    e.preventDefault();
    if (!checkInTarget || !checkInDate) return;
    setCheckingIn(true);
    try {
      await api.post(`/check-in/${checkInTarget.registration_code}/`, {
        device_id: 'admin',
        date: checkInDate,
      });
      toast.success(`${checkInTarget.attendee_name_display || 'Attendee'} checked in.`);
      setCheckInTarget(null);
      onRefreshRegistrations?.();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to check in attendee.');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const type = mode === 'participants' ? 'registrations' : 'daily_checkins';
      let endpoint = `/events/${eventId}/export/?type=${type}`;
      if (type === 'daily_checkins' && dateFilter !== 'ALL') {
        endpoint += `&date=${dateFilter}`;
      } else if (type === 'registrations' && checkInFilter !== 'ALL') {
        endpoint += `&status=${checkInFilter}`;
      }
      const response = await api.get(endpoint, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `event_${eventId}_${type}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV export downloaded.');
    } catch (err) {
      console.error('Export failed', err);
      toast.error('Failed to export CSV.');
    } finally {
      setExporting(false);
    }
  };

  const toggleRow = (id) => setExpandedRows((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <Card variant="elevated" padding="md">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '1.25rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Users size={18} color="var(--primary)" aria-hidden="true" />
          <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 600 }}>
            {mode === 'participants' ? 'Registered Participants' : 'Checked-In Attendees'}
          </h2>
          <Badge variant="neutral" size="sm">
            {filtered.length}
          </Badge>
        </div>

        <Button
          variant="secondary"
          size="sm"
          loading={exporting}
          leftIcon={<Download size={14} />}
          onClick={handleExport}
        >
          Export CSV
        </Button>
      </div>

      <div
        className="responsive-row"
        style={{ gap: '0.75rem', marginBottom: '1.25rem', alignItems: 'center' }}
      >
        <div style={{ flex: 1 }}>
          <Input
            icon={<Search size={15} />}
            placeholder="Search by name, email, ticket, or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search participants"
          />
        </div>

        {mode === 'participants' ? (
          <div style={{ minWidth: '180px' }}>
            <Select
              aria-label="Filter by check-in status"
              value={checkInFilter}
              onChange={(e) => setCheckInFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="CHECKED_IN">Checked In</option>
              <option value="NOT_CHECKED_IN">Not Checked In</option>
            </Select>
          </div>
        ) : (
          <div style={{ minWidth: '200px' }}>
            <Select
              aria-label="Filter by check-in day"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            >
              <option value="ALL">All Event Days</option>
              {eventDays.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} height="68px" borderRadius="10px" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users size={22} />}
          title={mode === 'participants' ? 'No matching participants' : 'No check-ins recorded yet'}
          description="Try adjusting your search or filter criteria."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {filtered.map((reg) => {
            const isExpanded = Boolean(expandedRows[reg.id]);
            const remainingDays = getRemainingDays(reg);
            const history = reg.checkin_history || [];

            return (
              <div
                key={reg.id}
                style={{
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--surface)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    padding: '0.85rem 1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 600, fontSize: 'var(--text-base)' }}>
                        {reg.attendee_name_display || 'Guest'}
                      </span>
                      <Badge variant={reg.checked_in ? 'success' : 'neutral'} size="sm">
                        {reg.checked_in ? 'Checked In' : reg.status || 'Confirmed'}
                      </Badge>
                      {reg.ticket_type_name && (
                        <Badge variant="primary" size="sm">
                          {reg.ticket_type_name}
                        </Badge>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: 'var(--text-xs)',
                        color: 'var(--on-surface-muted)',
                        marginTop: '0.2rem',
                      }}
                    >
                      {reg.attendee_email_display} · Code:{' '}
                      <code style={{ color: 'var(--primary)' }}>{reg.registration_code}</code>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {remainingDays.length > 0 && (
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<ShieldCheck size={14} />}
                        onClick={() => openCheckInModal(reg)}
                      >
                        Check In
                      </Button>
                    )}
                    {history.length > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        rightIcon={isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        onClick={() => toggleRow(reg.id)}
                      >
                        History ({history.length})
                      </Button>
                    )}
                  </div>
                </div>

                {isExpanded && history.length > 0 && (
                  <div
                    style={{
                      padding: '0.75rem 1rem',
                      borderTop: '1px solid var(--border-subtle)',
                      background: 'var(--surface-low)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                    }}
                  >
                    {history.map((ch, idx) => (
                      <Badge key={idx} variant="success" size="sm">
                        <CheckCircle size={12} /> {ch.date}{' '}
                        {ch.checked_in_at
                          ? `· ${new Date(ch.checked_in_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}`
                          : ''}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(checkInTarget)}
        onClose={() => setCheckInTarget(null)}
        title="Manual Attendee Check-In"
        description={
          checkInTarget
            ? `${checkInTarget.attendee_name_display || checkInTarget.attendee_email_display} (${checkInTarget.registration_code})`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCheckInTarget(null)} disabled={checkingIn}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={checkingIn}
              onClick={handleManualCheckIn}
              leftIcon={<Clock size={14} />}
            >
              Confirm Check-In
            </Button>
          </>
        }
      >
        <form onSubmit={handleManualCheckIn}>
          <Select
            label="Select Event Day"
            value={checkInDate}
            onChange={(e) => setCheckInDate(e.target.value)}
            required
          >
            {(checkInTarget ? getRemainingDays(checkInTarget) : eventDays).map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </Select>
        </form>
      </Modal>
    </Card>
  );
};

export default ParticipantsTab;
