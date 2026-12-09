import React, { useState } from 'react';
import { usePersonapp } from '@/src/app/PersonappContext';
import type { UserRole } from '@/src/entities';
import { authService } from '../services/authService';

export function useAuthForm() {
  const { state, loginAsRole, completeOnboarding } = usePersonapp();

  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [profileType, setProfileType] = useState<UserRole>('paciente');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [selectedGoals, setSelectedGoals] = useState<string[]>([
    'Ansiedade',
    'Qualidade do Sono',
  ]);
  const [professionalRole, setProfessionalRole] = useState<'Psicólogo(a)' | 'Psiquiatra'>(
    'Psicólogo(a)',
  );
  const [registryCode, setRegistryCode] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const toggleGoal = (goal: string) => {
    setSelectedGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal],
    );
  };

  const switchMode = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setErrorMsg('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode === 'login') {
      const check = authService.validateLogin(email, password);
      if (!check.valid) {
        setErrorMsg(check.error ?? 'Verifique seus dados de acesso.');
        return;
      }
      setErrorMsg('');
      loginAsRole(profileType);
      return;
    }

    const formattedRegistry =
      profileType === 'profissional'
        ? authService.normalizeRegistryCode(registryCode, professionalRole)
        : '';

    const check = authService.validateSignup({
      profileType,
      name,
      email,
      password,
      registryCode: formattedRegistry,
      privacyAccepted,
    });
    if (!check.valid) {
      setErrorMsg(check.error ?? 'Preencha todos os campos obrigatórios.');
      return;
    }

    setErrorMsg('');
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
    profileType,
    setProfileType,
    email,
    setEmail,
    password,
    setPassword,
    name,
    setName,
    selectedGoals,
    toggleGoal,
    professionalRole,
    setProfessionalRole,
    registryCode,
    setRegistryCode,
    privacyAccepted,
    setPrivacyAccepted,
    errorMsg,
    handleSubmit,
    quickLoginAs: loginAsRole,
  };
}
