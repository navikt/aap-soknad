import { NextPageContext, GetServerSidePropsResult } from 'next';
import { isMock } from 'utils/environments';
import { getAccessToken } from './accessToken';
import { logError } from 'lib/utils/logger';
import { validateToken } from '@navikt/oasis';
import { getAllFlags } from 'lib/services/unleash/unleashService';

type PageHandler = (context: NextPageContext) => void | Promise<GetServerSidePropsResult<{}>>;

const wonderwallRedirect = {
  redirect: {
    destination: '/oauth2/login?redirect=/aap/soknad',
    permanent: false,
  },
};

export function beskyttetSide(handler: PageHandler) {
  return async function withBearerTokenHandler(
    context: NextPageContext,
  ): Promise<ReturnType<typeof handler>> {
    if (!isMock()) {
      const bearerToken = getAccessToken(context);

      if (!bearerToken) {
        return wonderwallRedirect;
      }

      const validation = await validateToken(bearerToken);
      if (!validation.ok) {
        logError('kunne ikke validere idportentoken i beskyttetSide', validation.error);
        return wonderwallRedirect;
      }
    }

    const result = await handler(context);
    if (result && 'props' in result) {
      return {
        ...result,
        props: { ...(await result.props), flags: getAllFlags() },
      };
    }
    return result;
  };
}
