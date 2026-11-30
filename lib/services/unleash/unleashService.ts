import { Unleash } from 'unleash-client';
import type { Context } from 'unleash-client/lib/context';
import { FLAGS, FlagNames, Flags, mockedFlags } from './unleashToggles';
import { logError } from 'lib/utils/logger';

export interface IUnleash {
  isEnabled(flagName: FlagNames, context?: Context): boolean;
}

function createRealUnleash(): IUnleash {
  const environment = process.env.UNLEASH_SERVER_API_ENV;
  const token = process.env.UNLEASH_SERVER_API_TOKEN;

  if (!environment || !token) {
    throw new Error('UNLEASH_SERVER_API_ENV and UNLEASH_SERVER_API_TOKEN must be configured');
  }

  const unleash = new Unleash({
    url: `${process.env.UNLEASH_SERVER_API_URL?.replace(/\/$/, '')}/api`,
    environment,
    appName: 'aap-soknad',
    customHeaders: {
      Authorization: token,
    },
  });
  unleash.on('error', (error: Error) => logError('Unleash client error', error));
  return unleash;
}

export const unleashService: IUnleash = process.env.UNLEASH_SERVER_API_URL
  ? createRealUnleash()
  : { isEnabled: (flagName) => mockedFlags[flagName] };

// Only import this module from server-side code, such as getServerSideProps.
export function getAllFlags(): Flags {
  return Object.fromEntries(FLAGS.map((name) => [name, unleashService.isEnabled(name)])) as Flags;
}
