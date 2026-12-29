import { localCampaignsApi } from '@/features/local-campaigns/api/localCampaignsApi'
import type { CreateLocalCampaignInput, UpdateLocalCampaignInput, LocalCampaignsListParams } from '@/features/local-campaigns/types'

export const localCampaignService = {
  list: (params: LocalCampaignsListParams) => localCampaignsApi.list(params),
  activeList: (params: LocalCampaignsListParams) => localCampaignsApi.activeList(params),
  getById: (id: string) => localCampaignsApi.getById(id),
  create: (input: CreateLocalCampaignInput) => localCampaignsApi.create(input),
  update: (input: UpdateLocalCampaignInput) => localCampaignsApi.update(input),
  remove: (id: string) => localCampaignsApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => localCampaignsApi.downloadImportTemplate(format),
  importFile: (file: File) => localCampaignsApi.importFile(file),
  exportExcel: (params: LocalCampaignsListParams) => localCampaignsApi.exportExcel(params),
}
