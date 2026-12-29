import { useMutation, useQueryClient } from '@tanstack/react-query'
import { cafeRecipeService } from '@/features/cafe-recipes/services/cafeRecipeService'
import { cafeRecipesKeys } from '@/features/cafe-recipes/hooks/cafeRecipesKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateCafeRecipeInput,
  UpdateCafeRecipeInput,
  CafeRecipe,
  CafeRecipesListParams,
  CafeRecipesListResult,
} from '@/features/cafe-recipes/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateCafeRecipeMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateCafeRecipeInput) => cafeRecipeService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: cafeRecipesKeys.lists() })
      notificationService.success('Cafe Recipe created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create cafe recipe'))
    },
  })
}

export function useUpdateCafeRecipeMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateCafeRecipeInput) => cafeRecipeService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: cafeRecipesKeys.detail(input.id) })
      const previousCafeRecipe = queryClient.getQueryData<CafeRecipe>(cafeRecipesKeys.detail(input.id))

      if (previousCafeRecipe) {
        queryClient.setQueryData<CafeRecipe>(cafeRecipesKeys.detail(input.id), { ...previousCafeRecipe, ...input })
      }

      queryClient.setQueriesData<CafeRecipesListResult>({ queryKey: cafeRecipesKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousCafeRecipe }
    },
    onError: (error, input, context) => {
      if (context?.previousCafeRecipe) {
        queryClient.setQueryData(cafeRecipesKeys.detail(input.id), context.previousCafeRecipe)
      }
      void queryClient.invalidateQueries({ queryKey: cafeRecipesKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update cafe recipe'))
    },
    onSuccess: (updatedCafeRecipe) => {
      queryClient.setQueryData(cafeRecipesKeys.detail(updatedCafeRecipe.id), updatedCafeRecipe)
      notificationService.success('Cafe Recipe updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: cafeRecipesKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: cafeRecipesKeys.lists() })
    },
  })
}

export function useDeleteCafeRecipeMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => cafeRecipeService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: cafeRecipesKeys.lists() })
      notificationService.success('Cafe Recipe deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete cafe recipe'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadCafeRecipeBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadCafeRecipesImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await cafeRecipeService.downloadImportTemplate(format)
      downloadCafeRecipeBlob(blob, `cafe-recipes-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportCafeRecipeMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => cafeRecipeService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: cafeRecipesKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import cafe recipes'))
    },
  })
}

export function useExportCafeRecipesExcel() {
  return useMutation({
    mutationFn: async (params: CafeRecipesListParams) => {
      const blob = await cafeRecipeService.exportExcel(params)
      downloadCafeRecipeBlob(blob, 'cafe-recipes.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export cafe recipes'))
    },
  })
}
