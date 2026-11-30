/**
 * Every setting of the particle simulation, in one place. The engine reads these each
 * frame and sends them to the shaders as uniforms.
 */

// Tuned by hand on localhost.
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

/** The values the engine reads each frame. */
export const tuning: Tuning = { ...defaults }
