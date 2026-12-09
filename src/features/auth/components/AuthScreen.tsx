import React from 'react';
import { ArrowRight, Check, Lock, ShieldCheck, Stethoscope, User } from 'lucide-react';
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

export function AuthScreen() {
  const {
    patientPreview,
    activeProfessionalName,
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
    quickLoginAs,
  } = useAuthForm();

  return (
    <div className="min-h-screen bg-[#F7F7FA] text-[#141519] flex flex-col">
      <header className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <span className="text-lg font-display font-extrabold tracking-tight text-[#141519] whitespace-nowrap">
          Personapp
        </span>
        <span className="text-xs font-medium text-[#646874] flex items-center gap-1.5 whitespace-nowrap">
          <Lock className="w-3.5 h-3.5 text-[#141519]" />
          <span>Protótipo demonstrativo</span>
        </span>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
          <section
            aria-label="Apresentação do Personapp"
            className="order-2 lg:order-1 lg:col-span-6 bg-[#D6F9A7] rounded-3xl p-6 sm:p-10 flex flex-col justify-between gap-8 border border-[#141519]/10"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#1E4610]">
                <ShieldCheck className="w-4 h-4" />
                <span>Prévia de experiências para pacientes e profissionais</span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-[#141519] leading-[1.12] tracking-tight max-w-lg">
                Sua saúde mental conectada entre sessões.
              </h1>

              <p className="text-sm sm:text-base text-[#141519]/80 max-w-md leading-relaxed">
                Explore uma trilha gamificada para pacientes e um ambiente de gestão profissional, com dados fictícios e recursos ainda em validação.
              </p>
            </div>

            <div className="bg-white/85 rounded-3xl p-5 border border-[#141519]/10 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <MoodMascot mood="feliz" size={38} />
                  <MoodMascot mood="calmo" size={38} />
                  <MoodMascot mood="ansioso" size={38} />
                  <MoodMascot mood="cansado" size={38} />
                </div>
                <TherapeuticBuddy size={68} />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-2xl bg-[#EFECFF]">
                  <p className="text-xs font-display font-bold text-[#141519]">
                    Jornada do Paciente
                  </p>
                  <p className="text-[11px] text-[#2D205F] mt-0.5">
                    Humor diário, metas e sigilo sob sua escolha
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FFF2E2]">
                  <p className="text-xs font-display font-bold text-[#141519]">
                    Espaço Clínico
                  </p>
                  <p className="text-[11px] text-[#5A320A] mt-0.5">
                    Prévias de prontuário, agenda e financeiro
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section
            aria-label="Acesso à plataforma"
            className="order-1 lg:order-2 lg:col-span-6 bg-white rounded-3xl border border-[#E6E8EF] p-6 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-display font-bold text-[#141519]">
                    {authMode === 'login' ? 'Acessar demonstração' : 'Criar perfil de exemplo'}
                  </h2>
                  <p className="text-xs text-[#646874] mt-0.5">
                    {authMode === 'login'
                      ? 'Selecione um papel e informe dados de exemplo; não há autenticação real'
                      : 'Configure um perfil fictício de Paciente ou Profissional'}
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#F7F7FA] border border-[#E6E8EF] rounded-full self-start">
                  <button
                    type="button"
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
              </div>

              <div className="grid grid-cols-2 gap-3" role="group" aria-label="Tipo de perfil">
                <button
                  type="button"
                  onClick={() => setProfileType('paciente')}
                  aria-pressed={profileType === 'paciente'}
                  className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                    profileType === 'paciente'
                      ? 'bg-[#EAFAD8] border-[#141519] ring-1 ring-[#141519]'
                      : 'bg-[#F7F7FA] border-[#E6E8EF] hover:border-[#141519]/30'
                  }`}
                >
                  <div className="w-9 h-9 rounded-xl bg-white border border-[#E6E8EF] flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 text-[#141519]" />
                  </div>
                  <div>
                    <p className="font-display font-bold text-xs text-[#141519]">Paciente</p>
                    <p className="text-[11px] text-[#646874]">Trilha e cuidado</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setProfileType('profissional')}
                  aria-pressed={profileType === 'profissional'}
                  className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                    profileType === 'profissional'
                      ? 'bg-[#EFECFF] border-[#141519] ring-1 ring-[#141519]'
                      : 'bg-[#F7F7FA] border-[#E6E8EF] hover:border-[#141519]/30'
                  }`}
                >
                  <div className="w-9 h-9 rounded-xl bg-white border border-[#E6E8EF] flex items-center justify-center shrink-0">
                    <Stethoscope className="w-4 h-4 text-[#141519]" />
                  </div>
                  <div>
                    <p className="font-display font-bold text-xs text-[#141519]">Profissional</p>
                    <p className="text-[11px] text-[#646874]">Psicólogo / Psiquiatra</p>
                  </div>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {authMode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-medium text-[#141519] mb-1.5"
                    >
                      {profileType === 'paciente' ? 'Seu nome' : 'Nome completo profissional'}
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={
                        profileType === 'paciente'
                          ? 'Ex: Mariana Silva'
                          : 'Ex: Dra. Beatriz Nogueira'
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EF] bg-[#F7F7FA] text-sm text-[#141519] focus:outline-none focus:bg-white focus:border-[#141519]"
                    />
                  </div>
                )}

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
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={
                        profileType === 'paciente'
                          ? 'ana@personapp.com.br'
                          : 'camila@personapp.com.br'
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EF] bg-[#F7F7FA] text-sm text-[#141519] focus:outline-none focus:bg-white focus:border-[#141519]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-medium text-[#141519] mb-1.5"
                    >
                      Senha
                    </label>
                    <input
                      id="auth-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EF] bg-[#F7F7FA] text-sm text-[#141519] focus:outline-none focus:bg-white focus:border-[#141519]"
                    />
                  </div>
                </div>

                {authMode === 'signup' && profileType === 'paciente' && (
                  <div>
                    <span className="block text-xs font-medium text-[#141519] mb-2">
                      Escolha seus focos iniciais
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {PATIENT_GOALS.map((goal) => {
                        const selected = selectedGoals.includes(goal);
                        return (
                          <button
                            key={goal}
                            type="button"
                            onClick={() => toggleGoal(goal)}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center gap-1 ${
                              selected
                                ? 'bg-[#141519] text-white'
                                : 'bg-[#F2F3F7] text-[#141519] hover:bg-[#E6E8EF]'
                            }`}
                          >
                            {selected && <Check className="w-3 h-3" />}
                            <span>{goal}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {authMode === 'signup' && profileType === 'profissional' && (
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
                          setProfessionalRole(e.target.value as 'Psicólogo(a)' | 'Psiquiatra')
                        }
                        className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EF] bg-[#F7F7FA] text-sm text-[#141519]"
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
                        value={registryCode}
                        onChange={(e) => setRegistryCode(e.target.value)}
                        placeholder="Ex: CRP 06/148290"
                        className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EF] bg-[#F7F7FA] text-sm font-mono text-[#141519]"
                      />
                    </div>
                  </div>
                )}

                {authMode === 'signup' && (
                  <label className="flex items-start gap-2.5 text-xs text-[#646874] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={privacyAccepted}
                      onChange={(e) => setPrivacyAccepted(e.target.checked)}
                      className="mt-0.5 accent-[#141519]"
                    />
                    <span>
                      Estou ciente de que esta é uma demonstração que armazena dados no navegador e não informarei dados pessoais ou clínicos reais.
                    </span>
                  </label>
                )}

                {errorMsg && (
                  <p role="alert" className="text-xs font-medium text-[#DC2626]">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-3 px-6 rounded-full bg-[#141519] text-white text-sm font-medium hover:bg-[#2a2c34] transition-colors flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {authMode === 'login' ? 'Explorar como perfil de exemplo' : 'Criar perfil demonstrativo'}
                  </span>
                </button>
              </form>
            </div>

            <div className="pt-5 border-t border-[#E6E8EF] space-y-3">
              <p className="text-xs font-medium text-[#646874]">
                Acesso rápido ao protótipo com dados demonstrativos:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => quickLoginAs('paciente')}
                  className="p-3 rounded-2xl bg-[#F7F7FA] border border-[#E6E8EF] hover:border-[#141519] hover:bg-white transition-all flex items-center justify-between gap-2 text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar src={patientPreview.avatarUrl} name={patientPreview.name} sizeClass="w-9 h-9" />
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
                  className="p-3 rounded-2xl bg-[#F7F7FA] border border-[#E6E8EF] hover:border-[#141519] hover:bg-white transition-all flex items-center justify-between gap-2 text-left"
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
    </div>
  );
}
