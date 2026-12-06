<template>
  <!-- Three pixels getting smaller: an image losing weight, not detail. -->
  <svg class="app-logo" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <rect width="32" height="32" rx="8" class="app-logo__bg" />
    <rect x="5" y="12" width="10" height="10" rx="1.5" class="app-logo__pixel" />
    <rect x="17" y="15" width="7" height="7" rx="1.25" class="app-logo__pixel" />
    <rect x="26" y="18" width="4" height="4" rx="1" fill="#FFC857" />
  </svg>
</template>

<style scoped>
.app-logo {
  width: 28px;
  height: 28px;
  flex: none;
}
.app-logo__bg {
  fill: rgb(var(--v-theme-primary));
}
.app-logo__pixel {
  fill: rgb(var(--v-theme-on-primary));
}
</style>
