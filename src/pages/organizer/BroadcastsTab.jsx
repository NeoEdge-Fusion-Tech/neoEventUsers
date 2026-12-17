import React, { useState, useEffect, useCallback } from 'react';
import { Send, CheckCircle } from 'lucide-react';
import api from '../../api/axios';
import { Card, Button, Badge, Input, Textarea, Select, EmptyState, useToast } from '../../components/ui';

export const BroadcastsTab = ({ eventId }) => {
  const toast = useToast();
  const [broadcasts, setBroadcasts] = useState([]);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({
    subject: '',
    message: '',
    recipient_type: 'ALL',
    channel: 'EMAIL',
  });

  const fetchBroadcasts = useCallback(async () => {
    try {
      const res = await api.get(`/events/${eventId}/broadcasts/`);
      setBroadcasts(res.data.results || res.data || []);
    } catch (err) {
      console.error(err);
    }
  }, [eventId]);

  useEffect(() => {
    fetchBroadcasts();
  }, [fetchBroadcasts]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!form.subject || !form.message) return;
    setSending(true);
    try {
      await api.post(`/events/${eventId}/broadcasts/send/`, form);
      toast.success('Broadcast sent successfully.');
      setForm({ subject: '', message: '', recipient_type: 'ALL', channel: 'EMAIL' });
      fetchBroadcasts();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.detail || 'Failed to send broadcast.');
    } finally {
      setSending(false);
    }
  };

  return (
    <Card variant="elevated" padding="md">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem' }}>
        <Send size={18} color="var(--primary)" aria-hidden="true" />
        <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 600 }}>Broadcasts</h2>
      </div>

      <form
        onSubmit={handleSend}
        style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}
      >
        <Input
          label="Subject"
          required
          placeholder="Message subject"
          value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
        />
        <Textarea
          label="Message"
          required
          rows={4}
          placeholder="Write an update for your attendees..."
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
        />
        <div className="responsive-2col" style={{ gap: '1rem' }}>
          <Select
            label="Send To"
            value={form.recipient_type}
            onChange={(e) => setForm({ ...form, recipient_type: e.target.value })}
          >
            <option value="ALL">All Attendees</option>
            <option value="CONFIRMED">Confirmed Only</option>
            <option value="CHECKED_IN">Checked In Only</option>
          </Select>
          <Select
            label="Channel"
            value={form.channel}
            onChange={(e) => setForm({ ...form, channel: e.target.value })}
          >
            <option value="EMAIL">Email</option>
            <option value="SMS">SMS</option>
            <option value="WHATSAPP">WhatsApp</option>
          </Select>
        </div>
        <div>
          <Button type="submit" variant="primary" loading={sending} leftIcon={<Send size={15} />}>
            Send Broadcast
          </Button>
        </div>
      </form>

      <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, marginBottom: '0.9rem' }}>
        Past Broadcasts
      </h3>
      {broadcasts.length === 0 ? (
        <EmptyState
          icon={<Send size={22} />}
          title="No broadcasts sent yet"
          description="Send announcements, schedule changes, or reminders to your attendees."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {broadcasts.map((b) => (
            <Card key={b.id} variant="flat" padding="sm">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ fontWeight: 600, fontSize: 'var(--text-base)' }}>{b.subject}</div>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-muted)' }}>
                  {new Date(b.sent_at).toLocaleString()}
                </span>
              </div>
              <p
                style={{
                  fontSize: 'var(--text-sm)',
                  color: 'var(--on-surface-variant)',
                  whiteSpace: 'pre-wrap',
                  margin: '0.5rem 0 0.75rem',
                }}
              >
                {b.message}
              </p>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                  paddingTop: '0.65rem',
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', gap: '0.45rem' }}>
                  <Badge variant="primary" size="sm">
                    {b.recipient_type.replace('_', ' ')}
                  </Badge>
                  <Badge variant="neutral" size="sm">
                    {b.channel}
                  </Badge>
                </div>
                <span
                  style={{
                    fontSize: 'var(--text-xs)',
                    fontWeight: 600,
                    color: 'var(--success)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                  }}
                >
                  <CheckCircle size={13} aria-hidden="true" /> Sent to {b.sent_count} recipients
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Card>
  );
};

export default BroadcastsTab;
