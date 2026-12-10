<script setup lang="ts">
  import { ACTIVITY_MODULES, TAG_CLASSES, type ModuleSlug } from '~/data/activityModules'

  defineProps<{
    tag: string
    title: string
    subtitle: string
    tabsLabel: string
    tabs: Array<{ label: string; to: string }>
  }>()

  const route = useRoute()

  const related = computed(() => {
    const slug = route.path.split('/')[2] as ModuleSlug
    return (ACTIVITY_MODULES[slug]?.related ?? []).map((s) => ({
      slug: s,
      to: `/activities/${s}`,
      ...ACTIVITY_MODULES[s],
    }))
  })
</script>

<template>
  <div class="bn-font-body flex min-h-screen flex-col bg-[var(--bn-cream)] lg:flex-row">
    <ActivitiesActivityModuleSidebar />

    <main class="flex-1 overflow-x-hidden">
      <div class="mx-auto w-full max-w-[900px] px-4 py-8 sm:px-8 lg:px-[60px] lg:py-[60px]">
        <header class="max-w-[800px]">
          <span
            class="inline-flex rounded-md bg-[var(--bn-peach)] px-3 py-1.5 text-lg font-bold tracking-wide text-orange-800 uppercase"
          >
            {{ tag }}
          </span>
          <h1
            class="bn-font-display mt-2 text-3xl font-bold text-[var(--bn-navy)] sm:text-[40px] sm:leading-[48px]"
          >
            {{ title }}
          </h1>
          <p class="mt-2 text-lg text-[var(--bn-navy)] sm:text-[19px] sm:leading-[29px]">
            {{ subtitle }}
          </p>
        </header>

        <nav class="mt-8" :aria-label="tabsLabel">
          <ul class="flex list-none flex-wrap gap-3 p-0">
            <li v-for="tab in tabs" :key="tab.to">
              <NuxtLink
                :to="tab.to"
                class="flex min-h-[56px] items-center rounded-full border-2 px-6 py-3 text-lg font-semibold focus-visible:ring-4 focus-visible:ring-[var(--bn-navy)] focus-visible:ring-offset-4 focus-visible:outline-none"
                :class="
                  route.path === tab.to
                    ? 'border-[var(--bn-navy)] bg-[var(--bn-navy)] text-white'
                    : 'border-[var(--bn-border)] bg-white text-[var(--bn-navy)] hover:border-orange-700'
                "
                :aria-current="route.path === tab.to ? 'page' : undefined"
              >
                {{ tab.label }}
              </NuxtLink>
            </li>
          </ul>
        </nav>

          <div class="mt-8 max-w-[900px]">
            <slot />
          </div>
        </section>

        <hr class="my-12 border-0 border-t border-[var(--bn-border)]" />

        <!-- Related Modules -->
        <section aria-labelledby="related-title" class="pb-8">
          <h2 id="related-title" class="bn-font-display text-2xl font-bold text-[var(--bn-navy)]">
            Related Modules
          </h2>
          <div class="mt-6 grid gap-6 md:grid-cols-3">
            <article
              v-for="other in related"
              :key="other.slug"
              class="flex flex-col gap-5 rounded-[20px] border border-[var(--bn-border)] bg-white p-7"
            >
              <span
                class="inline-flex w-fit rounded-md px-3 py-1.5 text-lg font-bold uppercase"
                :class="TAG_CLASSES[other.tag]"
              >
                {{ other.tag }}
              </span>
              <div class="flex flex-col gap-3">
                <h3 class="bn-font-display text-[22px] font-bold text-[var(--bn-navy)]">
                  {{ other.title }}
                </h3>
                <p class="text-lg leading-normal text-[var(--bn-muted)]">
                  {{ other.summary }}
                </p>
              </div>
              <NuxtLink
                :to="other.to"
                class="mt-auto flex min-h-[56px] w-full items-center justify-center rounded-[10px] border-[1.5px] border-[var(--bn-navy)] text-lg font-bold text-[var(--bn-navy)] hover:bg-[var(--bn-peach)] focus-visible:ring-4 focus-visible:ring-[var(--bn-navy)] focus-visible:outline-none"
              >
                Explore Module<span class="sr-only">: {{ other.title }}</span>
              </NuxtLink>
            </article>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>
