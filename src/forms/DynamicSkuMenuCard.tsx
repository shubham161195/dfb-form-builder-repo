import { useQuery } from '@tanstack/react-query'
import { useFieldArray, useFormContext } from 'react-hook-form'
import { Button } from '@/components/shared/Button'
import { Input } from '@/components/shared/Input'
import { Select } from '@/components/shared/Select'
import { fetchFieldOptions, fetchRecordDetail } from '@/services/dynamicFieldOptionsService'
import type { DynamicFieldConfig, DynamicSkuMenuCardConfig, SkuVariation } from '@/forms/dynamicFormTypes'
import styles from './DynamicSkuMenuCard.module.css'

type DynamicSkuMenuCardProps = {
  field: DynamicFieldConfig
}

/** Reads `config.variationsKey` (default 'sku_types') off a fetched SKU detail record and maps
 * each entry to a plain {name, price}, tolerating whatever key names the API uses for those via
 * `variationNameKey`/`variationPriceKey`. */
function extractVariations(detail: unknown, config: DynamicSkuMenuCardConfig): SkuVariation[] {
  if (!detail || typeof detail !== 'object') {
    return []
  }

  const record = detail as Record<string, unknown>
  const raw = record[config.variationsKey ?? 'sku_types']
  if (!Array.isArray(raw)) {
    return []
  }

  const nameKey = config.variationNameKey ?? 'name'
  const priceKey = config.variationPriceKey ?? 'price'

  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => ({ name: String(item[nameKey] ?? ''), price: Number(item[priceKey] ?? 0) }))
    .filter((variation) => variation.name)
}

type MenuCardItemRowProps = {
  itemPath: string
  config: DynamicSkuMenuCardConfig
  skuOptions: { label: string; value: string }[]
  skuOptionsLoading: boolean
  onRemove: () => void
}

function MenuCardItemRow({ itemPath, config, skuOptions, skuOptionsLoading, onRemove }: MenuCardItemRowProps) {
  const form = useFormContext()
  const skuId = String(form.watch(`${itemPath}.sku_id`) ?? '')
  const selectedVariations: SkuVariation[] = form.watch(`${itemPath}.sku_type`) ?? []

  // Keyed on the resolved detail URL (not just the id) so a different skuDetailUrl template
  // between forms never collides in the query cache.
  const detailUrl = skuId ? config.skuDetailUrl.replace('{id}', encodeURIComponent(skuId)) : ''
  const detailQuery = useQuery({
    queryKey: ['dynamic-sku-menu-card-detail', detailUrl],
    queryFn: () => fetchRecordDetail(detailUrl),
    enabled: Boolean(detailUrl),
  })

  const variations = detailQuery.data ? extractVariations(detailQuery.data, config) : []

  function handleSkuChange(nextSkuId: string) {
    const label = skuOptions.find((option) => option.value === nextSkuId)?.label ?? ''
    // Changing the SKU invalidates whatever variations were checked for the previous one.
    form.setValue(`${itemPath}.sku_id`, nextSkuId, { shouldDirty: true, shouldValidate: true })
    form.setValue(`${itemPath}.sku_name`, label, { shouldDirty: true })
    form.setValue(`${itemPath}.sku_type`, [], { shouldDirty: true, shouldValidate: true })
  }

  function toggleVariation(variation: SkuVariation, checked: boolean) {
    const next = checked
      ? [...selectedVariations, { name: variation.name, price: variation.price }]
      : selectedVariations.filter((entry) => entry.name !== variation.name)
    form.setValue(`${itemPath}.sku_type`, next, { shouldDirty: true, shouldValidate: true })
  }

  function updatePrice(variationName: string, price: number) {
    const next = selectedVariations.map((entry) => (entry.name === variationName ? { ...entry, price } : entry))
    form.setValue(`${itemPath}.sku_type`, next, { shouldDirty: true, shouldValidate: true })
  }

  return (
    <div className={styles.item}>
      <div className={styles.itemHeader}>
        <Select
          value={skuId}
          onChange={(event) => handleSkuChange(event.target.value)}
          disabled={skuOptionsLoading}
          aria-label="SKU"
        >
          <option value="">{skuOptionsLoading ? 'Loading SKUs…' : 'Select a SKU'}</option>
          {skuOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <Button type="button" variant="danger" size="sm" onClick={onRemove}>
          Remove
        </Button>
      </div>

      {skuId ? (
        <div className={styles.variations}>
          {detailQuery.isLoading ? (
            <p>Loading variations…</p>
          ) : detailQuery.isError ? (
            <p>Unable to load this SKU&apos;s variations.</p>
          ) : variations.length === 0 ? (
            <p>This SKU has no variations.</p>
          ) : (
            variations.map((variation) => {
              const checkedEntry = selectedVariations.find((entry) => entry.name === variation.name)
              const checked = Boolean(checkedEntry)

              return (
                <label key={variation.name} className={styles.variationRow}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) => toggleVariation(variation, event.target.checked)}
                  />
                  <span className={styles.variationName}>{variation.name}</span>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    disabled={!checked}
                    value={checkedEntry ? checkedEntry.price : variation.price}
                    onChange={(event) => updatePrice(variation.name, Number(event.target.value))}
                    className={styles.variationPrice}
                  />
                </label>
              )
            })
          )}
        </div>
      ) : null}
    </div>
  )
}

/**
 * Renders a 'sku-menu-card' field: a repeatable list of menu items, each built by picking a SKU
 * (shared dropdown options, fetched once) and then checking off which of that SKU's variations
 * belong on the menu, with an editable price per checked variation (defaulting to the
 * variation's own price). Stored value per item is `{ sku_id, sku_name, sku_type: [{name,
 * price}, ...] }` — `sku_type` only ever contains the checked variations, matching the shape the
 * real API expects for a menu card.
 */
export function DynamicSkuMenuCard({ field }: DynamicSkuMenuCardProps) {
  const form = useFormContext()
  const config = field.skuMenuCard
  if (!config) {
    throw new Error(`DynamicSkuMenuCard rendered for field "${field.name}" without a skuMenuCard config`)
  }

  const { fields: items, append, remove } = useFieldArray({ control: form.control, name: field.name })

  const skuOptionsQuery = useQuery({
    queryKey: ['dynamic-sku-menu-card-skus', config.skuSource.url],
    queryFn: () => fetchFieldOptions(config.skuSource),
  })
  const skuOptions = skuOptionsQuery.data ?? []

  return (
    <div>
      {items.map((item, index) => (
        <MenuCardItemRow
          key={item.id}
          itemPath={`${field.name}.${index}`}
          config={config}
          skuOptions={skuOptions}
          skuOptionsLoading={skuOptionsQuery.isLoading}
          onRemove={() => remove(index)}
        />
      ))}

      <Button type="button" variant="secondary" onClick={() => append({ sku_id: '', sku_name: '', sku_type: [] })}>
        + Add item
      </Button>
    </div>
  )
}
