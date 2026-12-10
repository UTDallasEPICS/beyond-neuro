<script setup lang="ts">
  import { authClient } from '~/utils/auth-client'

  defineProps<{ sidebar?: boolean }>()

  const { data: session } = await useFetch<typeof authClient.$Infer.Session | null>(
    '/api/auth/get-session',
    { key: 'account-nav-session' }
  )
  const route = useRoute()
  const displayName = computed(() => session.value?.user.name.trim() || '')
  const initial = computed(() => Array.from(displayName.value)[0]?.toLocaleUpperCase() || '?')
  const modalOpen = ref(false)
  const signingOut = ref(false)
  const signOutError = ref('')
  const focusClass =
    'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--bn-navy)]'
  const sidebarFocusClass =
    'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white'
  const accountActionClass =
    'inline-flex min-h-12 items-center rounded-lg px-2 text-base font-semibold text-white underline decoration-white/60 underline-offset-4 hover:bg-white/10 hover:decoration-white'

  async function signOut() {
    if (signingOut.value) return

    signOutError.value = ''
    signingOut.value = true
    try {
      const { error } = await authClient.signOut()
      if (error) {
        signOutError.value = 'We couldn’t sign you out. Please try again.'
        return
      }

      await navigateTo(route.fullPath, { replace: true, external: true })
    } catch {
      signOutError.value = 'We couldn’t sign you out. Please try again.'
    } finally {
      signingOut.value = false
    }
  }
</script>

<template>
  <div
    v-if="sidebar && session"
    class="bn-font-body mt-2 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 rounded-2xl border border-white/25 bg-white/10 px-3 pt-3 pb-1 text-white"
  >
    <span
      aria-hidden="true"
      class="grid size-11 place-items-center rounded-full bg-[var(--bn-peach)] text-lg font-bold text-[var(--bn-sidebar)]"
    >
      {{ initial }}
    </span>
    <div class="min-w-0">
      <p class="px-2 pt-0.5 text-lg font-bold wrap-anywhere">
        {{ displayName || 'Your account' }}
      </p>
      <div class="flex flex-wrap">
        <NuxtLink v-if="!displayName" to="/auth" :class="[sidebarFocusClass, accountActionClass]">
          Add your name
        </NuxtLink>
        <UButton
          type="button"
          variant="ghost"
          :loading="signingOut"
          :class="[sidebarFocusClass, accountActionClass]"
          @click="signOut"
        >
          Sign out
        </UButton>
      </div>
    </div>
    <p role="alert" class="col-span-2 text-sm wrap-anywhere text-red-200">{{ signOutError }}</p>
    <p role="status" class="sr-only">{{ signingOut ? 'Signing out' : '' }}</p>
  </div>
  <UModal
    v-else-if="session"
    v-model:open="modalOpen"
    title="Your account"
    :ui="{
      content: 'bg-white',
      title: 'bn-font-display text-[var(--bn-navy)]',
      close:
        'min-h-12 min-w-12 justify-center text-[var(--bn-navy)] hover:bg-[var(--bn-peach)] focus-visible:outline-2 focus-visible:outline-[var(--bn-navy)]',
    }"
  >
    <button
      type="button"
      :class="[
        focusClass,
        'inline-flex min-h-14 max-w-full items-center gap-3 rounded-full border border-[var(--bn-navy)] bg-white py-2 pr-4 pl-2 text-left font-semibold text-[var(--bn-navy)] hover:bg-[var(--bn-peach)]',
      ]"
    >
      <span
        aria-hidden="true"
        class="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--bn-navy)] text-base text-white"
      >
        {{ initial }}
      </span>
      <span class="min-w-0 wrap-anywhere">{{ displayName || 'Account' }}</span>
      <UIcon name="i-lucide-chevron-down" aria-hidden="true" class="size-5 shrink-0" />
    </button>

    <template #body>
      <div class="bn-font-body space-y-4 text-[var(--bn-navy)]">
        <dl class="space-y-3">
          <div v-if="displayName">
            <dt class="font-semibold">Name</dt>
            <dd class="wrap-anywhere">{{ displayName }}</dd>
          </div>
          <div>
            <dt class="font-semibold">Signed in as</dt>
            <dd class="wrap-anywhere">{{ session.user.email }}</dd>
          </div>
        </dl>
        <NuxtLink
          v-if="!displayName && !signingOut"
          to="/auth"
          :class="[
            focusClass,
            'inline-flex min-h-12 items-center rounded-lg px-2 font-semibold underline',
          ]"
        >
          Add your name
        </NuxtLink>
        <p role="alert" class="font-medium text-red-800">{{ signOutError }}</p>
        <p role="status" class="sr-only">{{ signingOut ? 'Signing out' : '' }}</p>
        <UButton
          type="button"
          :loading="signingOut"
          :class="[
            focusClass,
            'min-h-12 rounded-xl bg-[var(--bn-navy)] px-5 text-white hover:bg-[var(--bn-sidebar)]',
          ]"
          @click="signOut"
        >
          Sign out
        </UButton>
      </div>
    </template>
  </UModal>
  <NuxtLink
    v-else
    to="/auth"
    :class="[
      sidebar
        ? 'bn-font-body mt-2 flex min-h-12 w-full items-center justify-center rounded-xl border-2 border-white bg-white px-4 py-2 text-lg font-bold text-[var(--bn-sidebar)] hover:bg-[var(--bn-peach)] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[var(--bn-sidebar)]'
        : [
            focusClass,
            'bn-font-body inline-flex min-h-14 items-center justify-center rounded-full bg-[var(--bn-navy)] px-6 text-lg font-bold text-white shadow-sm hover:bg-[var(--bn-sidebar)]',
          ],
    ]"
  >
    Log in
  </NuxtLink>
</template>
