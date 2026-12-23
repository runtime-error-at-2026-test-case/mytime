import { act, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import api from '../services/api';
import { AuthProvider, useAuth } from './AuthContext';

jest.mock('axios', () => ({ __esModule: true, default: { isCancel: () => false } }));
jest.mock('../services/api', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));

let auth;
const Probe = () => {
  auth = useAuth();
  return <p>{auth.loading ? 'loading' : auth.user?.username ?? 'nobody'}</p>;
};

const start = () => {
  const queryClient = new QueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider><Probe /></AuthProvider>
    </QueryClientProvider>
  );
  return queryClient;
};

beforeEach(() => {
  localStorage.clear();
  api.get.mockReset();
  api.post.mockReset();
  localStorage.setItem('auth_token', 'token-one');
  api.get.mockResolvedValue({ data: { id: 1, username: 'one' } });
});

test('logout clears the login and the saved feed at once, even if the server never answers', async () => {
  api.post.mockReturnValue(new Promise(() => {}));
  const queryClient = start();
  await screen.findByText('one');
  expect(api.get).toHaveBeenCalledTimes(1);
  queryClient.setQueryData(['posts'], 'private feed of one');

  act(() => auth.logout());

  expect(screen.getByText('nobody')).toBeInTheDocument();
  expect(localStorage.getItem('auth_token')).toBeNull();
  expect(localStorage.getItem('user')).toBeNull();
  expect(queryClient.getQueryData(['posts'])).toBeUndefined();
  // The server is still told which login to end
  expect(api.post).toHaveBeenCalledWith('/logout', null, { headers: { Authorization: 'Bearer token-one' } });
});

test('log out everywhere clears this browser only after the server has ended the logins', async () => {
  start();
  await screen.findByText('one');

  api.post.mockRejectedValueOnce(new Error('offline'));
  await act(async () => { await expect(auth.logoutEverywhere()).rejects.toThrow('offline'); });
  expect(localStorage.getItem('auth_token')).toBe('token-one');
  expect(screen.getByText('one')).toBeInTheDocument();

  api.post.mockResolvedValueOnce({});
  await act(async () => { await auth.logoutEverywhere(); });
  expect(api.post).toHaveBeenLastCalledWith('/logout-everywhere');
  expect(localStorage.getItem('auth_token')).toBeNull();
  expect(screen.getByText('nobody')).toBeInTheDocument();
});

test('logging in never shows data saved for another account', async () => {
  const queryClient = start();
  await screen.findByText('one');
  queryClient.setQueryData(['posts'], 'private feed of one');

  api.get.mockResolvedValue({ data: { id: 2, username: 'two' } });
  act(() => auth.login({ id: 2, username: 'two' }, 'token-two'));

  await screen.findByText('two');
  expect(queryClient.getQueryData(['posts'])).toBeUndefined();
  expect(localStorage.getItem('auth_token')).toBe('token-two');
});

test('a saved login that no longer works is removed', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  api.get.mockRejectedValue(new Error('no'));
  api.post.mockResolvedValue({});
  start();
  await waitFor(() => expect(screen.getByText('nobody')).toBeInTheDocument());
  expect(localStorage.getItem('auth_token')).toBeNull();
});
