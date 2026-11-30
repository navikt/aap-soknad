import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NextPageContext } from 'next';
import { beskyttetSide } from './beskyttetSide';
import { isMock } from 'utils/environments';
import { getAccessToken } from './accessToken';
import { validateToken } from '@navikt/oasis';
import { getAllFlags } from 'lib/services/unleash/unleashService';

vi.mock('utils/environments', () => ({ isMock: vi.fn() }));
vi.mock('./accessToken', () => ({ getAccessToken: vi.fn() }));
vi.mock('@navikt/oasis', () => ({ validateToken: vi.fn() }));
vi.mock('lib/utils/logger', () => ({ logError: vi.fn() }));
vi.mock('lib/services/unleash/unleashService', () => ({ getAllFlags: vi.fn() }));

const context: NextPageContext = { pathname: '/', query: {}, AppTree: () => null };

describe('beskyttetSide med funksjonsflagg', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(isMock).mockReturnValue(true);
    vi.mocked(getAllFlags).mockReturnValue({ TestFlag: true });
  });

  it('legger til vurderte flagg og beholder sidens props i mockmodus', async () => {
    const handler = vi.fn().mockResolvedValue({ props: { person: { navn: 'Test' } } });

    expect(await beskyttetSide(handler)(context)).toEqual({
      props: { person: { navn: 'Test' }, flags: { TestFlag: true } },
    });
    expect(validateToken).not.toHaveBeenCalled();
  });

  it('legger til flagg etter godkjent autentisering og venter på props', async () => {
    vi.mocked(isMock).mockReturnValue(false);
    vi.mocked(getAccessToken).mockReturnValue('test-token');
    vi.mocked(validateToken).mockResolvedValue({ ok: true, payload: {} });
    const handler = vi.fn().mockResolvedValue({ props: Promise.resolve({ person: {} }) });

    expect(await beskyttetSide(handler)(context)).toEqual({
      props: { person: {}, flags: { TestFlag: true } },
    });
  });

  it.each([undefined, 'invalid-token'])(
    'vurderer ikke flagg når autentiseringen avvises (%s)',
    async (token) => {
      vi.mocked(isMock).mockReturnValue(false);
      vi.mocked(getAccessToken).mockReturnValue(token);
      vi.mocked(validateToken).mockResolvedValue({
        ok: false,
        error: new Error('Invalid token'),
        errorType: 'unknown',
      });
      const handler = vi.fn();

      expect(await beskyttetSide(handler)(context)).toMatchObject({
        redirect: { destination: '/oauth2/login?redirect=/aap/soknad' },
      });
      expect(handler).not.toHaveBeenCalled();
      expect(getAllFlags).not.toHaveBeenCalled();
    },
  );

  it.each([{ redirect: { destination: '/1', permanent: false } }, { notFound: true }])(
    'beholder svar uten props uendret',
    async (result) => {
      expect(await beskyttetSide(vi.fn().mockResolvedValue(result))(context)).toEqual(result);
      expect(getAllFlags).not.toHaveBeenCalled();
    },
  );
});
