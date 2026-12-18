import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useBatchStore = defineStore('batch', () => {
  /**
   * While paused, nothing new starts and the images being compressed go
   * back to waiting. Not kept between visits: a fresh page always works.
   */
  const paused = ref(false)

  return { paused }
})
