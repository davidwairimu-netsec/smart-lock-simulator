import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Authentication } from '../pages/Authentication';
import { useAuthStore } from '../store/useAuthStore';
import { useDoorStore } from '../store/useDoorStore';

beforeEach(() => {
  localStorage.clear();
  useAuthStore.setState({
    pin: { failedAttempts: 0, lockedUntil: null },
    rfid: { failedAttempts: 0, lockedUntil: null },
    biometric: { failedAttempts: 0, lockedUntil: null },
    lastResult: null,
  });
  useDoorStore.setState({ status: 'LOCKED', unlockExpiresAt: null });
});

describe('Authentication page', () => {
  it('renders the PIN keypad by default', () => {
    render(<Authentication />);
    expect(screen.getByText(/PIN Keypad/i)).toBeInTheDocument();
  });

  it('shows ACCESS GRANTED on a valid PIN', () => {
    render(<Authentication />);
    for (const d of ['1', '2', '3', '4', '5', '6']) {
      fireEvent.click(screen.getByRole('button', { name: d }));
    }
    fireEvent.click(screen.getByRole('button', { name: /authenticate/i }));
    expect(screen.getAllByText(/ACCESS GRANTED/i).length).toBeGreaterThan(0);
  });

  it('shows INVALID CREDENTIALS on a wrong PIN', () => {
    render(<Authentication />);
    for (const d of ['0', '0', '0', '0', '0', '0']) {
      fireEvent.click(screen.getByRole('button', { name: d }));
    }
    fireEvent.click(screen.getByRole('button', { name: /authenticate/i }));
    expect(screen.getAllByText(/INVALID CREDENTIALS/i).length).toBeGreaterThan(0);
  });

  it('switches to the RFID tab', () => {
    render(<Authentication />);
    fireEvent.click(screen.getByRole('button', { name: /RFID/i }));
    expect(screen.getByText(/RFID Card Reader/i)).toBeInTheDocument();
  });

  it('switches to the Biometric tab', () => {
    render(<Authentication />);
    fireEvent.click(screen.getByRole('button', { name: /Biometric/i }));
    expect(screen.getByText(/Fingerprint Scanner/i)).toBeInTheDocument();
  });
});
