import {
  validateLoginInput,
  validateSignupInput,
} from '@/packages/core/src/index';
import { formatRegistryMask } from '@/packages/utils/src/index';
import type { UserRole } from '@/src/entities';

export const authService = {
  validateLogin(email: string, password: string) {
    return validateLoginInput({ email, password });
  },

  validateSignup(payload: {
    profileType: UserRole;
    name: string;
    email: string;
    password: string;
    registryCode?: string;
    privacyAccepted: boolean;
  }) {
    return validateSignupInput(payload);
  },

  normalizeRegistryCode(raw: string, role: 'Psicólogo(a)' | 'Psiquiatra'): string {
    return formatRegistryMask(raw, role);
  },
};
