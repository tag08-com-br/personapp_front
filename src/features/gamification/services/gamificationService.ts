import { calculateAdherenceStats } from '@/packages/core/src/index';
import type { PatientTask } from '@/src/entities';

export const gamificationService = {
  computeAdherence(tasks: PatientTask[]) {
    return calculateAdherenceStats(tasks);
  },

  resolveActiveTask(tasks: PatientTask[], activeTaskId: string | null): PatientTask {
    return tasks.find((t) => t.id === activeTaskId) ?? tasks[0];
  },
};
