import { useMutation, useQueryClient } from '@tanstack/react-query'
import { productSkuService } from '@/features/product-skus/services/productSkuService'
import { productSkusKeys } from '@/features/product-skus/hooks/productSkusKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateProductSkuInput,
  UpdateProductSkuInput,
  ProductSku,
  ProductSkusListParams,
  ProductSkusListResult,
} from '@/features/product-skus/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateProductSkuMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateProductSkuInput) => productSkuService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: productSkusKeys.lists() })
      notificationService.success('Product Sku created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create product sku'))
    },
  })
}

export function useUpdateProductSkuMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateProductSkuInput) => productSkuService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: productSkusKeys.detail(input.id) })
      const previousProductSku = queryClient.getQueryData<ProductSku>(productSkusKeys.detail(input.id))

      if (previousProductSku) {
        queryClient.setQueryData<ProductSku>(productSkusKeys.detail(input.id), { ...previousProductSku, ...input })
      }

      queryClient.setQueriesData<ProductSkusListResult>({ queryKey: productSkusKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousProductSku }
    },
    onError: (error, input, context) => {
      if (context?.previousProductSku) {
        queryClient.setQueryData(productSkusKeys.detail(input.id), context.previousProductSku)
      }
      void queryClient.invalidateQueries({ queryKey: productSkusKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update product sku'))
    },
    onSuccess: (updatedProductSku) => {
      queryClient.setQueryData(productSkusKeys.detail(updatedProductSku.id), updatedProductSku)
      notificationService.success('Product Sku updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: productSkusKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: productSkusKeys.lists() })
    },
  })
}

export function useDeleteProductSkuMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => productSkuService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: productSkusKeys.lists() })
      notificationService.success('Product Sku deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete product sku'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadProductSkuBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadProductSkusImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await productSkuService.downloadImportTemplate(format)
      downloadProductSkuBlob(blob, `product-skus-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportProductSkuMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => productSkuService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: productSkusKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import product skus'))
    },
  })
}

export function useExportProductSkusExcel() {
  return useMutation({
    mutationFn: async (params: ProductSkusListParams) => {
      const blob = await productSkuService.exportExcel(params)
      downloadProductSkuBlob(blob, 'product-skus.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export product skus'))
    },
  })
}
