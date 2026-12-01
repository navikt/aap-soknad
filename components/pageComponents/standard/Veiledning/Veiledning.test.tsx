import React, { useRef } from 'react';
import { Veiledning } from './Veiledning';
import { axe } from 'vitest-axe';
import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { render } from 'vitestSetup';
import { FeatureFlagProvider } from 'context/UnleashContext';
import type { Person } from 'pages/api/oppslagapi/person';

describe('Veiledning', () => {
  const Component = ({ under18 = true, person }: { under18?: boolean; person?: Person }) => {
    const dummyRef = useRef(null);
    return (
      <FeatureFlagProvider flags={{ Under18: under18 }}>
        <Veiledning
          person={person}
          onSubmit={vi.fn()}
          errorMessageRef={dummyRef}
          hasError={false}
          isLoading={false}
        />
      </FeatureFlagProvider>
    );
  };

  it('viser informasjon om papirsøknad og sperrer digital søknad for søkere under 18 år', () => {
    render(<Component person={{ navn: 'Test', fnr: '', erUnderAttenÅr: true }} />);

    expect(
      screen.getByRole('heading', {
        name: 'Du kan ikke søke digitalt om AAP når du er under 18 år',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^Du må ha fylt 18 år for å bruke den digitale søknaden/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'søknadsskjemaet "Send i posten"' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start søknad' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it.each([
    { situasjon: 'alderssperren er slått av', under18: false, erUnderAttenÅr: true },
    { situasjon: 'søkeren har fylt 18 år', under18: true, erUnderAttenÅr: false },
  ])('viser søknadsstart uten aldersvarsel når $situasjon', ({ under18, erUnderAttenÅr }) => {
    render(<Component under18={under18} person={{ navn: 'Test', fnr: '', erUnderAttenÅr }} />);

    expect(
      screen.queryByRole('heading', {
        name: 'Du kan ikke søke digitalt om AAP når du er under 18 år',
      }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start søknad' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toBeInTheDocument();
  });

  it('UU', async () => {
    const { container } = render(<Component />, {});
    // @ts-expect-error Det er noe med extend som ikke fungerer helt. TS er misfornøyd men koden kjører
    expect(await axe(container)).toHaveNoViolations();
  });
});
