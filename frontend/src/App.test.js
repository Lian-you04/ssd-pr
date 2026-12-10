import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import App from './App';

jest.mock('./services/api', () => ({
  get: jest.fn(() => Promise.reject({ response: { status: 401 } })),
  post: jest.fn(() => Promise.reject({ response: { status: 501 } })),
  put: jest.fn(() => Promise.reject({ response: { status: 501 } })),
  delete: jest.fn(() => Promise.reject({ response: { status: 501 } })),
}));

afterEach(() => {
  window.history.pushState({}, '', '/');
});

test('renders app entry header and public navigation links', async () => {
  render(<App />);
  expect(screen.getByText(/SecureShop/i)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Products' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Sign In/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Sign Up/i })).toBeInTheDocument();
});

test('redirects unauthenticated users from /cart to /login', async () => {
  window.history.pushState({}, '', '/cart');
  render(<App />);
  await waitFor(() => {
    expect(screen.getByRole('heading', { name: /Welcome Back/i })).toBeInTheDocument();
  });
});

test('redirects unauthenticated users from /admin to /login', async () => {
  window.history.pushState({}, '', '/admin');
  render(<App />);
  await waitFor(() => {
    expect(screen.getByRole('heading', { name: /Welcome Back/i })).toBeInTheDocument();
  });
});

test('renders privacy policy page on /privacy', async () => {
  window.history.pushState({}, '', '/privacy');
  render(<App />);
  expect(await screen.findByRole('heading', { name: /Privacy Policy/i })).toBeInTheDocument();
});
