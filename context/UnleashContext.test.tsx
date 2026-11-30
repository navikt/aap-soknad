import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { FeatureFlagProvider, useFeatureFlag } from './UnleashContext';

describe('useFeatureFlag', () => {
  it.each([true, false])('leser verdien %s som serveren har vurdert', (enabled) => {
    const { result } = renderHook(() => useFeatureFlag('Under18'), {
      wrapper: ({ children }) => (
        <FeatureFlagProvider flags={{ Under18: enabled }}>{children}</FeatureFlagProvider>
      ),
    });
    expect(result.current).toBe(enabled);
  });

  it('kaster en feil når provider mangler', () => {
    expect(() => renderHook(() => useFeatureFlag('Under18'))).toThrow(
      'FeatureFlagProvider missing',
    );
  });
});
