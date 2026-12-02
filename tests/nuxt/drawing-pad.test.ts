// @vitest-environment nuxt

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import DrawingPad from '../../app/components/DrawingPad.vue'

vi.setConfig({
  testTimeout: 120_000,
  hookTimeout: 120_000,
})

const DAY = 'Saturday, October 3'

const BOX = {
  left: 10,
  top: 20,
  width: 200,
  height: 100,
}

const RATIO = 2

function fakePen() {
  return {
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    strokeStyle: '#000',

    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    clearRect: vi.fn(),
  }
}

describe('DrawingPad', () => {
  let pen: ReturnType<typeof fakePen>

  beforeEach(() => {
    pen = fakePen()

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as never)

    vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({
      ...BOX,
      right: BOX.left + BOX.width,
      bottom: BOX.top + BOX.height,
      x: BOX.left,
      y: BOX.top,
      toJSON: () => ({}),
    })

    HTMLCanvasElement.prototype.setPointerCapture = vi.fn()

    vi.stubGlobal('devicePixelRatio', RATIO)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  const canvasPosition = (x: number, y: number) => [(x - BOX.left) * RATIO, (y - BOX.top) * RATIO]

  describe('accessibility', () => {
    it('provides accessible labels', async () => {
      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      expect(wrapper.get('canvas').attributes('aria-label')).toBe(`Handwriting area for ${DAY}`)

      expect(wrapper.get('button').attributes('aria-label')).toBe(`Erase ${DAY}`)
    })

    it('renders an erase button', async () => {
      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      expect(wrapper.get('button').text()).toContain('Erase')
    })
  })

  describe('canvas setup', () => {
    it('scales the canvas for high DPI displays', async () => {
      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      const canvas = wrapper.get('canvas').element as HTMLCanvasElement

      expect(canvas.width).toBe(BOX.width * RATIO)

      expect(canvas.height).toBe(BOX.height * RATIO)
    })

    it('initializes drawing style correctly', async () => {
      await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      expect(pen.lineCap).toBe('round')

      expect(pen.lineJoin).toBe('round')

      expect(pen.strokeStyle).toBe('#27265f')

      expect(pen.lineWidth).toBe(4 * RATIO)
    })
  })

  describe('pointer interaction', () => {
    it('draws a starting dot on pointer down', async () => {
      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      await wrapper.get('canvas').trigger('pointerdown', {
        clientX: 60,
        clientY: 70,
        pointerId: 1,
      })

      expect(pen.moveTo).toHaveBeenLastCalledWith(...canvasPosition(60, 70))

      expect(pen.lineTo).toHaveBeenLastCalledWith(...canvasPosition(60, 70))

      expect(pen.stroke).toHaveBeenCalledTimes(1)
    })

    it('captures the active pointer', async () => {
      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      const canvas = wrapper.get('canvas')

      await canvas.trigger('pointerdown', {
        clientX: 30,
        clientY: 40,
        pointerId: 99,
      })

      expect(HTMLCanvasElement.prototype.setPointerCapture).toHaveBeenCalledWith(99)
    })

    it('draws continuous lines while pressed', async () => {
      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      const canvas = wrapper.get('canvas')

      await canvas.trigger('pointerdown', {
        clientX: 20,
        clientY: 30,
        pointerId: 1,
      })

      await canvas.trigger('pointermove', {
        clientX: 60,
        clientY: 50,
      })

      await canvas.trigger('pointermove', {
        clientX: 100,
        clientY: 70,
      })

      expect(pen.stroke.mock.calls.length).toBeGreaterThanOrEqual(3)
    })

    it('does not draw before pointerdown', async () => {
      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      await wrapper.get('canvas').trigger('pointermove', {
        clientX: 40,
        clientY: 50,
      })

      expect(pen.stroke).not.toHaveBeenCalled()
    })

    it('stops drawing after pointerup', async () => {
      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      const canvas = wrapper.get('canvas')

      await canvas.trigger('pointerdown', {
        clientX: 30,
        clientY: 40,
        pointerId: 1,
      })

      await canvas.trigger('pointerup')

      const strokes = pen.stroke.mock.calls.length

      await canvas.trigger('pointermove', {
        clientX: 150,
        clientY: 80,
      })

      expect(pen.stroke.mock.calls.length).toBe(strokes)
    })

    it('stops drawing after pointercancel', async () => {
      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      const canvas = wrapper.get('canvas')

      await canvas.trigger('pointerdown', {
        clientX: 30,
        clientY: 40,
        pointerId: 1,
      })

      await canvas.trigger('pointercancel')

      const strokes = pen.stroke.mock.calls.length

      await canvas.trigger('pointermove', {
        clientX: 50,
        clientY: 60,
      })

      expect(pen.stroke.mock.calls.length).toBe(strokes)
    })
  })

  describe('coordinate handling', () => {
    it('maps coordinates correctly to canvas pixels', async () => {
      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      await wrapper.get('canvas').trigger('pointerdown', {
        clientX: 110,
        clientY: 70,
        pointerId: 1,
      })

      expect(pen.moveTo).toHaveBeenLastCalledWith(...canvasPosition(110, 70))
    })

    it('handles repeated drawing sessions', async () => {
      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      const canvas = wrapper.get('canvas')

      for (let i = 0; i < 50; i++) {
        await canvas.trigger('pointerdown', {
          clientX: 20,
          clientY: 30,
          pointerId: i,
        })

        await canvas.trigger('pointermove', {
          clientX: 50,
          clientY: 60,
        })

        await canvas.trigger('pointerup')
      }

      expect(pen.stroke).toHaveBeenCalled()
    })
  })

  describe('erase functionality', () => {
    it('asks for confirmation before erasing', async () => {
      const confirm = vi.fn(() => false)

      vi.stubGlobal('confirm', confirm)

      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      await wrapper.get('button').trigger('click')

      expect(confirm).toHaveBeenCalledWith(`Erase everything written on ${DAY}?`)

      expect(pen.clearRect).not.toHaveBeenCalled()
    })

    it('clears the canvas after confirmation', async () => {
      vi.stubGlobal(
        'confirm',
        vi.fn(() => true)
      )

      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      await wrapper.get('button').trigger('click')

      expect(pen.clearRect).toHaveBeenCalledWith(0, 0, BOX.width * RATIO, BOX.height * RATIO)
    })

    it('can be erased repeatedly', async () => {
      vi.stubGlobal(
        'confirm',
        vi.fn(() => true)
      )

      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      for (let i = 0; i < 10; i++) {
        await wrapper.get('button').trigger('click')
      }

      expect(pen.clearRect).toHaveBeenCalledTimes(10)
    })
  })

  describe('stress testing', () => {
    it('survives many pointer events', async () => {
      const wrapper = await mountSuspended(DrawingPad, {
        props: { label: DAY },
      })

      const canvas = wrapper.get('canvas')

      await canvas.trigger('pointerdown', {
        clientX: 15,
        clientY: 25,
        pointerId: 1,
      })

      for (let i = 0; i < 500; i++) {
        await canvas.trigger('pointermove', {
          clientX: 20 + i,
          clientY: 30 + i,
        })
      }

      await canvas.trigger('pointerup')

      expect(pen.stroke).toHaveBeenCalled()
    })
  })
})
