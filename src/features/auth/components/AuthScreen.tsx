import React, { useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  LogIn,
  ShieldCheck,
  Stethoscope,
  User,
  X,
} from 'lucide-react';
import type { SignupStep, SocialAuthProvider } from '@/packages/core/src/index';
import { Avatar, MoodMascot, TherapeuticBuddy } from '@/src/shared/ui';
import { useAuthForm } from '../hooks/useAuthForm';

const PATIENT_GOALS = [
  'Ansiedade',
  'Qualidade do Sono',
  'Autocompaixão',
  'Foco no Trabalho',
  'Burnout',
  'Regulação Emocional',
];

function GoogleBrandIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3a7.17 7.17 0 0 1-10.67-3.77H1.41v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.41 14.32a7.21 7.21 0 0 1 0-4.64V6.59H1.41a12 12 0 0 0 0 10.82l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.41 6.59l4 3.09A7.16 7.16 0 0 1 12 4.75Z"
      />
    </svg>
  );
}

function AppleBrandIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current" aria-hidden="true">
      <path d="M16.37 1.64c0 1.14-.42 2.2-1.26 3.05-.9.92-2.01 1.45-3.11 1.36-.03-.11-.05-.26-.05-.42 0-1.09.47-2.25 1.3-3.1.42-.44.95-.81 1.59-1.09.63-.28 1.24-.43 1.8-.46.02.23.03.45.03.66ZM20.53 17.5c-.29.66-.63 1.27-1.03 1.83-.54.76-.99 1.29-1.33 1.58-.53.49-1.1.74-1.71.75-.44 0-.96-.12-1.57-.38-.61-.25-1.17-.38-1.68-.38-.54 0-1.11.13-1.73.38-.62.26-1.12.39-1.5.41-.59.02-1.17-.23-1.75-.77-.37-.32-.83-.87-1.39-1.65-.6-.84-1.09-1.82-1.48-2.93-.41-1.2-.62-2.36-.62-3.48 0-1.29.32-2.39.96-3.32.51-.74 1.18-1.32 2.01-1.75.83-.43 1.72-.65 2.68-.67.53 0 1.22.16 2.09.48.86.32 1.41.48 1.66.48.18 0 .79-.19 1.83-.57 1-.36 1.84-.51 2.53-.45 1.87.15 3.28.89 4.22 2.21-1.67 1.01-2.5 2.43-2.48 4.25.02 1.42.53 2.6 1.54 3.53.46.43.99.76 1.6 1-.13.38-.27.74-.45 1.06Z" />
    </svg>
  );
}

const SOCIAL_PROVIDER_LABEL: Record<SocialAuthProvider, string> = {
  google: 'Google',
  apple: 'Apple',
};

export function AuthScreen() {
  const {
    patientPreview,
    activeProfessionalName,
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
    setProfileType,
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    showPassword,
    toggleShowPassword,
    showConfirmPassword,
    toggleShowConfirmPassword,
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
    legalModal,
    setLegalModal,
    errorMsg,
    errorField,
    handleSubmit,
    quickLoginAs,
  } = useAuthForm();

  const signupStepsMeta: Array<{ step: SignupStep; shortLabel: string; title: string }> = [
    { step: 1, shortLabel: 'Conta', title: 'Perfil e dados básicos' },
    {
      step: 2,
      shortLabel: profileType === 'paciente' ? 'Focos' : 'Registro',
      title: profileType === 'paciente' ? 'Seus focos iniciais' : 'Registro profissional',
    },
    { step: 3, shortLabel: 'Privacidade', title: 'Acesso e privacidade' },
  ];
  const currentStepMeta = signupStepsMeta[signupStep - 1];
  const progressPercent = signupStep === 1 ? 33 : signupStep === 2 ? 67 : 100;

  useEffect(() => {
    if (!legalModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLegalModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [legalModal, setLegalModal]);

  const inputClass = (field: typeof errorField) =>
    `w-full px-4 py-2.5 rounded-xl border text-sm text-[#141519] focus:outline-none focus:bg-white transition-colors ${
      errorField === field
        ? 'border-[#DC2626] bg-[#FEF2F2]/60 focus:border-[#DC2626]'
        : 'border-[#E6E8EF] bg-[#F7F7FA] focus:border-[#141519]'
    }`;

  return (
    <div className="min-h-screen bg-[#F7F7FA] text-[#141519] flex flex-col">
      <header className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        <span className="text-lg font-display font-extrabold tracking-tight text-[#141519] whitespace-nowrap">
          Personapp
        </span>
        <span
          data-testid="auth-f0-badge"
          className="text-xs font-medium text-[#4B4F5C] bg-white px-2.5 sm:px-3 py-1 rounded-full border border-[#E6E8EF] flex items-center gap-1.5 min-w-0"
        >
          <Info className="w-3.5 h-3.5 text-[#5B3FD6] shrink-0" />
          <span className="hidden sm:inline whitespace-nowrap">
            Protótipo F0 · Dados demonstrativos
          </span>
          <span className="sm:hidden truncate">Protótipo F0</span>
        </span>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
          <section
            aria-label="Apresentação do Personapp"
            className="order-2 lg:order-1 lg:col-span-6 bg-[#D6F9A7] rounded-3xl p-5 sm:p-10 flex flex-col justify-between gap-8 border border-[#141519]/10"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#1E4610]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Jornada de cuidado contínuo · Protótipo demonstrativo (F0)</span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-[#141519] leading-[1.12] tracking-tight max-w-lg">
                Sua saúde mental conectada entre sessões.
              </h1>

              <p className="text-sm sm:text-base text-[#141519]/80 max-w-md leading-relaxed">
                Para pacientes, uma trilha leve e guiada com controle sobre o que compartilhar. Para psicólogos e psiquiatras, prontuário comportamental e gestão clínica em um só lugar.
              </p>
            </div>

            <div className="space-y-4">
              <div className="bg-white/90 rounded-3xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 sm:gap-2.5">
                    <MoodMascot mood="feliz" size={38} />
                    <MoodMascot mood="calmo" size={38} />
                    <MoodMascot mood="ansioso" size={38} />
                    <MoodMascot mood="cansado" size={38} />
                  </div>
                  <TherapeuticBuddy size={64} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3.5 rounded-2xl bg-[#EFECFF]">
                    <p className="text-xs font-display font-bold text-[#141519]">
                      Jornada do Paciente
                    </p>
                    <p className="text-[11px] text-[#2D205F] mt-0.5">
                      Humor diário, atividades e controle de privacidade
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FFF2E2]">
                    <p className="text-xs font-display font-bold text-[#141519]">
                      Espaço Clínico
                    </p>
                    <p className="text-[11px] text-[#5A320A] mt-0.5">
                      Prontuário, agenda, financeiro e teleconsulta
                    </p>
                  </div>
                </div>
              </div>

              <p
                data-testid="auth-f0-disclaimer"
                className="text-xs text-[#1E4610]/90 leading-relaxed flex items-start gap-2 px-1"
              >
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Ambiente de demonstração com estado salvo apenas no navegador. Não insira dados pessoais, financeiros ou clínicos reais.
                </span>
              </p>
            </div>
          </section>

          <section
            aria-label="Acesso à plataforma"
            className="order-1 lg:order-2 lg:col-span-6 bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-display font-bold text-[#141519]">
                    {resetMode
                      ? 'Recuperar acesso'
                      : authMode === 'login'
                        ? 'Entrar na sua conta'
                        : 'Criar nova conta'}
                  </h2>
                  <p className="text-xs text-[#646874] mt-0.5">
                    {resetMode
                      ? 'Informe seu e-mail para simular o envio do link de redefinição'
                      : authMode === 'login'
                        ? 'Informe suas credenciais demonstrativas e o perfil de teste'
                        : 'Configure seu acesso demonstrativo como Paciente ou Profissional'}
                  </p>
                </div>

                {!resetMode && (
                  <div
                    role="tablist"
                    aria-label="Modo de acesso"
                    className="flex items-center gap-1 p-1 bg-[#F7F7FA] rounded-full self-start"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authMode === 'login'}
                      data-testid="auth-tab-login"
                      onClick={() => switchMode('login')}
                      className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                        authMode === 'login'
                          ? 'bg-[#141519] text-white'
                          : 'text-[#646874] hover:text-[#141519]'
                      }`}
                    >
                      Entrar
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authMode === 'signup'}
                      data-testid="auth-tab-signup"
                      onClick={() => switchMode('signup')}
                      className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                        authMode === 'signup'
                          ? 'bg-[#141519] text-white'
                          : 'text-[#646874] hover:text-[#141519]'
                      }`}
                    >
                      Criar conta
                    </button>
                  </div>
                )}
              </div>

              {resetMode ? (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="auth-reset-email"
                      className="block text-xs font-medium text-[#141519] mb-1.5"
                    >
                      E-mail cadastrado
                    </label>
                    <input
                      id="auth-reset-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      aria-invalid={errorField === 'email'}
                      aria-describedby={errorField === 'email' ? 'auth-form-error' : undefined}
                      placeholder="seu.email@exemplo.com.br"
                      className={inputClass('email')}
                    />
                  </div>

                  {errorMsg && (
                    <p
                      id="auth-form-error"
                      role="alert"
                      className="text-xs font-medium text-[#DC2626]"
                    >
                      {errorMsg}
                    </p>
                  )}

                  {resetSentMessage && (
                    <div
                      role="status"
                      data-testid="auth-reset-status"
                      className="rounded-2xl bg-[#EFECFF] p-3.5 text-xs text-[#2D205F] leading-relaxed"
                    >
                      {resetSentMessage}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                    <button
                      type="submit"
                      data-testid="auth-reset-submit"
                      className="flex-1 py-3 px-6 rounded-full bg-[#141519] text-white text-sm font-medium hover:bg-[#2a2c34] transition-colors flex items-center justify-center gap-2"
                    >
                      <KeyRound className="w-4 h-4" />
                      <span>Solicitar redefinição</span>
                    </button>
                    <button
                      type="button"
                      data-testid="auth-reset-back"
                      onClick={closeResetMode}
                      className="py-3 px-5 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-[#141519] text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Voltar para Entrar</span>
                    </button>
                  </div>
                </form>
              ) : authMode === 'login' ? (
                <>
                  <div className="space-y-2">
                    <div
                      className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:gap-3"
                      role="group"
                      aria-label="Tipo de perfil"
                    >
                      <button
                        type="button"
                        onClick={() => setProfileType('paciente')}
                        aria-pressed={profileType === 'paciente'}
                        className={`p-3 sm:p-3.5 rounded-2xl text-left transition-all flex items-center gap-2.5 sm:gap-3 ${
                          profileType === 'paciente'
                            ? 'bg-[#EAFAD8] ring-2 ring-[#141519]'
                            : 'bg-[#F7F7FA] hover:bg-[#ECEEF4]'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shrink-0">
                          <User className="w-4 h-4 text-[#141519]" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-display font-bold text-xs text-[#141519]">Paciente</p>
                          <p className="text-[11px] text-[#646874] truncate">Trilha e cuidado</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setProfileType('profissional')}
                        aria-pressed={profileType === 'profissional'}
                        className={`p-3 sm:p-3.5 rounded-2xl text-left transition-all flex items-center gap-2.5 sm:gap-3 ${
                          profileType === 'profissional'
                            ? 'bg-[#EFECFF] ring-2 ring-[#141519]'
                            : 'bg-[#F7F7FA] hover:bg-[#ECEEF4]'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shrink-0">
                          <Stethoscope className="w-4 h-4 text-[#141519]" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-display font-bold text-xs text-[#141519]">
                            Profissional
                          </p>
                          <p className="text-[11px] text-[#646874] truncate">
                            Psicólogo / Psiquiatra
                          </p>
                        </div>
                      </button>
                    </div>
                    <p className="text-[11px] text-[#646874]">
                      No protótipo F0, a escolha acima seleciona o papel da demonstração. Em produção, o perfil é identificado automaticamente pela conta.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="auth-email"
                          className="block text-xs font-medium text-[#141519] mb-1.5"
                        >
                          E-mail
                        </label>
                        <input
                          id="auth-email"
                          type="email"
                          autoComplete="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          aria-invalid={errorField === 'email'}
                          aria-describedby={errorField === 'email' ? 'auth-form-error' : undefined}
                          placeholder={
                            profileType === 'paciente'
                              ? 'ana@personapp.com.br'
                              : 'camila@personapp.com.br'
                          }
                          className={inputClass('email')}
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label
                            htmlFor="auth-password"
                            className="block text-xs font-medium text-[#141519]"
                          >
                            Senha
                          </label>
                          <button
                            type="button"
                            data-testid="auth-forgot-password-btn"
                            onClick={openResetMode}
                            className="text-[11px] font-medium text-[#5B3FD6] hover:underline whitespace-nowrap"
                          >
                            Esqueci minha senha
                          </button>
                        </div>
                        <div className="relative">
                          <input
                            id="auth-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            aria-invalid={errorField === 'password'}
                            aria-describedby={
                              errorField === 'password' ? 'auth-form-error' : undefined
                            }
                            placeholder="Mínimo 4 caracteres"
                            className={`${inputClass('password')} pr-10`}
                          />
                          <button
                            type="button"
                            data-testid="auth-toggle-password"
                            onClick={toggleShowPassword}
                            aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                            aria-pressed={showPassword}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-[#646874] hover:text-[#141519] flex items-center justify-center transition-colors"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {errorMsg && (
                      <p
                        id="auth-form-error"
                        role="alert"
                        className="text-xs font-medium text-[#DC2626]"
                      >
                        {errorMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      data-testid="auth-submit-btn"
                      className="w-full py-3 px-6 rounded-full bg-[#141519] text-white text-sm font-medium hover:bg-[#2a2c34] transition-colors flex items-center justify-center gap-2"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Entrar no Personapp</span>
                    </button>
                  </form>

                  <div className="space-y-3">
                    <div className="relative flex items-center" aria-hidden="true">
                      <div className="flex-1 border-t border-[#ECEEF4]" />
                      <span className="px-3 text-[11px] font-medium text-[#646874]">
                        ou entre com
                      </span>
                      <div className="flex-1 border-t border-[#ECEEF4]" />
                    </div>

                    <div
                      className="grid grid-cols-1 min-[440px]:grid-cols-2 gap-2.5"
                      role="group"
                      aria-label="Acesso social demonstrativo"
                    >
                      <button
                        type="button"
                        data-testid="auth-social-google-btn"
                        onClick={() => handleSocialLogin('google')}
                        className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl border border-[#E6E8EF] bg-white hover:bg-[#F7F7FA] hover:border-[#141519] text-[#141519] text-xs font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        <GoogleBrandIcon />
                        <span>Continuar com Google</span>
                      </button>
                      <button
                        type="button"
                        data-testid="auth-social-apple-btn"
                        onClick={() => handleSocialLogin('apple')}
                        className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl border border-[#E6E8EF] bg-white hover:bg-[#F7F7FA] hover:border-[#141519] text-[#141519] text-xs font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        <AppleBrandIcon />
                        <span>Continuar com Apple</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-[#646874] text-center">
                      Acesso social simulado (F0) · para contas vinculadas ao Google ou Apple
                    </p>
                  </div>
                </>
              ) : (
                <div className="space-y-5">
                  <div
                    data-testid="signup-progress"
                    className="space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#141519]">
                        Etapa {signupStep} de 3 ·{' '}
                        <span className="font-normal text-[#4B4F5C]">{currentStepMeta.title}</span>
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#5B3FD6] tabular-nums shrink-0">
                        {progressPercent}%
                      </span>
                    </div>

                    <div
                      role="progressbar"
                      aria-label="Progresso do cadastro"
                      aria-valuenow={signupStep}
                      aria-valuemin={1}
                      aria-valuemax={3}
                      aria-valuetext={`Etapa ${signupStep} de 3: ${currentStepMeta.title}`}
                      className="grid grid-cols-3 gap-2"
                    >
                      {signupStepsMeta.map((item) => {
                        const isCompleted = item.step < signupStep;
                        const isCurrent = item.step === signupStep;
                        return (
                          <div key={item.step} className="space-y-1.5">
                            <div
                              className={`h-1.5 rounded-full transition-colors ${
                                isCompleted
                                  ? 'bg-[#141519]'
                                  : isCurrent
                                    ? 'bg-[#5B3FD6]'
                                    : 'bg-[#ECEEF4]'
                              }`}
                            />
                            {isCompleted ? (
                              <button
                                type="button"
                                onClick={() => goToSignupStep(item.step)}
                                className="text-[11px] font-medium text-[#141519] hover:text-[#5B3FD6] transition-colors inline-flex items-center gap-1"
                              >
                                <Check className="w-3 h-3 text-[#1E4610] shrink-0" />
                                <span className="truncate">{item.shortLabel}</span>
                              </button>
                            ) : (
                              <span
                                className={`block text-[11px] truncate ${
                                  isCurrent
                                    ? 'font-semibold text-[#141519]'
                                    : 'font-normal text-[#8B8F9C]'
                                }`}
                              >
                                {item.step}. {item.shortLabel}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    {signupStep === 1 && (
                      <div className="space-y-4" data-testid="signup-step-1">
                        <div
                          className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:gap-3"
                          role="group"
                          aria-label="Tipo de perfil"
                        >
                          <button
                            type="button"
                            onClick={() => setProfileType('paciente')}
                            aria-pressed={profileType === 'paciente'}
                            className={`p-3 sm:p-3.5 rounded-2xl text-left transition-all flex items-center gap-2.5 sm:gap-3 ${
                              profileType === 'paciente'
                                ? 'bg-[#EAFAD8] ring-2 ring-[#141519]'
                                : 'bg-[#F7F7FA] hover:bg-[#ECEEF4]'
                            }`}
                          >
                            <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shrink-0">
                              <User className="w-4 h-4 text-[#141519]" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-display font-bold text-xs text-[#141519]">
                                Paciente
                              </p>
                              <p className="text-[11px] text-[#646874] truncate">
                                Trilha e cuidado
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setProfileType('profissional')}
                            aria-pressed={profileType === 'profissional'}
                            className={`p-3 sm:p-3.5 rounded-2xl text-left transition-all flex items-center gap-2.5 sm:gap-3 ${
                              profileType === 'profissional'
                                ? 'bg-[#EFECFF] ring-2 ring-[#141519]'
                                : 'bg-[#F7F7FA] hover:bg-[#ECEEF4]'
                            }`}
                          >
                            <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shrink-0">
                              <Stethoscope className="w-4 h-4 text-[#141519]" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-display font-bold text-xs text-[#141519]">
                                Profissional
                              </p>
                              <p className="text-[11px] text-[#646874] truncate">
                                Psicólogo / Psiquiatra
                              </p>
                            </div>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor="auth-name"
                              className="block text-xs font-medium text-[#141519] mb-1.5"
                            >
                              {profileType === 'paciente'
                                ? 'Seu nome'
                                : 'Nome completo profissional'}
                            </label>
                            <input
                              id="auth-name"
                              type="text"
                              autoComplete="name"
                              required
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              aria-invalid={errorField === 'name'}
                              aria-describedby={
                                errorField === 'name' ? 'auth-form-error' : undefined
                              }
                              placeholder={
                                profileType === 'paciente'
                                  ? 'Ex: Mariana Silva'
                                  : 'Ex: Dra. Beatriz Nogueira'
                              }
                              className={inputClass('name')}
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="auth-email"
                              className="block text-xs font-medium text-[#141519] mb-1.5"
                            >
                              E-mail
                            </label>
                            <input
                              id="auth-email"
                              type="email"
                              autoComplete="email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              aria-invalid={errorField === 'email'}
                              aria-describedby={
                                errorField === 'email' ? 'auth-form-error' : undefined
                              }
                              placeholder={
                                profileType === 'paciente'
                                  ? 'ana@personapp.com.br'
                                  : 'camila@personapp.com.br'
                              }
                              className={inputClass('email')}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {signupStep === 2 && (
                      <div className="space-y-4" data-testid="signup-step-2">
                        {socialProvider && (
                          <div className="rounded-2xl bg-[#F7F7FA] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="text-[#4B4F5C]">
                              Conta social simulada ({SOCIAL_PROVIDER_LABEL[socialProvider]} · F0):{' '}
                              <strong className="text-[#141519]">{name}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={clearSocialProvider}
                              className="text-[11px] font-semibold text-[#5B3FD6] hover:underline whitespace-nowrap"
                            >
                              Usar e-mail
                            </button>
                          </div>
                        )}

                        {profileType === 'paciente' ? (
                          <div className="space-y-2.5">
                            <div>
                              <span className="block text-xs font-medium text-[#141519]">
                                Escolha seus focos iniciais
                              </span>
                              <p className="text-[11px] text-[#646874] mt-0.5">
                                Usamos isso para organizar sua trilha inicial. Você pode mudar a qualquer momento.
                              </p>
                            </div>
                            <div
                              className="flex flex-wrap gap-2"
                              role="group"
                              aria-label="Focos iniciais"
                            >
                              {PATIENT_GOALS.map((goal) => {
                                const selected = selectedGoals.includes(goal);
                                return (
                                  <button
                                    key={goal}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => toggleGoal(goal)}
                                    className={`px-3.5 py-2 rounded-full text-xs font-medium transition-colors flex items-center gap-1.5 ${
                                      selected
                                        ? 'bg-[#141519] text-white'
                                        : 'bg-[#F2F3F7] text-[#141519] hover:bg-[#E6E8EF]'
                                    }`}
                                  >
                                    {selected && <Check className="w-3.5 h-3.5" />}
                                    <span>{goal}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label
                                  htmlFor="auth-pro-role"
                                  className="block text-xs font-medium text-[#141519] mb-1.5"
                                >
                                  Categoria clínica
                                </label>
                                <select
                                  id="auth-pro-role"
                                  value={professionalRole}
                                  onChange={(e) =>
                                    setProfessionalRole(
                                      e.target.value as 'Psicólogo(a)' | 'Psiquiatra',
                                    )
                                  }
                                  className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EF] bg-[#F7F7FA] text-sm text-[#141519] focus:outline-none focus:bg-white focus:border-[#141519] transition-colors"
                                >
                                  <option value="Psicólogo(a)">Psicólogo(a)</option>
                                  <option value="Psiquiatra">Psiquiatra</option>
                                </select>
                              </div>
                              <div>
                                <label
                                  htmlFor="auth-registry"
                                  className="block text-xs font-medium text-[#141519] mb-1.5"
                                >
                                  Registro (CRP ou CRM)
                                </label>
                                <input
                                  id="auth-registry"
                                  type="text"
                                  required
                                  value={registryCode}
                                  onChange={(e) => setRegistryCode(e.target.value)}
                                  aria-invalid={errorField === 'registryCode'}
                                  aria-describedby={
                                    errorField === 'registryCode'
                                      ? 'auth-form-error'
                                      : 'auth-registry-help'
                                  }
                                  placeholder="Ex: CRP 06/148290"
                                  className={`${inputClass('registryCode')} font-mono`}
                                />
                              </div>
                            </div>
                            <p id="auth-registry-help" className="text-[11px] text-[#646874]">
                              Em operação real, o registro CRP/CRM entra com status{' '}
                              <strong>em análise</strong> até conferência formal das credenciais.
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {signupStep === 3 && (
                      <div className="space-y-4" data-testid="signup-step-3">
                        {socialProvider ? (
                          <div
                            data-testid="signup-social-summary"
                            className="rounded-2xl bg-[#F7F7FA] p-4 space-y-1.5 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-[#141519] inline-flex items-center gap-2">
                                {socialProvider === 'google' ? (
                                  <GoogleBrandIcon />
                                ) : (
                                  <AppleBrandIcon />
                                )}
                                <span>
                                  Acesso social demonstrativo ({SOCIAL_PROVIDER_LABEL[socialProvider]})
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={clearSocialProvider}
                                className="text-[11px] font-semibold text-[#5B3FD6] hover:underline"
                              >
                                Trocar método
                              </button>
                            </div>
                            <p className="text-[#4B4F5C]">
                              {name} · <span className="font-mono text-[11px]">{email}</span>
                            </p>
                            <p className="text-[11px] text-[#646874]">
                              Sem necessidade de criar senha nesta simulação F0. Falta apenas confirmar os termos abaixo.
                            </p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label
                                htmlFor="auth-password"
                                className="block text-xs font-medium text-[#141519] mb-1.5"
                              >
                                Criar senha
                              </label>
                              <div className="relative">
                                <input
                                  id="auth-password"
                                  type={showPassword ? 'text' : 'password'}
                                  autoComplete="new-password"
                                  required
                                  value={password}
                                  onChange={(e) => setPassword(e.target.value)}
                                  aria-invalid={errorField === 'password'}
                                  aria-describedby={
                                    errorField === 'password' ? 'auth-form-error' : undefined
                                  }
                                  placeholder="Mínimo 4 caracteres"
                                  className={`${inputClass('password')} pr-10`}
                                />
                                <button
                                  type="button"
                                  data-testid="auth-toggle-password"
                                  onClick={toggleShowPassword}
                                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                                  aria-pressed={showPassword}
                                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-[#646874] hover:text-[#141519] flex items-center justify-center transition-colors"
                                >
                                  {showPassword ? (
                                    <EyeOff className="w-4 h-4" />
                                  ) : (
                                    <Eye className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
                            </div>

                            <div>
                              <label
                                htmlFor="auth-confirm-password"
                                className="block text-xs font-medium text-[#141519] mb-1.5"
                              >
                                Confirmar senha
                              </label>
                              <div className="relative">
                                <input
                                  id="auth-confirm-password"
                                  type={showConfirmPassword ? 'text' : 'password'}
                                  autoComplete="new-password"
                                  required
                                  value={confirmPassword}
                                  onChange={(e) => setConfirmPassword(e.target.value)}
                                  aria-invalid={errorField === 'confirmPassword'}
                                  aria-describedby={
                                    errorField === 'confirmPassword'
                                      ? 'auth-form-error'
                                      : undefined
                                  }
                                  placeholder="Repita a senha"
                                  className={`${inputClass('confirmPassword')} pr-10`}
                                />
                                <button
                                  type="button"
                                  data-testid="auth-toggle-confirm-password"
                                  onClick={toggleShowConfirmPassword}
                                  aria-label={
                                    showConfirmPassword
                                      ? 'Ocultar confirmação de senha'
                                      : 'Mostrar confirmação de senha'
                                  }
                                  aria-pressed={showConfirmPassword}
                                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-[#646874] hover:text-[#141519] flex items-center justify-center transition-colors"
                                >
                                  {showConfirmPassword ? (
                                    <EyeOff className="w-4 h-4" />
                                  ) : (
                                    <Eye className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        <div
                          className={`rounded-2xl p-3 text-xs transition-colors ${
                            errorField === 'privacyAccepted'
                              ? 'bg-[#FEF2F2] text-[#991B1B]'
                              : 'bg-[#F7F7FA] text-[#4B4F5C]'
                          }`}
                        >
                          <label className="flex items-start gap-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              data-testid="auth-privacy-checkbox"
                              checked={privacyAccepted}
                              onChange={(e) => setPrivacyAccepted(e.target.checked)}
                              aria-invalid={errorField === 'privacyAccepted'}
                              aria-describedby={
                                errorField === 'privacyAccepted' ? 'auth-form-error' : undefined
                              }
                              className="mt-0.5 accent-[#141519] shrink-0"
                            />
                            <span className="leading-relaxed">
                              Li e concordo com os{' '}
                              <button
                                type="button"
                                data-testid="auth-open-terms-btn"
                                onClick={() => setLegalModal('terms')}
                                className="font-semibold text-[#141519] underline hover:text-[#5B3FD6]"
                              >
                                Termos de Uso
                              </button>{' '}
                              e a{' '}
                              <button
                                type="button"
                                data-testid="auth-open-privacy-btn"
                                onClick={() => setLegalModal('privacy')}
                                className="font-semibold text-[#141519] underline hover:text-[#5B3FD6]"
                              >
                                Política de Privacidade (LGPD)
                              </button>{' '}
                              do ambiente demonstrativo F0.
                            </span>
                          </label>
                        </div>
                      </div>
                    )}

                    {errorMsg && (
                      <p
                        id="auth-form-error"
                        role="alert"
                        className="text-xs font-medium text-[#DC2626]"
                      >
                        {errorMsg}
                      </p>
                    )}

                    <div className="flex items-center gap-2.5 pt-1">
                      {signupStep > 1 && (
                        <button
                          type="button"
                          data-testid="signup-prev-btn"
                          onClick={goToPreviousSignupStep}
                          className="py-3 px-4 sm:px-5 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-[#141519] text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Voltar</span>
                        </button>
                      )}

                      {signupStep < 3 ? (
                        <button
                          key="signup-next-btn"
                          type="button"
                          data-testid="signup-next-btn"
                          onClick={goToNextSignupStep}
                          className="flex-1 py-3 px-6 rounded-full bg-[#141519] text-white text-sm font-medium hover:bg-[#2a2c34] transition-colors flex items-center justify-center gap-2"
                        >
                          <span>Continuar</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          key="signup-submit-btn"
                          type="submit"
                          data-testid="auth-submit-btn"
                          className="flex-1 py-3 px-6 rounded-full bg-[#141519] text-white text-sm font-medium hover:bg-[#2a2c34] transition-colors flex items-center justify-center gap-2"
                        >
                          <LogIn className="w-4 h-4" />
                          <span>Concluir Cadastro e Entrar</span>
                        </button>
                      )}
                    </div>
                  </form>

                  {signupStep === 1 && (
                    <div className="space-y-3">
                      <div className="relative flex items-center" aria-hidden="true">
                        <div className="flex-1 border-t border-[#ECEEF4]" />
                        <span className="px-3 text-[11px] font-medium text-[#646874]">
                          ou crie com
                        </span>
                        <div className="flex-1 border-t border-[#ECEEF4]" />
                      </div>

                      <div
                        className="grid grid-cols-1 min-[440px]:grid-cols-2 gap-2.5"
                        role="group"
                        aria-label="Criar conta com acesso social demonstrativo"
                      >
                        <button
                          type="button"
                          data-testid="signup-social-google-btn"
                          onClick={() => startSocialSignup('google')}
                          className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl border border-[#E6E8EF] bg-white hover:bg-[#F7F7FA] hover:border-[#141519] text-[#141519] text-xs font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                        >
                          <GoogleBrandIcon />
                          <span>Continuar com Google</span>
                        </button>
                        <button
                          type="button"
                          data-testid="signup-social-apple-btn"
                          onClick={() => startSocialSignup('apple')}
                          className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl border border-[#E6E8EF] bg-white hover:bg-[#F7F7FA] hover:border-[#141519] text-[#141519] text-xs font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                        >
                          <AppleBrandIcon />
                          <span>Continuar com Apple</span>
                        </button>
                      </div>
                      <p className="text-[11px] text-[#646874] text-center">
                        Simulação F0 · pré-preenche dados fictícios e avança para a etapa 2
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="pt-5 border-t border-[#F0F1F6] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#646874]">
                  Modo Demonstração (F0) · Perfis fictícios
                </p>
                <span className="text-[11px] text-[#646874]">Acesso em 1 clique</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => quickLoginAs('paciente')}
                  className="p-3 rounded-2xl bg-[#F7F7FA] hover:bg-[#EAFAD8] transition-colors flex items-center justify-between gap-2 text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src={patientPreview.avatarUrl}
                      name={patientPreview.name}
                      sizeClass="w-9 h-9"
                    />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-xs text-[#141519] truncate">
                        {patientPreview.name}
                      </p>
                      <p className="text-[11px] text-[#646874]">Entrar como Paciente</p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#141519] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => quickLoginAs('profissional')}
                  className="p-3 rounded-2xl bg-[#F7F7FA] hover:bg-[#EFECFF] transition-colors flex items-center justify-between gap-2 text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src="/src/assets/images/avatar_psychologist_camila_1796389609708.jpg"
                      name={activeProfessionalName}
                      sizeClass="w-9 h-9"
                    />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-xs text-[#141519] truncate">
                        {activeProfessionalName}
                      </p>
                      <p className="text-[11px] text-[#646874]">Entrar como Profissional</p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#141519] shrink-0" />
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>

      {legalModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-legal-modal-title"
          data-testid="auth-legal-modal"
          className="fixed inset-0 z-50 bg-[#141519]/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5B3FD6]">
                  Transparência · Protótipo F0
                </p>
                <h3
                  id="auth-legal-modal-title"
                  className="font-display font-bold text-lg text-[#141519] mt-0.5"
                >
                  {legalModal === 'privacy'
                    ? 'Política de Privacidade e LGPD'
                    : 'Termos de Uso do Protótipo Demonstrativo'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Fechar janela"
                className="w-8 h-8 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] flex items-center justify-center text-[#141519] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {legalModal === 'privacy' ? (
              <div className="space-y-3 text-xs text-[#4B4F5C] leading-relaxed">
                <p>
                  <strong className="text-[#141519]">1. Escopo desta fase (F0):</strong> esta interface é um protótipo demonstrativo. Os dados simulados permanecem apenas no armazenamento local do seu navegador (<code className="font-mono">localStorage</code>) e não são enviados a um servidor clínico real.
                </p>
                <p>
                  <strong className="text-[#141519]">2. Não informe dados sensíveis reais:</strong> não registre informações pessoais verdadeiras, dados bancários ou relatos clínicos reais neste ambiente de demonstração.
                </p>
                <p>
                  <strong className="text-[#141519]">3. Princípios previstos para operação (LGPD):</strong> consentimento explícito por finalidade, controle granular de compartilhamento de diário e atividades pelo paciente e possibilidade de revogação de vínculo a qualquer momento.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-[#4B4F5C] leading-relaxed">
                <p>
                  <strong className="text-[#141519]">1. Natureza demonstrativa:</strong> o Personapp em fase F0 destina-se à avaliação de fluxos de navegação, acompanhamento entre sessões e gestão clínica com perfis fictícios.
                </p>
                <p>
                  <strong className="text-[#141519]">2. Limites assistenciais:</strong> esta demonstração não presta atendimento médico ou psicológico real, não realiza cobranças bancárias e não substitui canais de emergência (em crise, procure o CVV — 188 ou o SAMU — 192).
                </p>
                <p>
                  <strong className="text-[#141519]">3. Credenciais profissionais:</strong> no ambiente produtivo, cadastros com CRP ou CRM passam por verificação formal antes de liberar recursos clínicos.
                </p>
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-semibold text-[#141519] transition-colors"
              >
                Fechar
              </button>
              {authMode === 'signup' && (
                <button
                  type="button"
                  data-testid="auth-legal-accept-btn"
                  onClick={() => {
                    setPrivacyAccepted(true);
                    setLegalModal(null);
                  }}
                  className="px-4 py-2 rounded-full bg-[#141519] hover:bg-[#2a2c34] text-xs font-semibold text-white transition-colors"
                >
                  Li e concordo
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
