import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NextApiRequest, NextApiResponse } from 'next';
import handler from 'pages/api/innsending/soknadinnsending';
import { getPerson } from 'pages/api/oppslagapi/person';
import { unleashService } from 'lib/services/unleash/unleashService';
import { simpleTokenXProxy } from 'lib/utils/api/simpleTokenXProxy';
import { JaEllerNei } from 'types/Generic';
import { JaNeiAvbrutt } from 'components/pageComponents/standard/Student/Student';
import { StønadType } from 'components/pageComponents/standard/AndreUtbetalinger/AndreUtbetalinger';
import type { Soknad } from 'types/Soknad';

vi.mock('auth/beskyttetApi', () => ({ beskyttetApi: (handler: unknown) => handler }));
vi.mock('pages/api/oppslagapi/person', () => ({ getPerson: vi.fn() }));
vi.mock('lib/services/unleash/unleashService', () => ({
  unleashService: { isEnabled: vi.fn() },
}));
vi.mock('lib/utils/api/simpleTokenXProxy', () => ({ simpleTokenXProxy: vi.fn() }));
vi.mock('lib/utils/logger', () => ({
  logError: vi.fn(),
  logInfo: vi.fn(),
  logWarning: vi.fn(),
}));

const søknad: Soknad = {
  sykepenger: JaEllerNei.NEI,
  medlemskap: {
    harBoddINorgeSiste5År: JaEllerNei.JA,
    arbeidetUtenforNorgeFørSykdom: JaEllerNei.NEI,
  },
  yrkesskade: JaEllerNei.NEI,
  student: { erStudent: JaNeiAvbrutt.NEI },
  andreUtbetalinger: { lønn: JaEllerNei.NEI, stønad: [StønadType.NEI] },
  vedlegg: {},
};

describe('Under18 ved innsending', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('NEXT_PUBLIC_ENVIRONMENT', 'prod');
    vi.stubEnv('FUNCTIONAL_TESTS', '');
    vi.mocked(simpleTokenXProxy).mockResolvedValue({});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    { enabled: true, erUnderAttenÅr: true, statusCode: 403 },
    { enabled: false, erUnderAttenÅr: true, statusCode: 201 },
    { enabled: true, erUnderAttenÅr: false, statusCode: 201 },
  ])(
    'gir $statusCode når Under18 er $enabled og søker er under atten: $erUnderAttenÅr',
    async ({ enabled, erUnderAttenÅr, statusCode }) => {
      vi.mocked(unleashService.isEnabled).mockReturnValue(enabled);
      vi.mocked(getPerson).mockResolvedValue({ navn: 'Test', fnr: '', erUnderAttenÅr });
      const req = { body: { søknad, requiredVedlegg: [] } } as NextApiRequest;
      const response: Partial<NextApiResponse> = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
        send: vi.fn(),
      };

      await handler(req, response as NextApiResponse);

      expect(unleashService.isEnabled).toHaveBeenCalledWith('Under18');
      expect(response.status).toHaveBeenCalledWith(statusCode);
      if (statusCode === 403) {
        expect(response.json).toHaveBeenCalledWith({
          errorMessage: 'Du må være 18 år eller eldre for å sende inn søknad',
        });
        expect(simpleTokenXProxy).not.toHaveBeenCalled();
      } else {
        expect(simpleTokenXProxy).toHaveBeenCalledOnce();
      }
    },
  );
});
