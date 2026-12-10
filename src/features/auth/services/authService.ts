import {
  type AuthProviderType,
  type SignupStep,
  validateLoginInput,
  validatePasswordResetInput,
  validateSignupInput,
  validateSignupStep,
} from '@/packages/core/src/index';
import { formatRegistryMask } from '@/packages/utils/src/index';
import type { UserRole } from '@/src/entities';

export const authService = {
  validateLogin(email: string, password: string) {
    return validateLoginInput({ email, password });
  },

  validatePasswordReset(email: string) {
    return validatePasswordResetInput(email);
  },

  validateSignupStep(
    step: SignupStep,
    payload: {
      profileType: UserRole;
      authProvider?: AuthProviderType;
      name: string;
      email: string;
      password: string;
      confirmPassword?: string;
      registryCode?: string;
      privacyAccepted: boolean;
    },
  ) {
    return validateSignupStep(step, payload);
  },

  validateSignup(payload: {
    profileType: UserRole;
    authProvider?: AuthProviderType;
    name: string;
    email: string;
    password: string;
    confirmPassword?: string;
    registryCode?: string;
    privacyAccepted: boolean;
  }) {
    return validateSignupInput(payload);
  },

  normalizeRegistryCode(raw: string, role: 'Psicólogo(a)' | 'Psiquiatra'): string {
    return formatRegistryMask(raw, role);
  },
};
