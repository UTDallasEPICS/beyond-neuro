// @vitest-environment nuxt

import { describe, it, expect, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import CountingMoney from '../../app/components/activities/digital-vr/CountingMoney.vue'

type Wrapper = Awaited<ReturnType<typeof mountSuspended>>

vi.setConfig({
  testTimeout: 120_000,
  hookTimeout: 120_000,
})

const CENTS: Record<string, number> = {
  '$100 bill': 10000,
  '$50 bill': 5000,
  '$20 bill': 2000,
  '$10 bill': 1000,
  '$5 bill': 500,
  '$1 bill': 100,
  'Quarter (25¢)': 25,
  'Dime (10¢)': 10,
  'Nickel (5¢)': 5,
  'Penny (1¢)': 1,
}

const LEVELS = [
  { id: 1, money: ['$1 bill'], min: 2, max: 4 },
  { id: 2, money: ['$5 bill', '$1 bill'], min: 2, max: 5 },
  { id: 3, money: ['$10 bill', '$5 bill', '$1 bill'], min: 3, max: 6 },
  {
    id: 4,
    money: ['$20 bill', '$10 bill', '$5 bill', '$1 bill', 'Quarter (25¢)'],
    min: 3,
    max: 6,
  },
  {
    id: 5,
    money: ['$20 bill', '$10 bill', '$5 bill', '$1 bill', 'Quarter (25¢)', 'Dime (10¢)'],
    min: 4,
    max: 7,
  },
  {
    id: 6,
    money: Object.keys(CENTS).filter((money) => money !== '$100 bill'),
    min: 4,
    max: 8,
  },
  {
    id: 7,
    money: Object.keys(CENTS),
    min: 5,
    max: 9,
  },
]

function moneyShown(wrapper: Wrapper) {
  return wrapper.findAll('[aria-label="Money to count"] figcaption').map((c: { text: () => string }) => c.text())
}

function countMoney(wrapper: Wrapper) {
  return moneyShown(wrapper).reduce((sum: number, item: string) => sum + CENTS[item]!, 0)
}

const toCents = (text: string) => Math.round(Number(text.replace(/[$,]/g, '')) * 100)

function answerButtons(wrapper: Wrapper) {
  return wrapper.findAll('[aria-label="Answer choices"] button')
}

function levelButton(wrapper: Wrapper, level: number) {
  return wrapper
    .findAll('[aria-label="Difficulty level"] button')
    .find((b: { text: () => string }) => b.text().startsWith(`Level ${level}`))!
}

function newMoneyButton(wrapper: Wrapper) {
  return wrapper.findAll('button').find((b: { text: () => string }) => b.text() === 'New money')!
}

describe('Counting Money', () => {
  it('starts with seven selectable levels', async () => {
    const wrapper = await mountSuspended(CountingMoney)

    expect(wrapper.findAll('[aria-label="Difficulty level"] button')).toHaveLength(7)

    expect(levelButton(wrapper, 1).attributes('aria-pressed')).toBe('true')
  })

  it('every displayed money item has a known value', async () => {
    const wrapper = await mountSuspended(CountingMoney)

    for (const item of moneyShown(wrapper)) {
      expect(CENTS[item]).toBeDefined()
    }
  })

  it('never renders an empty money caption', async () => {
    const wrapper = await mountSuspended(CountingMoney)

    for (const item of moneyShown(wrapper)) {
      expect(item.trim()).not.toBe('')
    }
  })

  it.each(LEVELS)('Level $id only generates allowed money', async (level) => {
    const wrapper = await mountSuspended(CountingMoney)

    await levelButton(wrapper, level.id).trigger('click')

    for (let round = 0; round < 100; round++) {
      const shown = moneyShown(wrapper)

      expect(shown.length).toBeGreaterThanOrEqual(level.min)

      expect(shown.length).toBeLessThanOrEqual(level.max)

      shown.forEach((item: string) => {
        expect(level.money).toContain(item)
      })

      await newMoneyButton(wrapper).trigger('click')
    }
  })

  it('always generates exactly one correct answer', async () => {
    const wrapper = await mountSuspended(CountingMoney)

    for (let round = 0; round < 200; round++) {
      const total = countMoney(wrapper)

      const matches = answerButtons(wrapper)
        .map((button: { text: () => string }) => toCents(button.text()))
        .filter((amount: number) => amount === total)

      expect(matches).toHaveLength(1)

      await newMoneyButton(wrapper).trigger('click')
    }
  })

  it('always generates three distinct positive answers', async () => {
    const wrapper = await mountSuspended(CountingMoney)

    for (let round = 0; round < 100; round++) {
      const choices = answerButtons(wrapper).map((button: { text: () => string }) => toCents(button.text()))

      expect(choices).toHaveLength(3)
      expect(new Set(choices).size).toBe(3)

      choices.forEach((value: number) => {
        expect(value).toBeGreaterThan(0)
      })

      await newMoneyButton(wrapper).trigger('click')
    }
  })

  it('tracks multiple successful rounds', async () => {
    const wrapper = await mountSuspended(CountingMoney)

    for (let round = 1; round <= 3; round++) {
      const total = countMoney(wrapper)

      const correct = answerButtons(wrapper).find((button: { text: () => string }) => toCents(button.text()) === total)!

      await correct.trigger('click')

      expect(wrapper.text()).toContain(`Rounds counted: ${round}`)

      const nextRound = wrapper.findAll('button').find((b) => b.text().includes('Next round'))

      await nextRound?.trigger('click')
    }
  })

  it('disables an incorrect answer after selection', async () => {
    const wrapper = await mountSuspended(CountingMoney)

    const total = countMoney(wrapper)

    const wrong = answerButtons(wrapper).find((button: { text: () => string }) => toCents(button.text()) !== total)!

    await wrong.trigger('click')

    expect(wrong.attributes('disabled')).toBeDefined()
  })

  it('does not allow the same wrong answer to be reused', async () => {
    const wrapper = await mountSuspended(CountingMoney)

    const total = countMoney(wrapper)

    const wrong = answerButtons(wrapper).find((button: { text: () => string }) => toCents(button.text()) !== total)!

    await wrong.trigger('click')

    const before = wrapper.text()

    await wrong.trigger('click')

    expect(wrapper.text()).toBe(before)
  })

  it('shows count together help after two mistakes', async () => {
    const wrapper = await mountSuspended(CountingMoney)

    const total = countMoney(wrapper)

    const wrong = answerButtons(wrapper).filter((button: { text: () => string }) => toCents(button.text()) !== total)

    await wrong[0].trigger('click')
    await wrong[1].trigger('click')

    expect(wrapper.text()).toContain("Let's count together:")

    const totalLine = wrapper.findAll('p').find((p) => p.text().startsWith('All together:'))

    expect(totalLine).toBeTruthy()

    expect(toCents(totalLine!.text().replace('All together:', ''))).toBe(total)

    expect(wrapper.text()).toContain('Rounds counted: 0')
  })

  it('can switch levels repeatedly without breaking state', async () => {
    const wrapper = await mountSuspended(CountingMoney)

    for (let cycle = 0; cycle < 20; cycle++) {
      for (let level = 1; level <= 7; level++) {
        await levelButton(wrapper, level).trigger('click')

        expect(moneyShown(wrapper).length).toBeGreaterThan(0)

        expect(answerButtons(wrapper)).toHaveLength(3)
      }
    }
  })

  it('survives repeated random game generation', async () => {
    const wrapper = await mountSuspended(CountingMoney)

    for (let i = 0; i < 300; i++) {
      expect(() => countMoney(wrapper)).not.toThrow()

      await newMoneyButton(wrapper).trigger('click')
    }
  })
})
