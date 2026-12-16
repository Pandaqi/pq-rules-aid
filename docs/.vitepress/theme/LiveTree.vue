<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue"
import { LOCALES, localeInfo } from "../../../src/i18n/registry"
import { docsTrees } from "./trees"
import "../../../src/theme/style.css"

type RulesAidInstance = import("../../../src/entries/index").RulesAid
type RulesAidModule = typeof import("../../../src/entries/index")

const props = withDefaults(
  defineProps<{
    tree?: string
    height?: string
    brief?: boolean
    locale?: string
  }>(),
  {
    tree: "wingspan-turn",
    height: "480px",
    brief: true,
    locale: "en",
  },
)

const host = ref<HTMLElement | null>(null)
const language = ref(props.locale)
let instance: RulesAidInstance | undefined
let api: RulesAidModule | undefined
let destroyed = false

async function ensureApi(): Promise<RulesAidModule> {
  if (!api) api = await import("../../../src/entries/index")
  return api
}

async function mount(): Promise<void> {
  const module = await ensureApi()
  if (destroyed || !host.value) return
  instance?.destroy()
  await module.loadMessages(language.value).catch(() => undefined)
  instance = new module.RulesAid(host.value, {
    text: docsTrees[props.tree] ?? docsTrees["wingspan-turn"],
    locale: language.value,
    theme: "pandaqi",
    direction: "down",
    height: props.height,
    brief: props.brief,
    loopbacks: "auto",
    persist: false,
    toolbar: true,
    settings: true,
  })
}

async function changeLanguage(event: Event): Promise<void> {
  const code = (event.target as HTMLSelectElement).value
  language.value = code
  const module = await ensureApi()
  await module.loadMessages(code).catch(() => undefined)
  instance?.setLocale(code)
}

onMounted(() => {
  void mount()
})

onBeforeUnmount(() => {
  destroyed = true
  instance?.destroy()
})

watch(
  () => [props.tree, props.height, props.brief],
  () => {
    void mount()
  },
)
</script>

<template>
  <div class="docs-live-tree">
    <div class="docs-live-bar">
      <span class="docs-live-label">Live tree. Click Play, zoom, or open Display to try it.</span>
      <label class="docs-live-select">
        <span>Interface language</span>
        <select :value="language" aria-label="Interface language" @change="changeLanguage">
          <option v-for="code in LOCALES" :key="code" :value="code">
            {{ localeInfo[code]?.name ?? code }}
          </option>
        </select>
      </label>
    </div>
    <div ref="host" class="docs-live-host" :style="{ height: props.height }"></div>
  </div>
</template>

<style scoped>
.docs-live-tree {
  margin: 1.5rem 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  overflow: hidden;
}

.docs-live-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.65rem 0.9rem;
  border-bottom: 1px solid var(--vp-c-divider);
  font-size: 0.82rem;
}

.docs-live-label {
  color: var(--vp-c-text-2);
}

.docs-live-select {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  color: var(--vp-c-text-2);
}

.docs-live-select select {
  padding: 0.25rem 0.45rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font: inherit;
}

.docs-live-host {
  width: 100%;
  padding: 0.6rem;
  box-sizing: border-box;
}
</style>
