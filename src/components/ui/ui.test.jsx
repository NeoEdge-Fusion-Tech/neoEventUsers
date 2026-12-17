import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import {
  Button,
  Badge,
  Card,
  Input,
  Modal,
  ConfirmDialog,
  Tabs,
  EmptyState,
  ToastProvider,
  useToast,
} from './index';

const ToastTrigger = () => {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.success('Saved successfully', { title: 'Done' })}>
      Notify
    </button>
  );
};

describe('UI Component Kit', () => {
  it('renders Button with loading and click handling', () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Submit</Button>);
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button onClick={onClick} loading>
        Submit
      </Button>
    );
    const btn = screen.getByRole('button', { name: 'Submit' });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
  });

  it('renders Input with accessible label and error alert', () => {
    render(<Input label="Event Title" error="Title is required" required />);
    const input = screen.getByLabelText(/event title/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Title is required');
  });

  it('renders Badge, Card, and EmptyState', () => {
    render(
      <Card variant="elevated">
        <Badge variant="success" dot>
          LIVE
        </Badge>
        <EmptyState title="No events" description="Create your first event." />
      </Card>
    );
    expect(screen.getByText('LIVE')).toBeInTheDocument();
    expect(screen.getByText('No events')).toBeInTheDocument();
  });

  it('supports Modal Escape close and ConfirmDialog actions', () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        onClose={onClose}
        onConfirm={onConfirm}
        title="Delete Event"
        description="This cannot be undone."
        confirmLabel="Delete"
      />
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('switches Tabs cleanly', () => {
    const onChange = vi.fn();
    render(
      <Tabs
        tabs={[
          { key: 'a', label: 'Participants', count: 12 },
          { key: 'b', label: 'Gallery', count: 4 },
        ]}
        activeKey="a"
        onChange={onChange}
      />
    );
    expect(screen.getByRole('tab', { name: /participants/i })).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(screen.getByRole('tab', { name: /gallery/i }));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('displays and dismisses Toast notifications via ToastProvider', () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Notify' }));
    expect(screen.getByText('Saved successfully')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByText('Saved successfully')).not.toBeInTheDocument();
  });
});
