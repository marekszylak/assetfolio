import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { render, screen } from '@testing-library/react';
import { ConfirmDialog } from '../ConfirmDialog';

describe('ConfirmDialog', () => {
  const props = {
    open: true,
    title: 'Delete portfolio?',
    message: 'This cannot be undone.',
    confirmLabel: 'Delete',
    cancelLabel: 'Cancel',
  };

  it('is announced as an alert dialog with title and description', () => {
    render(<ConfirmDialog {...props} onConfirm={jest.fn()} onCancel={jest.fn()} />);

    const dialog = screen.getByRole('alertdialog', { name: 'Delete portfolio?' });
    expect(dialog).toHaveAccessibleDescription('This cannot be undone.');
  });

  it('focuses the safe (cancel) action first', () => {
    render(<ConfirmDialog {...props} onConfirm={jest.fn()} onCancel={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('calls onCancel on Escape and onConfirm on confirm', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    render(<ConfirmDialog {...props} onConfirm={onConfirm} onCancel={onCancel} />);

    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('has no detectable accessibility violations', async () => {
    render(<ConfirmDialog {...props} onConfirm={jest.fn()} onCancel={jest.fn()} />);
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
