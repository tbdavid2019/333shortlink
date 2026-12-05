<script setup>
import errorImage from './assets/images/404.svg?raw'

const props = defineProps({
  error: {
    type: Object,
    default: () => ({}),
  },
})

const isNotFound = computed(() => !props.error?.statusCode || props.error.statusCode === 404)
</script>

<template>
  <NuxtLayout name="default">
    <a
      v-if="isNotFound"
      class="
        mx-auto flex h-full w-full max-w-[600px] items-center justify-center
        [&_svg]:w-full
      "
      href="/"
      v-html="errorImage"
    />
    <div
      v-else
      class="
        mx-auto flex h-full max-w-lg flex-col items-center justify-center py-16
        text-center
      "
    >
      <p class="text-5xl font-black text-foreground">
        {{ error?.statusCode || 500 }}
      </p>
      <p class="mt-3 text-base text-muted-foreground">
        {{ error?.statusMessage || error?.message || 'Unexpected error' }}
      </p>
      <Button class="mt-6" as-child>
        <a href="/">
          Back to Home
        </a>
      </Button>
    </div>
  </NuxtLayout>
</template>
