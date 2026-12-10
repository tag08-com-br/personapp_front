import React, { useState } from 'react';
import type {
  AuthProviderType,
  AuthValidationField,
  SignupStep,
  SocialAuthProvider,
} from '@/packages/core/src/index';
import { usePersonapp } from '@/src/app/PersonappContext';
import type { UserRole } from '@/src/entities';
import { authService } from '../services/authService';

export type LegalDocModalKind = 'privacy' | 'terms' | null;

const DEMO_SOCIAL_PROFILES: Record<
  UserRole,
  Record<SocialAuthProvider, { name: string; email: string }>
> = {
  paciente: {
    google: { name: 'Mariana Silva', email: 'mariana.demo@gmail.com' },
    apple: { name: 'Mariana Silva', email: 'mariana.demo@icloud.com' },
  },
  profissional: {
    google: { name: 'Dra. Beatriz Nogueira', email: 'beatriz.demo@gmail.com' },
    apple: { name: 'Dra. Beatriz Nogueira', email: 'beatriz.demo@icloud.com' },
  },
};

export function useAuthForm() {
  const { state, loginAsRole, completeOnboarding } = usePersonapp();

  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [signupStep, setSignupStep] = useState<SignupStep>(1);
  const [socialProvider, setSocialProvider] = useState<SocialAuthProvider | null>(null);
  const [resetMode, setResetMode] = useState(false);
  const [resetSentMessage, setResetSentMessage] = useState('');
  const [profileType, setProfileType] = useState<UserRole>('paciente');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [name, setName] = useState('');
  const [selectedGoals, setSelectedGoals] = useState<string[]>([
    'Ansiedade',
    'Qualidade do Sono',
  ]);
  const [professionalRole, setProfessionalRole] = useState<'Psicólogo(a)' | 'Psiquiatra'>(
    'Psicólogo(a)',
  );
  const [registryCode, setRegistryCode] = useState('');
  // TRUST-01 (LGPD): explicit opt-in consent must start unchecked
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalDocModalKind>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorField, setErrorField] = useState<AuthValidationField | undefined>(undefined);

  const authProvider: AuthProviderType = socialProvider ?? 'email';

  const clearErrors = () => {
    if (errorMsg) setErrorMsg('');
    if (errorField) setErrorField(undefined);
  };

  const toggleGoal = (goal: string) => {
    setSelectedGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal],
    );
  };

  const switchMode = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setSignupStep(1);
    setSocialProvider(null);
    setResetMode(false);
    setResetSentMessage('');
    clearErrors();
  };

  const openResetMode = () => {
    setResetMode(true);
    setResetSentMessage('');
    clearErrors();
  };

  const closeResetMode = () => {
    setResetMode(false);
    setResetSentMessage('');
    clearErrors();
  };

  const handleSocialLogin = (_provider: SocialAuthProvider) => {
    clearErrors();
    loginAsRole(profileType);
  };

  const startSocialSignup = (provider: SocialAuthProvider) => {
    const demoProfile = DEMO_SOCIAL_PROFILES[profileType][provider];
    setSocialProvider(provider);
    setName(demoProfile.name);
    setEmail(demoProfile.email);
    setPassword('');
    setConfirmPassword('');
    clearErrors();
    setSignupStep(2);
  };

  const clearSocialProvider = () => {
    setSocialProvider(null);
    clearErrors();
    setSignupStep(1);
  };

  const getNormalizedRegistry = () =>
    profileType === 'profissional'
      ? authService.normalizeRegistryCode(registryCode, professionalRole)
      : '';

  const goToNextSignupStep = () => {
    const formattedRegistry = getNormalizedRegistry();
    const check = authService.validateSignupStep(signupStep, {
      profileType,
      authProvider,
      name,
      email,
      password,
      confirmPassword,
      registryCode: formattedRegistry,
      privacyAccepted,
    });
    if (!check.valid) {
      setErrorMsg(check.error ?? 'Preencha os campos desta etapa para continuar.');
      setErrorField(check.field);
      return;
    }
    clearErrors();
    if (signupStep === 1) setSignupStep(2);
    else if (signupStep === 2) setSignupStep(3);
  };

  const goToPreviousSignupStep = () => {
    clearErrors();
    if (signupStep === 3) setSignupStep(2);
    else if (signupStep === 2) setSignupStep(1);
  };

  const goToSignupStep = (targetStep: SignupStep) => {
    if (targetStep >= signupStep) return;
    clearErrors();
    setSignupStep(targetStep);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (resetMode) {
      const check = authService.validatePasswordReset(email);
      if (!check.valid) {
        setErrorMsg(check.error ?? 'Informe um e-mail válido.');
        setErrorField(check.field);
        return;
      }
      clearErrors();
      setResetSentMessage(
        `Fluxo demonstrativo (F0): nenhuma mensagem real foi enviada para ${email.trim()}. Em ambiente produtivo, um link temporário de redefinição será enviado para esse endereço.`,
      );
      return;
    }

    if (authMode === 'login') {
      const check = authService.validateLogin(email, password);
      if (!check.valid) {
        setErrorMsg(check.error ?? 'Verifique seus dados de acesso.');
        setErrorField(check.field);
        return;
      }
      clearErrors();
      loginAsRole(profileType);
      return;
    }

    // Signup wizard: Enter key on steps 1 or 2 advances cleanly to the next step
    if (signupStep < 3) {
      goToNextSignupStep();
      return;
    }

    const formattedRegistry = getNormalizedRegistry();
    const check = authService.validateSignup({
      profileType,
      authProvider,
      name,
      email,
      password,
      confirmPassword,
      registryCode: formattedRegistry,
      privacyAccepted,
    });
    if (!check.valid) {
      setErrorMsg(check.error ?? 'Preencha todos os campos obrigatórios.');
      setErrorField(check.field);
      return;
    }

    clearErrors();
    completeOnboarding({
      profileType,
      name,
      focusAreas: selectedGoals,
      registryCode: formattedRegistry,
      professionalRole,
    });
  };

  return {
    patientPreview: state.patient,
    activeProfessionalName: state.activeProfessionalName,
    authMode,
    switchMode,
    signupStep,
    goToNextSignupStep,
    goToPreviousSignupStep,
    goToSignupStep,
    socialProvider,
    handleSocialLogin,
    startSocialSignup,
    clearSocialProvider,
    resetMode,
    resetSentMessage,
    openResetMode,
    closeResetMode,
    profileType,
    setProfileType: (role: UserRole) => {
      setProfileType(role);
      if (socialProvider) {
        const updatedProfile = DEMO_SOCIAL_PROFILES[role][socialProvider];
        setName(updatedProfile.name);
        setEmail(updatedProfile.email);
      }
      clearErrors();
    },
    email,
    setEmail: (val: string) => {
      setEmail(val);
      if (errorField === 'email') clearErrors();
    },
    password,
    setPassword: (val: string) => {
      setPassword(val);
      if (errorField === 'password' || errorField === 'confirmPassword') clearErrors();
    },
    confirmPassword,
    setConfirmPassword: (val: string) => {
      setConfirmPassword(val);
      if (errorField === 'confirmPassword') clearErrors();
    },
    showPassword,
    toggleShowPassword: () => setShowPassword((prev) => !prev),
    showConfirmPassword,
    toggleShowConfirmPassword: () => setShowConfirmPassword((prev) => !prev),
    name,
    setName: (val: string) => {
      setName(val);
      if (errorField === 'name') clearErrors();
    },
    selectedGoals,
    toggleGoal,
    professionalRole,
    setProfessionalRole,
    registryCode,
    setRegistryCode: (val: string) => {
      setRegistryCode(val);
      if (errorField === 'registryCode') clearErrors();
    },
    privacyAccepted,
    setPrivacyAccepted: (val: boolean) => {
      setPrivacyAccepted(val);
      if (errorField === 'privacyAccepted') clearErrors();
    },
    legalModal,
    setLegalModal,
    errorMsg,
    errorField,
    handleSubmit,
    quickLoginAs: loginAsRole,
  };
}
