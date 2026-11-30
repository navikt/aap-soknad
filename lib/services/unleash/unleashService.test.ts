import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Unleash } from 'unleash-client';

const client = vi.hoisted(() => ({
  isEnabled: vi.fn(),
  on: vi.fn(),
}));

vi.mock('unleash-client', () => ({
  Unleash: vi.fn(function () {
    return client;
  }),
}));
vi.mock('./unleashToggles', () => ({
  FLAGS: ['EnabledFlag', 'DisabledFlag'],
  mockedFlags: { EnabledFlag: true, DisabledFlag: false },
}));
vi.mock('lib/utils/logger', () => ({ logError: vi.fn() }));

describe('Unleash-tjenesten', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.stubEnv('UNLEASH_SERVER_API_URL', '');
    vi.stubEnv('UNLEASH_SERVER_API_ENV', '');
    vi.stubEnv('UNLEASH_SERVER_API_TOKEN', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('bruker lokale flagg uten å kontakte Unleash når URL ikke er konfigurert', async () => {
    const { getAllFlags } = await import('./unleashService');

    expect(getAllFlags()).toEqual({ EnabledFlag: true, DisabledFlag: false });
    expect(Unleash).not.toHaveBeenCalled();
  });

  it('bruker server-SDK-en og vurderer bare registrerte flagg uten personopplysninger', async () => {
    vi.stubEnv('UNLEASH_SERVER_API_URL', 'https://unleash.example/');
    vi.stubEnv('UNLEASH_SERVER_API_ENV', 'development');
    vi.stubEnv('UNLEASH_SERVER_API_TOKEN', 'test-token');
    client.isEnabled.mockImplementation((name: string) => name === 'EnabledFlag');
    const { getAllFlags } = await import('./unleashService');

    expect(Unleash).toHaveBeenCalledWith({
      url: 'https://unleash.example/api',
      environment: 'development',
      appName: 'aap-soknad',
      customHeaders: { Authorization: 'test-token' },
    });
    expect(getAllFlags()).toEqual({ EnabledFlag: true, DisabledFlag: false });
    expect(client.isEnabled.mock.calls).toEqual([['EnabledFlag'], ['DisabledFlag']]);
  });

  it('avviser ufullstendig serverkonfigurasjon i stedet for å bruke lokale flagg', async () => {
    vi.stubEnv('UNLEASH_SERVER_API_URL', 'https://unleash.example');

    await expect(import('./unleashService')).rejects.toThrow('must be configured');
    expect(Unleash).not.toHaveBeenCalled();
  });
});
