import type { AppVibe, CyclePhase } from '../types/cycle';

export interface PhaseVisuals {
  label: string;
  textClass: string;
  surfaceClass: string;
  dotClass: string;
  calendarCellClass: string;
}

const LIGHT_PHASE_VISUALS: Record<CyclePhase, PhaseVisuals> = {
  Menstrual: {
    label: 'Menstrual',
    textClass: 'text-rose-800',
    surfaceClass: 'bg-rose-50 border-rose-200',
    dotClass: 'bg-rose-600',
    calendarCellClass: 'bg-rose-50 border-rose-300 text-rose-950 hover:bg-rose-100',
  },
  Follicular: {
    label: 'Follicular',
    textClass: 'text-teal-800',
    surfaceClass: 'bg-teal-50 border-teal-200',
    dotClass: 'bg-teal-600',
    calendarCellClass: 'bg-teal-50 border-teal-300 text-teal-950 hover:bg-teal-100',
  },
  Ovulation: {
    label: 'Ovulation',
    textClass: 'text-amber-800',
    surfaceClass: 'bg-amber-50 border-amber-200',
    dotClass: 'bg-amber-600',
    calendarCellClass: 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100',
  },
  'Late Luteal': {
    label: 'Late Luteal',
    textClass: 'text-indigo-800',
    surfaceClass: 'bg-indigo-50 border-indigo-200',
    dotClass: 'bg-indigo-600',
    calendarCellClass: 'bg-indigo-50 border-indigo-300 text-indigo-950 hover:bg-indigo-100',
  },
  Uncertain: {
    label: 'Uncertain',
    textClass: 'text-slate-800',
    surfaceClass: 'bg-slate-50 border-slate-200',
    dotClass: 'bg-slate-500',
    calendarCellClass: 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50',
  },
};

const DARK_PHASE_VISUALS: Record<CyclePhase, PhaseVisuals> = {
  Menstrual: {
    label: 'Menstrual',
    textClass: 'text-rose-300',
    surfaceClass: 'bg-rose-950/40 border-rose-700/60',
    dotClass: 'bg-rose-400',
    calendarCellClass:
      'bg-rose-950/45 border-rose-700/60 text-rose-100 hover:bg-rose-900/50',
  },
  Follicular: {
    label: 'Follicular',
    textClass: 'text-cyan-300',
    surfaceClass: 'bg-cyan-950/40 border-cyan-700/60',
    dotClass: 'bg-cyan-400',
    calendarCellClass:
      'bg-cyan-950/35 border-cyan-700/50 text-cyan-100 hover:bg-cyan-900/45',
  },
  Ovulation: {
    label: 'Ovulation',
    textClass: 'text-amber-300',
    surfaceClass: 'bg-amber-950/40 border-amber-700/60',
    dotClass: 'bg-amber-400',
    calendarCellClass:
      'bg-amber-950/35 border-amber-700/50 text-amber-100 hover:bg-amber-900/45',
  },
  'Late Luteal': {
    label: 'Late Luteal',
    textClass: 'text-indigo-300',
    surfaceClass: 'bg-indigo-950/45 border-indigo-700/60',
    dotClass: 'bg-indigo-400',
    calendarCellClass:
      'bg-indigo-950/45 border-indigo-700/60 text-indigo-100 hover:bg-indigo-900/50',
  },
  Uncertain: {
    label: 'Uncertain',
    textClass: 'text-slate-200',
    surfaceClass: 'bg-slate-900/60 border-slate-700',
    dotClass: 'bg-slate-400',
    calendarCellClass:
      'bg-slate-900/60 border-slate-700 text-slate-200 hover:bg-slate-800/80',
  },
};

export function getPhaseVisuals(vibe: AppVibe, phase: CyclePhase): PhaseVisuals {
  return vibe === 'tactical' ? DARK_PHASE_VISUALS[phase] : LIGHT_PHASE_VISUALS[phase];
}
