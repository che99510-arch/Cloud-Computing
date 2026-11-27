import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

const pageCases = [
  ['/', 'Cloud Computing Group Assignment'],
  ['/members', 'Group Members'],
  ['/deployment', 'Deployment Information'],
  ['/config', 'Environment Configuration'],
  ['/logs', 'Deployment Logs'],
  ['/about', 'About the Project'],
];

const apiResponses = {
  '/api/health': { status: 'healthy', platform: 'Test Platform', uptime: 1, timestamp: '2026-01-01T00:00:00Z' },
  '/api/members': {
    count: 1,
    members: [{
      id: 1,
      name: 'Test Member',
      studentId: '12345',
      role: 'QA Engineer',
      contribution: 'Tests the application.',
    }],
  },
  '/api/config': {
    environment: { NODE_ENV: 'test', APP_NAME: 'Test App', PLATFORM: 'Test Platform' },
    dependencies: { django: '5.0.6' },
    runtime: { platform: 'test', arch: 'x64', python: '3.12.0' },
  },
  '/api/logs': {
    count: 1,
    logs: [{
      timestamp: '2026-01-01T00:00:00Z',
      level: 'info',
      message: 'Test log entry',
    }],
  },
};

function mockApi() {
  vi.stubGlobal('fetch', vi.fn((url) => Promise.resolve({
    json: () => Promise.resolve(apiResponses[url] || {}),
  })));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('UI pages', () => {
  it.each(pageCases)('renders the %s page', async (path, heading) => {
    mockApi();
    render(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeTruthy();
  });

  it('loads and displays member data', async () => {
    mockApi();
    render(
      <MemoryRouter initialEntries={['/members']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Test Member')).toBeTruthy();
    expect(screen.getByText('Tests the application.')).toBeTruthy();
  });

  it('navigates from the home page to members', async () => {
    mockApi();
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('link', { name: 'Meet the Team' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Group Members' })).toBeTruthy();
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/members'));
  });
});
