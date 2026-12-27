<template>
  <section class="conversion-settings options-section" aria-labelledby="options-heading">
    <h2 id="options-heading" class="settings-title">{{ t('conversion.title') }}</h2>

    <!-- Format Selection -->
    <div class="setting-group eq-codec">
      <label for="format-select" class="setting-label">{{ t('conversion.format') }}:</label>
      <select
        id="format-select"
        v-model="audioStore.currentFormat"
        class="setting-select"
        :disabled="audioStore.isConverting"
      >
        <option value="mp3">MP3</option>
        <option value="wav">WAV</option>
        <option value="flac">FLAC</option>
        <option value="ogg">OGG</option>
        <option value="aac">AAC</option>
        <option value="m4a">M4A</option>
        <option value="opus">OPUS</option>
        <option value="aiff">AIFF</option>
        <option value="wma">WMA</option>
      </select>
    </div>

    <!-- Quality Slider auf der Metallplatte -->
    <div class="setting-group eq-plate">
      <div class="eq-plate-top">
        <label for="quality-slider" class="setting-label">
          {{ t('conversion.quality') }}: <strong>{{ qualityLabel }}</strong>
        </label>
        <span class="quality-info eq-plate-value">{{ qualityInfo }}</span>
      </div>
      <div class="quality-control eq-fader-wrap">
        <span class="eq-fader-ticks" aria-hidden="true">
          <i v-for="tick in QUALITY_MAX" :key="tick"></i>
        </span>
        <input
          id="quality-slider"
          v-model.number="audioStore.currentQuality"
          type="range"
          :min="QUALITY_MIN"
          :max="QUALITY_MAX"
          class="quality-slider eq-fader"
          :style="{ '--fill': fillPercent }"
          :disabled="audioStore.isConverting"
        />
      </div>
      <div class="quality-markers eq-plate-scale" aria-hidden="true">
        <span
          v-for="level in QUALITY_LEVELS"
          :key="level.key"
          :class="{ 'is-active': level.key === qualityLevel }"
          :style="{ left: level.position }"
        >
          {{ t(`conversion.qualityLevels.${level.key}`) }}
        </span>
      </div>
    </div>

    <div class="options-footer">
      <span class="format-chip" role="status" aria-live="polite">
        {{
          t('console.output', {
            format: audioStore.currentFormat.toUpperCase(),
            quality: qualityLabel,
          })
        }}
      </span>
      <p class="format-hint">{{ formatHint }}</p>
    </div>

    <!-- Convert Button -->
    <button
      class="btn btn-primary btn-lg btn-block btn-convert"
      :disabled="audioStore.isConverting || !hasPendingFiles"
      @click="startConversion"
    >
      <svg
        v-if="audioStore.isConverting"
        class="ds-spin"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
      </svg>
      {{ convertLabel }}
    </button>

    <!-- Cancel Button: nur während einer laufenden Konvertierung sichtbar -->
    <button
      v-if="audioStore.isConverting"
      class="btn btn-danger btn-block btn-cancel"
      :disabled="audioStore.isCancelling"
      @click="cancelConversion"
    >
      {{ audioStore.isCancelling ? t('conversion.cancelling') : t('conversion.cancel') }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAudioStore } from '@/stores/audioStore'
import { useToast } from '@/composables/useToast'
import { describeQuality } from '@/config/codecProfiles'

const { t } = useI18n()
const audioStore = useAudioStore()
const { showToast } = useToast()

const formatHint = computed(() => {
  return t(`conversion.formatHints.${audioStore.currentFormat}`)
})

const hasPendingFiles = computed(() => {
  return audioStore.audioFiles.some((f) => f.status === 'pending' || f.status === 'error')
})

const QUALITY_MIN = 1
const QUALITY_MAX = 10

type QualityLevel = 'low' | 'medium' | 'high' | 'maximum'

/** Position eines Reglerwerts auf der Skala in Prozent. */
function scalePosition(value: number): string {
  return `${((value - QUALITY_MIN) / (QUALITY_MAX - QUALITY_MIN)) * 100}%`
}

/** Skalenbeschriftung: jede Stufe steht an ihrem ersten Reglerwert, Maximum am Ende. */
const QUALITY_LEVELS: ReadonlyArray<{ key: QualityLevel; position: string }> = [
  { key: 'low', position: scalePosition(1) },
  { key: 'medium', position: scalePosition(4) },
  { key: 'high', position: scalePosition(7) },
  { key: 'maximum', position: scalePosition(10) },
]

const qualityLevel = computed((): QualityLevel => {
  const quality = audioStore.currentQuality
  if (quality <= 3) return 'low'
  if (quality <= 6) return 'medium'
  if (quality <= 8) return 'high'
  return 'maximum'
})

const qualityLabel = computed(() => t(`conversion.qualityLevels.${qualityLevel.value}`))

/** Gefüllter Teil der Reglerschiene. */
const fillPercent = computed((): string => scalePosition(audioStore.currentQuality))

const convertLabel = computed((): string => {
  if (audioStore.isPreparing) return t('conversion.preparing')
  return audioStore.isConverting ? t('conversion.converting') : t('conversion.convert')
})

const qualityInfo = computed((): string =>
  describeQuality(audioStore.currentFormat, audioStore.currentQuality)
)

/** Abschlussmeldung: „Fertig!“ nur, wenn alle Dateien des Laufs gelungen sind. */
function showResultToast(completed: number, failed: number): void {
  if (failed === 0) {
    if (completed > 0) showToast('success', t('toast.conversionComplete'))
  } else if (completed === 0) {
    showToast('error', t('toast.conversionFailed'))
  } else {
    showToast('warning', t('status.completedOf', { completed, total: completed + failed }))
  }
}

async function startConversion(): Promise<void> {
  try {
    const { cancelled } = await audioStore.convertAllFiles()
    if (cancelled) {
      showToast('info', t('toast.conversionCancelled'))
    } else {
      showResultToast(audioStore.lastRunCompleted, audioStore.lastRunFailed)
    }
    const fallbacks = audioStore.lastRunServerFallbacks
    if (fallbacks > 0) {
      showToast('info', t('toast.serverFallback', { count: fallbacks }, fallbacks))
    }
  } catch (error) {
    showToast('error', t('toast.conversionFailed'), {
      message: (error as Error).message,
    })
  }
}

function cancelConversion(): void {
  audioStore.cancelConversion()
}
</script>

<style scoped>
/* Panel (UiPanel) */
.conversion-settings {
  padding: var(--ds-space-4) var(--ds-space-5) var(--ds-space-5);
}

.settings-title {
  margin-bottom: var(--ds-space-4);
  font-size: var(--ds-text-lg);
  font-weight: var(--ds-weight-regular);
  color: var(--ds-text);
}

.settings-grid {
  display: flex;
  flex-direction: column;
  gap: var(--ds-space-5);
  margin-bottom: var(--ds-space-5);
}

.setting-group {
  display: flex;
  flex-direction: column;
  gap: var(--ds-space-2);
}

/* Label über dem Feld: 13 px, 500, Text 2; der Wert steht im Label */
.setting-label {
  font-size: var(--ds-text-sm);
  font-weight: var(--ds-weight-regular);
  color: var(--ds-text-2);
}

.setting-label strong {
  font-weight: var(--ds-weight-regular);
  color: var(--ds-text);
}

.quality-control {
  display: flex;
  flex-direction: column;
  gap: var(--ds-space-2);
}

.quality-markers {
  display: flex;
  justify-content: space-between;
  font-size: var(--ds-text-xs);
  color: var(--ds-text-2);
}

.quality-info,
.format-hint {
  font-size: var(--ds-text-sm);
  color: var(--ds-text-2);
  font-variant-numeric: tabular-nums;
}

/* Konvertieren: die Primäraktion der Ansicht; Abbrechen textbasiert darunter */
.btn-cancel {
  margin-top: var(--ds-space-2);
}

@media (max-width: 480px) {
  .conversion-settings {
    padding: var(--ds-space-4);
  }

  .btn-convert {
    min-height: var(--ds-row-height);
  }
}
</style>
