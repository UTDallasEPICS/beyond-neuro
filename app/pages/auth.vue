<script setup lang="ts">
  import { z } from 'zod'
  import { authClient } from '~/utils/auth-client'

  definePageMeta({ layout: 'activity' })
  useHead({ title: 'Sign in | BeyondNeuro' })

  const { data: session } = await useFetch<typeof authClient.$Infer.Session | null>(
    '/api/auth/get-session'
  )
  if (session.value?.user.name.trim()) {
    await navigateTo('/activities/', { replace: true })
  }

  const step = ref<'email' | 'code' | 'name'>(session.value ? 'name' : 'email')
  const values = reactive({ email: '', code: '', name: '' })
  const busy = ref(false)
  const errorMessage = ref('')
  const fieldInvalid = ref(false)
  const input = useTemplateRef<HTMLInputElement>('input')
  const emailSchema = z.email()
  const focusClass =
    'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--bn-navy)]'

  const fields = {
    email: { label: 'Email address', submit: 'Send code', pending: 'Requesting a code' },
    code: { label: 'Sign-in code', submit: 'Continue', pending: 'Checking your code' },
    name: {
      label: 'Name or nickname',
      submit: 'Save name and continue',
      pending: 'Saving your name',
    },
  }

  onMounted(() => {
    if (step.value === 'name') input.value?.focus()
  })

  function clearError() {
    errorMessage.value = ''
    fieldInvalid.value = false
  }

  async function changeStep(next: typeof step.value) {
    step.value = next
    values.code = ''
    clearError()
    await nextTick()
    input.value?.focus()
  }

  async function handleSubmit() {
    if (busy.value) return
    clearError()

    const address = values.email.trim()
    const otp = values.code.trim()
    const displayName = values.name.trim()
    const currentStep = step.value

    const validationError = {
      email: !emailSchema.safeParse(address).success
        ? 'Enter a valid email address, such as name@example.com.'
        : '',
      code: !/^\d{6}$/.test(otp) ? 'Enter the six-digit code from your email.' : '',
      name:
        !displayName || displayName.length > 100
          ? 'Enter a name or nickname of 100 characters or fewer.'
          : '',
    }[currentStep]

    if (validationError) {
      fieldInvalid.value = true
      errorMessage.value = validationError
      input.value?.focus()
      return
    }

    busy.value = true
    const failure = {
      email: 'We could not send a code. Please try again.',
      code: 'We could not sign you in. Check your code or request a new one.',
      name: 'We could not save your name. Please try again.',
    }[currentStep]

    try {
      if (currentStep === 'email') {
        const { error } = await authClient.emailOtp.sendVerificationOtp({
          email: address,
          type: 'sign-in',
        })
        if (error) {
          errorMessage.value = failure
          return
        }
        values.email = address
        await changeStep('code')
        return
      }

      if (currentStep === 'code') {
        const { data, error } = await authClient.signIn.emailOtp({ email: address, otp })
        if (error || !data) {
          errorMessage.value = failure
          return
        }
        if (!data.user.name.trim()) {
          await changeStep('name')
          return
        }
      } else {
        const { error } = await authClient.updateUser({ name: displayName })
        if (error) {
          errorMessage.value = failure
          return
        }
      }

      await navigateTo('/activities/', { replace: true, external: true })
    } catch {
      errorMessage.value = failure
    } finally {
      busy.value = false
    }
  }
</script>

<template>
  <main class="bn-font-body mx-auto max-w-lg px-4 py-10 sm:px-6 sm:py-16">
    <NuxtLink
      to="/"
      :class="[
        focusClass,
        'mb-5 inline-flex min-h-12 items-center rounded-lg px-2 font-semibold underline',
      ]"
    >
      Back to BeyondNeuro
    </NuxtLink>

    <section
      aria-labelledby="sign-in-heading"
      class="rounded-3xl border border-[var(--bn-border)] bg-white p-5 sm:p-8"
    >
      <h1 id="sign-in-heading" class="bn-font-display text-3xl font-bold">
        {{ step === 'name' ? 'Your name' : 'Sign in' }}
      </h1>

      <form novalidate class="mt-3 space-y-4" @submit.prevent="handleSubmit">
        <p id="auth-help" class="text-lg wrap-anywhere text-[var(--bn-muted)]">
          <template v-if="step === 'email'">
            Enter your email to sign in or create a BeyondNeuro account.
          </template>
          <template v-else-if="step === 'code'">
            Check {{ values.email }} for a six-digit code. You can paste it below.
          </template>
          <template v-else>
            We’ll show this name at the top of BeyondNeuro. You can use a nickname.
          </template>
        </p>

        <div class="space-y-2">
          <label :for="'auth-' + step" class="block text-lg font-semibold">{{
            fields[step].label
          }}</label>
          <input
            :id="'auth-' + step"
            :key="step"
            ref="input"
            v-model="values[step]"
            :type="step === 'email' ? 'email' : 'text'"
            :inputmode="step === 'code' ? 'numeric' : undefined"
            :autocomplete="
              step === 'email' ? 'email' : step === 'code' ? 'one-time-code' : 'nickname'
            "
            :maxlength="step === 'name' ? 100 : undefined"
            required
            :readonly="busy"
            :aria-invalid="fieldInvalid || undefined"
            :aria-describedby="errorMessage ? 'auth-help auth-error' : 'auth-help'"
            class="min-h-14 w-full rounded-xl border border-[var(--bn-muted)] bg-white px-4 text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--bn-navy)]"
            @input="clearError"
          />
        </div>

        <p id="auth-error" role="alert" class="font-medium text-red-800">{{ errorMessage }}</p>
        <p role="status" class="sr-only">{{ busy ? fields[step].pending : '' }}</p>
        <UButton
          type="submit"
          :loading="busy"
          :class="[
            focusClass,
            'min-h-14 w-full justify-center rounded-xl bg-[var(--bn-navy)] text-lg text-white hover:bg-[var(--bn-sidebar)]',
          ]"
        >
          {{ fields[step].submit }}
        </UButton>
        <button
          v-if="step === 'code'"
          type="button"
          :disabled="busy"
          :class="[focusClass, 'min-h-12 rounded-lg px-2 text-left font-semibold underline']"
          @click="changeStep('email')"
        >
          Change email or request a new code
        </button>
      </form>
    </section>
  </main>
</template>
