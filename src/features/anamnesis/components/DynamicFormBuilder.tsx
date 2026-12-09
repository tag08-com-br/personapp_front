import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import type { AnamnesisAnswer, AnamnesisQuestion } from '@/src/entities';
import { anamnesisService } from '../services/anamnesisService';

type AnswerValue = string | string[] | number | boolean | undefined;

function buildDraftStorageKey(draftKey: string): string {
  return `personapp_anamnesis_draft_${draftKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64)}`;
}

function readSavedDraft(storageKey: string): Record<string, AnswerValue> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, AnswerValue>) : {};
  } catch {
    return {};
  }
}

export function DynamicFormBuilder({
  title,
  subtitle,
  questions,
  draftKey,
  submitLabel = 'Salvar respostas',
  secondaryLabel,
  onSecondaryAction,
  xpReward,
  onSubmit,
}: {
  title: string;
  subtitle?: string;
  questions: AnamnesisQuestion[];
  draftKey?: string;
  submitLabel?: string;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
  xpReward?: number;
  onSubmit: (answers: AnamnesisAnswer[]) => void;
}) {
  const storageKey = useMemo(() => buildDraftStorageKey(draftKey ?? title), [draftKey, title]);
  const [values, setValues] = useState<Record<string, AnswerValue>>(() =>
    readSavedDraft(storageKey),
  );
  const [currentStep, setCurrentStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastSavedLabel, setLastSavedLabel] = useState<string>('Rascunho automático ativo');

  // Re-hydrate if form changes
  useEffect(() => {
    setValues(readSavedDraft(storageKey));
    setCurrentStep(0);
    setErrorMsg('');
  }, [storageKey]);

  // Continuous auto-save on every change
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(values));
      const hasAnyAnswer = Object.keys(values).length > 0;
      if (hasAnyAnswer) {
        const nowTime = new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
        });
        setLastSavedLabel(`Salvo automaticamente às ${nowTime}`);
      }
    } catch {
      // ignore quota errors
    }
  }, [storageKey, values]);

  const safeStep = Math.min(currentStep, Math.max(0, questions.length - 1));
  const currentQuestion = questions[safeStep];
  const isFirstStep = safeStep === 0;
  const isLastStep = safeStep >= questions.length - 1;

  const progressPct =
    questions.length > 0 ? Math.round(((safeStep + 1) / questions.length) * 100) : 0;

  const setSingleValue = (questionId: string, val: AnswerValue) => {
    setValues((prev) => ({ ...prev, [questionId]: val }));
    if (errorMsg) setErrorMsg('');
  };

  const toggleMultiOption = (questionId: string, option: string) => {
    setValues((prev) => {
      const current = Array.isArray(prev[questionId]) ? (prev[questionId] as string[]) : [];
      const exists = current.includes(option);
      const next = exists ? current.filter((o) => o !== option) : [...current, option];
      return { ...prev, [questionId]: next };
    });
    if (errorMsg) setErrorMsg('');
  };

  const isQuestionAnswered = (q: AnamnesisQuestion): boolean => {
    const val = values[q.id];
    if (val === undefined || val === null) return false;
    if (typeof val === 'string') return val.trim().length > 0;
    if (Array.isArray(val)) return val.length > 0;
    return true;
  };

  const handleNext = () => {
    if (!currentQuestion) return;
    if (currentQuestion.required && !isQuestionAnswered(currentQuestion)) {
      setErrorMsg('Responda esta etapa antes de avançar.');
      return;
    }
    setErrorMsg('');
    setCurrentStep((prev) => Math.min(questions.length - 1, prev + 1));
  };

  const handleBack = () => {
    setErrorMsg('');
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = anamnesisService.validateAnswers(questions, values);
    if (!validation.valid) {
      setErrorMsg(validation.error ?? 'Complete as perguntas obrigatórias.');
      const firstMissingIdx = questions.findIndex(
        (q) => q.required && !isQuestionAnswered(q),
      );
      if (firstMissingIdx >= 0) {
        setCurrentStep(firstMissingIdx);
      }
      return;
    }

    const formattedAnswers: AnamnesisAnswer[] = questions
      .filter((q) => isQuestionAnswered(q))
      .map((q) => ({
        questionId: q.id,
        questionPrompt: q.prompt,
        value: values[q.id] as string | string[] | number | boolean,
      }));

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // ignore
      }
    }

    onSubmit(formattedAnswers);
  };

  if (!currentQuestion) {
    return null;
  }

  const val = values[currentQuestion.id];

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6" data-testid="guided-anamnesis-wizard">
      {/* Header + Top Step Progress Bar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-[#141519]">{title}</h2>
            {subtitle && <p className="text-xs sm:text-sm text-[#646874] mt-0.5">{subtitle}</p>}
          </div>
          {xpReward && (
            <span className="text-xs font-mono font-semibold text-[#1E4610] bg-[#EAFAD8] px-3 py-1 rounded-full self-start sm:self-center inline-flex items-center gap-1 whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5" />
              <span>+{xpReward} XP</span>
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#646874]">
            <span
              data-testid="anamnesis-step-indicator"
              className="font-mono tabular-nums text-[#141519] font-semibold"
            >
              Pergunta {safeStep + 1} de {questions.length} ({progressPct}%)
            </span>
            <span
              data-testid="anamnesis-autosave-status"
              className="inline-flex items-center gap-1 text-[11px] text-[#1E4610] font-medium"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{lastSavedLabel}</span>
            </span>
          </div>
          <div
            className="h-2.5 w-full rounded-full bg-[#F2F3F7] overflow-hidden"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-[#141519] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Single Question Focus Surface (Borderless soft surface — zero nested borders) */}
      <div
        key={currentQuestion.id}
        data-testid={`anamnesis-question-step-${safeStep}`}
        className="p-6 sm:p-7 rounded-3xl bg-[#F7F7FA] space-y-5 min-h-[240px] flex flex-col justify-center"
      >
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5B3FD6]">
            Etapa {String(safeStep + 1).padStart(2, '0')}
            {currentQuestion.required ? ' · Obrigatória' : ' · Opcional'}
          </p>
          <h3 className="font-display font-bold text-lg sm:text-xl text-[#141519] leading-snug">
            {currentQuestion.prompt}
          </h3>
          {currentQuestion.helperText && (
            <p className="text-xs sm:text-sm text-[#646874]">{currentQuestion.helperText}</p>
          )}
        </div>

        {currentQuestion.type === 'multi_choice' && currentQuestion.options && (
          <div className="flex flex-wrap gap-2.5">
            {currentQuestion.options.map((opt) => {
              const selected = Array.isArray(val) && val.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleMultiOption(currentQuestion.id, opt)}
                  aria-pressed={selected}
                  className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium transition-colors inline-flex items-center gap-1.5 min-h-[44px] ${
                    selected
                      ? 'bg-[#141519] text-white'
                      : 'bg-white text-[#141519] hover:bg-[#EFECFF]'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5 shrink-0 text-[#D6F9A7]" />}
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        )}

        {currentQuestion.type === 'single_choice' && currentQuestion.options && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentQuestion.options.map((opt) => {
              const selected = val === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSingleValue(currentQuestion.id, opt)}
                  aria-pressed={selected}
                  className={`px-4 py-3.5 rounded-2xl text-xs sm:text-sm font-medium text-left transition-colors min-h-[48px] flex items-center justify-between gap-2 ${
                    selected
                      ? 'bg-[#141519] text-white'
                      : 'bg-white text-[#141519] hover:bg-[#EFECFF]'
                  }`}
                >
                  <span>{opt}</span>
                  {selected && <Check className="w-4 h-4 shrink-0 text-[#D6F9A7]" />}
                </button>
              );
            })}
          </div>
        )}

        {currentQuestion.type === 'scale' && (
          <div className="space-y-3">
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {Array.from({ length: 10 }, (_, idx) => idx + 1).map((num) => {
                const selected = val === num;
                return (
                  <button
                    key={num}
                    type="button"
                    data-testid={`scale-option-${num}`}
                    onClick={() => setSingleValue(currentQuestion.id, num)}
                    aria-pressed={selected}
                    className={`h-11 rounded-2xl font-mono text-sm font-bold tabular-nums transition-colors ${
                      selected
                        ? 'bg-[#141519] text-white'
                        : 'bg-white text-[#141519] hover:bg-[#EFECFF]'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
            {(currentQuestion.minLabel || currentQuestion.maxLabel) && (
              <div className="flex items-center justify-between text-xs text-[#646874]">
                <span>{currentQuestion.minLabel}</span>
                <span>{currentQuestion.maxLabel}</span>
              </div>
            )}
          </div>
        )}

        {currentQuestion.type === 'boolean' && (
          <div className="grid grid-cols-2 gap-3 max-w-sm">
            {(
              [
                { label: 'Sim', value: true },
                { label: 'Não', value: false },
              ] as const
            ).map((choice) => {
              const selected = val === choice.value;
              return (
                <button
                  key={choice.label}
                  type="button"
                  onClick={() => setSingleValue(currentQuestion.id, choice.value)}
                  aria-pressed={selected}
                  className={`py-3.5 px-5 rounded-2xl text-sm font-semibold transition-colors min-h-[48px] ${
                    selected
                      ? 'bg-[#141519] text-white'
                      : 'bg-white text-[#141519] hover:bg-[#EFECFF]'
                  }`}
                >
                  {choice.label}
                </button>
              );
            })}
          </div>
        )}

        {currentQuestion.type === 'text' && (
          <textarea
            rows={4}
            aria-label={currentQuestion.prompt}
            value={typeof val === 'string' ? val : ''}
            onChange={(e) => setSingleValue(currentQuestion.id, e.target.value)}
            placeholder="Escreva com suas palavras... Seu rascunho é salvo automaticamente."
            className="w-full px-4 py-3.5 rounded-2xl bg-white text-sm text-[#141519] placeholder:text-[#646874] focus:outline-none"
          />
        )}
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-[#DC2626]">
          {errorMsg}
        </p>
      )}

      {/* Navigation Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#F0F1F6]">
        <p className="text-xs text-[#646874] flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-[#141519] shrink-0" />
          <span>Sigilo protegido · Você pode voltar etapas sem perder respostas</span>
        </p>

        <div className="flex items-center justify-end gap-2.5">
          {!isFirstStep ? (
            <button
              type="button"
              data-testid="anamnesis-prev-btn"
              onClick={handleBack}
              className="px-4 py-2.5 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-semibold text-[#141519] inline-flex items-center gap-1.5 whitespace-nowrap min-h-[44px]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar</span>
            </button>
          ) : secondaryLabel && onSecondaryAction ? (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="px-4 py-2.5 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-medium text-[#646874] hover:text-[#141519] whitespace-nowrap min-h-[44px]"
            >
              {secondaryLabel}
            </button>
          ) : null}

          {!isLastStep ? (
            <button
              type="button"
              data-testid="anamnesis-next-btn"
              onClick={handleNext}
              className="px-6 py-2.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap min-h-[44px]"
            >
              <span>Próxima</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="submit"
              data-testid="anamnesis-submit-btn"
              className="px-6 py-2.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors whitespace-nowrap min-h-[44px]"
            >
              {submitLabel}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

