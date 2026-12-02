// @vitest-environment nuxt

import { describe, it, expect } from 'vitest'
import {
  COPY_RULES,
  LIGHT_RULES,
  emptyStats,
  nextCopyLength,
  nextLightTime,
  randomPart,
  randomPattern,
  summaryLines,
} from '../../app/utils/drumChallenge'

function sequence(...values: number[]) {
  let i = 0
  return () => values[Math.min(i++, values.length - 1)]!
}

describe('copy challenge robustness', () => {
  it('never increases difficulty after a mistake', () => {
    for (let length = COPY_RULES.min; length <= COPY_RULES.max; length++) {
      const result = nextCopyLength(length, 999, false)

      expect(result.value).toBeLessThanOrEqual(length)
    }
  })

  it('never changes length by more than one step', () => {
    for (let length = COPY_RULES.min; length <= COPY_RULES.max; length++) {
      const harder = nextCopyLength(length, 1, true)
      const easier = nextCopyLength(length, 0, false)

      expect(Math.abs(harder.value - length)).toBeLessThanOrEqual(1)
      expect(Math.abs(easier.value - length)).toBeLessThanOrEqual(1)
    }
  })

  it('always stays inside allowed bounds', () => {
    for (let length = -100; length < 100; length++) {
      const success = nextCopyLength(length, 1, true)
      const fail = nextCopyLength(length, 0, false)

      expect(success.value).toBeGreaterThanOrEqual(COPY_RULES.min)
      expect(success.value).toBeLessThanOrEqual(COPY_RULES.max)

      expect(fail.value).toBeGreaterThanOrEqual(COPY_RULES.min)
      expect(fail.value).toBeLessThanOrEqual(COPY_RULES.max)
    }
  })

  it('resets streak after a mistake regardless of current streak', () => {
    for (let streak = 0; streak < 100; streak++) {
      const result = nextCopyLength(5, streak, false)

      expect(result.streak).toBe(0)
    }
  })
})

describe('lights challenge robustness', () => {
  it('never becomes harder after a miss', () => {
    for (let time = LIGHT_RULES.minMs; time <= LIGHT_RULES.maxMs; time += LIGHT_RULES.stepMs) {
      const result = nextLightTime(time, 50, false)

      expect(result.value).toBeGreaterThanOrEqual(time)
    }
  })

  it('always remains within the configured limits', () => {
    for (let time = -10000; time < 50000; time += 500) {
      const result = nextLightTime(time, 1, true)

      expect(result.value).toBeGreaterThanOrEqual(LIGHT_RULES.minMs)
      expect(result.value).toBeLessThanOrEqual(LIGHT_RULES.maxMs)
    }
  })

  it('cannot change by more than one configured step', () => {
    const start = 4000

    const easier = nextLightTime(start, 0, false)
    const harder = nextLightTime(start, 1, true)

    expect(Math.abs(easier.value - start)).toBeLessThanOrEqual(LIGHT_RULES.stepMs)

    expect(Math.abs(harder.value - start)).toBeLessThanOrEqual(LIGHT_RULES.stepMs)
  })
})

describe('randomPart adversarial tests', () => {
  it('always returns a valid part', () => {
    const parts = ['snare', 'kick', 'tom', 'cymbal']

    for (let i = 0; i < 100; i++) {
      const part = randomPart(parts, 'snare', Math.random)

      expect(parts).toContain(part)
    }
  })

  it('never chooses the previous part when alternatives exist', () => {
    const parts = ['snare', 'kick']

    for (let i = 0; i < 100; i++) {
      const part = randomPart(parts, 'snare', sequence(0))

      expect(part).toBe('kick')
    }
  })

  it('handles a single available part', () => {
    expect(randomPart(['snare'], 'snare', sequence(0))).toBe('snare')
  })
})

describe('randomPattern adversarial tests', () => {
  const parts = ['snare', 'kick', 'tom']

  it('always returns requested length', () => {
    for (let length = 0; length <= 50; length++) {
      expect(randomPattern(parts, length)).toHaveLength(length)
    }
  })

  it('contains only valid parts', () => {
    const pattern = randomPattern(parts, 100)

    pattern.forEach((part) => {
      expect(parts).toContain(part)
    })
  })

  it('never repeats the same item three times consecutively', () => {
    const pattern = randomPattern(parts, 500)

    for (let i = 2; i < pattern.length; i++) {
      expect(!(pattern[i] === pattern[i - 1] && pattern[i] === pattern[i - 2])).toBe(true)
    }
  })

  it('handles zero length safely', () => {
    expect(randomPattern(parts, 0)).toEqual([])
  })
})

describe('summary generation', () => {
  it('never throws for empty statistics', () => {
    expect(() => summaryLines('copy', emptyStats())).not.toThrow()
    expect(() => summaryLines('lights', emptyStats())).not.toThrow()
    expect(() => summaryLines('sounds', emptyStats())).not.toThrow()
  })

  it('includes score information', () => {
    const result = summaryLines('copy', {
      ...emptyStats(),
      correct: 7,
    })

    expect(result.join(' ')).toContain('7')
  })

  it('handles very large reaction times', () => {
    const result = summaryLines('lights', {
      correct: 1,
      longest: 0,
      reactionMs: [999999],
    })

    expect(result.length).toBeGreaterThan(0)
  })

  it('handles many reaction times', () => {
    const times = Array.from({ length: 1000 }, () => 500)

    const result = summaryLines('lights', {
      correct: 1000,
      longest: 0,
      reactionMs: times,
    })

    expect(result.join(' ')).toContain('0.5')
  })

  it('uses singular grammar for one hit', () => {
    const result = summaryLines('copy', {
      ...emptyStats(),
      longest: 1,
    })

    expect(result.join(' ')).toContain('1 hit')
  })
})

describe('fuzz testing', () => {
  it('survives random copy challenge inputs', () => {
    for (let i = 0; i < 1000; i++) {
      expect(() =>
        nextCopyLength(
          Math.floor(Math.random() * 1000) - 500,
          Math.floor(Math.random() * 1000),
          Math.random() > 0.5
        )
      ).not.toThrow()
    }
  })

  it('survives random light challenge inputs', () => {
    for (let i = 0; i < 1000; i++) {
      expect(() =>
        nextLightTime(
          Math.floor(Math.random() * 100000) - 50000,
          Math.floor(Math.random() * 1000),
          Math.random() > 0.5
        )
      ).not.toThrow()
    }
  })
})
