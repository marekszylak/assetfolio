import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { getCurrentUser } from 'aws-amplify/auth';
import { AuthProvider, useAuth } from '../AuthContext';

jest.mock('aws-amplify/auth', () => ({
  getCurrentUser: jest.fn(() => Promise.reject(new Error('Amplify must not be used in local mode'))),
  signOut: jest.fn(),
}));

// Force local auth mode (normally driven by AUTH_MODE at build time)
jest.mock('@/lib/authMode', () => ({
  ...jest.requireActual('@/lib/authMode'),
  IS_LOCAL_AUTH: true,
}));

const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>;

describe('AuthContext in local auth mode', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  it('starts signed out and signs in the demo user without Cognito', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toBeNull();

    act(() => result.current.signInLocal());

    expect(result.current.user?.signInDetails?.loginId).toBe('demo@assetfolio.local');
    expect(getCurrentUser).not.toHaveBeenCalled();
  });

  it('restores the demo session after a reload and ends it on sign-out', async () => {
    localStorage.setItem('assetfolio_local_session', '1');
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.user).not.toBeNull());

    await act(() => result.current.signOut());

    expect(result.current.user).toBeNull();
    expect(localStorage.getItem('assetfolio_local_session')).toBeNull();
  });
});
