import React from 'react';
import { useAnamnesis } from '../hooks/useAnamnesis';
import { AnamnesisInviteScreen } from './AnamnesisInviteScreen';

/**
 * Invisible gate component evaluated right after patient authentication.
 * Cenário A: First login with anamnesisCompleted === false && anamnesisSkipped === false -> shows welcoming invite.
 * Cenário B: Subsequent logins after completion or skip -> renders normal workspace without interruption.
 */
export function AnamnesisGate({ children }: { children: React.ReactNode }) {
  const { shouldShowGate } = useAnamnesis();

  if (shouldShowGate) {
    return <AnamnesisInviteScreen />;
  }

  return <>{children}</>;
}
