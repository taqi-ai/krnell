/**
 * Every setting of the particle simulation, in one place. The engine reads these each
 * frame, so the tuning panel (on localhost only) can change them live.
 */

export interface TuningSpec {
  key: keyof typeof defaults
  label: string
  group: string
  min: number
  max: number
  step: number
  hint: string
}

// Chosen on localhost with the tuning panel.
export const defaults = {
  hoverRadius: 1.01,
  heatRate: 3.5,
  heatSpeed: 10.25,
  drag: 1,
  dragHot: 3,
  dragRadius: 0.45,
  cool: 1.33,
  springHot: 4.5,
  springCold: 25.5,
  dampHot: 2.95,
  dampCold: 12.5,
  maxSpeed: 5.8,
  swirl: 1.35,
  swirlVar: 1.15,
  swirlScale: 0.95,
  swirlSpeed: 0.07,
  windAmt: 0.3,
  lift: 0.2,
  idle: 0.38,
  splitPace: 2.05,
  splitHeat: 0.9,
  size: 1.35,
  sway: 0.3,
}

export type Tuning = typeof defaults

export const specs: TuningSpec[] = [
  { key: 'hoverRadius', group: 'Cursor', label: 'Reach', min: 0.05, max: 1.2, step: 0.01, hint: 'How wide an area the cursor breaks up' },
  { key: 'heatRate', group: 'Cursor', label: 'Sensitivity', min: 0, max: 30, step: 0.5, hint: 'How quickly particles under the cursor come loose' },
  { key: 'heatSpeed', group: 'Cursor', label: 'Speed boost', min: 0, max: 15, step: 0.25, hint: 'Extra break-up when the cursor moves fast' },
  { key: 'drag', group: 'Cursor', label: 'Drag', min: 0, max: 6, step: 0.1, hint: 'How much particles follow the cursor' },
  { key: 'dragHot', group: 'Cursor', label: 'Drag when loose', min: 0, max: 12, step: 0.1, hint: 'Extra drag on particles that have come loose' },
  { key: 'dragRadius', group: 'Cursor', label: 'Drag reach', min: 0.05, max: 1.5, step: 0.01, hint: 'How wide an area the cursor drags' },
  { key: 'cool', group: 'Rebuild', label: 'Rebuild speed', min: 0.05, max: 2, step: 0.01, hint: 'How fast loose particles cool and return. Lower takes longer' },
  { key: 'springCold', group: 'Rebuild', label: 'Hold when settled', min: 1, max: 30, step: 0.5, hint: 'How firmly settled particles keep their place' },
  { key: 'springHot', group: 'Rebuild', label: 'Pull when loose', min: 0, max: 6, step: 0.05, hint: 'How strongly loose particles are drawn home' },
  { key: 'dampCold', group: 'Rebuild', label: 'Settle damping', min: 0.5, max: 20, step: 0.25, hint: 'How quickly settled particles stop moving' },
  { key: 'dampHot', group: 'Rebuild', label: 'Drift damping', min: 0.1, max: 10, step: 0.05, hint: 'How quickly loose particles slow down. Lower drifts further' },
  { key: 'maxSpeed', group: 'Rebuild', label: 'Speed limit', min: 0.2, max: 8, step: 0.1, hint: 'Top speed of any particle' },
  { key: 'swirl', group: 'Spread', label: 'Swirl', min: 0, max: 4, step: 0.05, hint: 'Strength of the swirling flow that carries loose particles' },
  { key: 'swirlVar', group: 'Spread', label: 'Swirl variety', min: 0, max: 3, step: 0.05, hint: 'How differently each particle responds to the flow' },
  { key: 'swirlScale', group: 'Spread', label: 'Swirl size', min: 0.05, max: 3, step: 0.01, hint: 'Lower makes larger, smoother eddies' },
  { key: 'swirlSpeed', group: 'Spread', label: 'Swirl change', min: 0, max: 0.6, step: 0.005, hint: 'How quickly the flow itself changes' },
  { key: 'windAmt', group: 'Spread', label: 'Drift', min: 0, max: 2, step: 0.02, hint: 'Steady drift of loose particles away from the text' },
  { key: 'lift', group: 'Spread', label: 'Lift', min: -1, max: 2, step: 0.02, hint: 'Loose particles rise towards the viewer' },
  { key: 'idle', group: 'Spread', label: 'Idle shedding', min: 0, max: 1, step: 0.01, hint: 'How much the logo sheds on its own' },
  { key: 'splitPace', group: 'Logo change', label: 'Cut pace', min: 0.2, max: 4, step: 0.05, hint: 'How long the cut takes to cross the logo. Higher is slower' },
  { key: 'splitHeat', group: 'Logo change', label: 'Cut strength', min: 0, max: 1.5, step: 0.02, hint: 'How loose the cut leaves particles' },
  { key: 'size', group: 'Look', label: 'Particle size', min: 0.4, max: 2.5, step: 0.05, hint: 'Size of each particle' },
  { key: 'sway', group: 'Look', label: 'Sway', min: 0, max: 1, step: 0.01, hint: 'How much the logo turns' },
]

/** The live values. Mutated by the tuning panel, read by the engine. */
export const tuning: Tuning = { ...defaults }

const STORE = 'krnell.tuning'

/** Restore values saved by the panel; localhost only. */
export function loadSavedTuning() {
  if (!import.meta.env.DEV) return
  try {
    Object.assign(tuning, JSON.parse(localStorage.getItem(STORE) ?? '{}'))
  } catch {
    // Ignore a damaged entry.
  }
}

export function saveTuning() {
  try {
    localStorage.setItem(STORE, JSON.stringify(tuning))
  } catch {
    // Not remembered when storage is blocked.
  }
}
