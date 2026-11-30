import React, { useRef } from 'react';
import { Veiledning } from './Veiledning';
import { axe } from 'vitest-axe';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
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

  it.each([
    { under18: true, erUnderAttenÅr: true, sperret: true },
    { under18: false, erUnderAttenÅr: true, sperret: false },
    { under18: true, erUnderAttenÅr: false, sperret: false },
  ])(
    'alderssperre med $under18 og under atten $erUnderAttenÅr',
    ({ under18, erUnderAttenÅr, sperret }) => {
      const person: Person = { navn: 'Test', fnr: '', erUnderAttenÅr };
      render(<Component under18={under18} person={person} />);

      if (sperret) {
        expect(screen.queryByRole('button', { name: 'Start søknad' })).not.toBeInTheDocument();
        expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
      } else {
        expect(screen.getByRole('button', { name: 'Start søknad' })).toBeInTheDocument();
        expect(screen.getByRole('checkbox')).toBeInTheDocument();
      }
    },
  );

  it('Ingen feil hvis vilkår er godkjent', async () => {
    render(<Component />);

    fireEvent.input(screen.getByRole('checkbox'), {
      target: {
        value: true,
      },
    });
    expect(
      screen.queryByText('Du må bekrefte at du vil gi så riktige opplysninger som mulig.'),
    ).toBeNull();
  });
  it('UU', async () => {
    const { container } = render(<Component />, {});
    // @ts-expect-error Det er noe med extend som ikke fungerer helt. TS er misfornøyd men koden kjører
    expect(await axe(container)).toHaveNoViolations();
  });
});
