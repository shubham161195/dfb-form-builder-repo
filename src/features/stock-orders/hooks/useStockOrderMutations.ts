import { useMutation, useQueryClient } from '@tanstack/react-query'
import { stockOrderService } from '@/features/stock-orders/services/stockOrderService'
import { stockOrdersKeys } from '@/features/stock-orders/hooks/stockOrdersKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateStockOrderInput,
  UpdateStockOrderInput,
  StockOrder,
  StockOrdersListParams,
  StockOrdersListResult,
} from '@/features/stock-orders/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateStockOrderMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateStockOrderInput) => stockOrderService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: stockOrdersKeys.lists() })
      notificationService.success('Stock Order created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create stock order'))
    },
  })
}

export function useUpdateStockOrderMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateStockOrderInput) => stockOrderService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: stockOrdersKeys.detail(input.id) })
      const previousStockOrder = queryClient.getQueryData<StockOrder>(stockOrdersKeys.detail(input.id))

      if (previousStockOrder) {
        queryClient.setQueryData<StockOrder>(stockOrdersKeys.detail(input.id), { ...previousStockOrder, ...input })
      }

      queryClient.setQueriesData<StockOrdersListResult>({ queryKey: stockOrdersKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousStockOrder }
    },
    onError: (error, input, context) => {
      if (context?.previousStockOrder) {
        queryClient.setQueryData(stockOrdersKeys.detail(input.id), context.previousStockOrder)
      }
      void queryClient.invalidateQueries({ queryKey: stockOrdersKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update stock order'))
    },
    onSuccess: (updatedStockOrder) => {
      queryClient.setQueryData(stockOrdersKeys.detail(updatedStockOrder.id), updatedStockOrder)
      notificationService.success('Stock Order updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: stockOrdersKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: stockOrdersKeys.lists() })
    },
  })
}

export function useDeleteStockOrderMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => stockOrderService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: stockOrdersKeys.lists() })
      notificationService.success('Stock Order deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete stock order'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadStockOrderBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadStockOrdersImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await stockOrderService.downloadImportTemplate(format)
      downloadStockOrderBlob(blob, `stock-orders-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportStockOrderMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => stockOrderService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: stockOrdersKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import stock orders'))
    },
  })
}

export function useExportStockOrdersExcel() {
  return useMutation({
    mutationFn: async (params: StockOrdersListParams) => {
      const blob = await stockOrderService.exportExcel(params)
      downloadStockOrderBlob(blob, 'stock-orders.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export stock orders'))
    },
  })
}
