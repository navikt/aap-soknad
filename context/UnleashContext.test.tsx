import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { FeatureFlagProvider, useFeatureFlag } from './UnleashContext';
import type { FlagNames } from 'lib/services/unleash/unleashToggles';

const flagName = 'TestFlag' as FlagNames;

describe('useFeatureFlag', () => {
  it.each([true, false])('leser verdien %s som serveren har vurdert', (enabled) => {
    const { result } = renderHook(() => useFeatureFlag(flagName), {
      wrapper: ({ children }) => (
        <FeatureFlagProvider flags={{ TestFlag: enabled }}>{children}</FeatureFlagProvider>
      ),
    });
    expect(result.current).toBe(enabled);
  });

  it('kaster en feil når provider mangler', () => {
    expect(() => renderHook(() => useFeatureFlag(flagName))).toThrow('FeatureFlagProvider missing');
  });
});
