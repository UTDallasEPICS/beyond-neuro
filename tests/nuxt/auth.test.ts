// @vitest-environment nuxt
import { flushPromises } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AuthPage from '../../app/pages/auth.vue'
import AccountNav from '../../app/components/AccountNav.vue'

const { sendCode, signIn, updateUser, signOut, navigateTo } = vi.hoisted(() => ({
  sendCode: vi.fn(),
  signIn: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
  navigateTo: vi.fn(),
}))

vi.mock('~/utils/auth-client', () => ({
  authClient: {
    emailOtp: { sendVerificationOtp: sendCode },
    signIn: { emailOtp: signIn },
    updateUser,
    signOut,
  },
}))

mockNuxtImport('navigateTo', () => navigateTo)
const account = { user: { name: 'Alex', email: 'test@example.com' } }
let session: typeof account | null = null
registerEndpoint('/api/auth/get-session', () => session)

describe('email code sign-in', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    session = null
    sendCode.mockResolvedValue({ error: null })
    signIn.mockResolvedValue({ data: account, error: null })
    updateUser.mockResolvedValue({ error: null })
  })

  it('uses the saved name for returning users and preserves leading zeros in the code', async () => {
    const wrapper = await mountSuspended(AuthPage, { attachTo: document.body })
    try {
      await wrapper.get('#auth-email').setValue(account.user.email)
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      expect(sendCode).toHaveBeenCalledWith({ email: account.user.email, type: 'sign-in' })
      const input = wrapper.get('#auth-code')
      expect(document.activeElement).toBe(input.element)
      expect(input.attributes('autocomplete')).toBe('one-time-code')
      await input.setValue('012345')
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      expect(signIn).toHaveBeenCalledWith({ email: account.user.email, otp: '012345' })
      expect(updateUser).not.toHaveBeenCalled()
      expect(navigateTo).toHaveBeenCalledWith('/activities/', { replace: true, external: true })
    } finally {
      wrapper.unmount()
    }
  })

  it('asks for a name only after verification and saves it before continuing', async () => {
    signIn.mockResolvedValue({ data: { user: { ...account.user, name: '' } }, error: null })
    const wrapper = await mountSuspended(AuthPage, { attachTo: document.body })
    try {
      await wrapper.get('#auth-email').setValue(account.user.email)
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      expect(wrapper.find('#auth-name').exists()).toBe(false)
      await wrapper.get('#auth-code').setValue('012345')
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      const input = wrapper.get('#auth-name')
      expect(wrapper.get('label[for="auth-name"]').text()).toBe('Name or nickname')
      expect(document.activeElement).toBe(input.element)
      expect(navigateTo).not.toHaveBeenCalled()
      await input.setValue(' Taylor ')
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      expect(updateUser).toHaveBeenCalledWith({ name: 'Taylor' })
      expect(navigateTo).toHaveBeenCalledWith('/activities/', { replace: true, external: true })
    } finally {
      wrapper.unmount()
    }
  })

  it('shows a send error and keeps the email step available', async () => {
    sendCode.mockResolvedValue({ error: { status: 500 } })
    const wrapper = await mountSuspended(AuthPage)
    await wrapper.get('#auth-email').setValue(account.user.email)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('could not send a code')
    expect(wrapper.find('#auth-code').exists()).toBe(false)
    wrapper.unmount()
  })
})
it('keeps the account panel available when sign-out fails and reloads after a retry', async () => {
  session = account
  navigateTo.mockClear()
  signOut.mockResolvedValueOnce({ error: { status: 500 } }).mockResolvedValueOnce({ error: null })

  const wrapper = await mountSuspended(AccountNav, {
    route: '/activities',
    global: {
      stubs: { UModal: { template: '<div><slot /><slot name="body" /></div>' } },
    },
  })
  try {
    const trigger = wrapper.get('button')
    const action = wrapper.get('button:last-child')
    expect(trigger.text()).toContain('Alex')
    expect(trigger.text()).not.toContain(account.user.email)
    expect(wrapper.get('dl').text()).toContain(account.user.email)
    expect(action.text()).toBe('Sign out')

    await action.trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('couldn’t sign you out')
    expect(navigateTo).not.toHaveBeenCalled()

    await action.trigger('click')
    await flushPromises()
    expect(navigateTo).toHaveBeenCalledWith('/activities', { replace: true, external: true })
  } finally {
    wrapper.unmount()
    session = null
  }
})

it('signs out directly from the sidebar on an individual activity page', async () => {
  session = account
  navigateTo.mockClear()
  signOut.mockResolvedValueOnce({ error: null })
  const route = '/activities/puzzles/word-search'
  const wrapper = await mountSuspended(AccountNav, { route, props: { sidebar: true } })

  try {
    expect(wrapper.text()).toContain(account.user.name)
    const action = wrapper.get('button')
    expect(action.text()).toBe('Sign out')

    await action.trigger('click')
    await flushPromises()
    expect(navigateTo).toHaveBeenCalledWith(route, { replace: true, external: true })
  } finally {
    wrapper.unmount()
    session = null
  }
})
