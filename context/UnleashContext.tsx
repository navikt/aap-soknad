import { createContext, ReactNode, useContext } from 'react';
import type { FlagNames, Flags } from 'lib/services/unleash/unleashToggles';

const FeatureFlagContext = createContext<Flags | null>(null);

export function FeatureFlagProvider({ flags, children }: { flags?: Flags; children: ReactNode }) {
  return (
    <FeatureFlagContext.Provider value={flags ?? null}>{children}</FeatureFlagContext.Provider>
  );
}

export function useFeatureFlag(featureToggleName: FlagNames): boolean {
  const flags = useContext(FeatureFlagContext);
  if (!flags) throw new Error('FeatureFlagProvider missing');
  return flags[featureToggleName];
}
