export const IMAGE_LIBRARY_URL = '/image-libraries'
export const FORM_UPLOADS_URL = '/forms/uploads'
export const IMAGE_UPLOAD_ACCEPT = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
export const FILE_UPLOAD_ACCEPT = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt', '.ppt', '.pptx', '.zip']

export function canonicalFieldType(type: string): string {
  if (type === 'cascading-select') return 'cascading_select'
  if (type === 'multiselect') return 'multi-select'
  if (type === 'multi-images') return 'multi-image'
  if (type === 'multi-files') return 'multi-file'
  return type
}

export function isMultiSelectType(type: string): boolean {
  return type === 'multi-select' || type === 'multiselect'
}

export function isMultiImageType(type: string): boolean {
  return type === 'multi-image' || type === 'multi-images'
}

export function isMultiFileType(type: string): boolean {
  return type === 'multi-file' || type === 'multi-files'
}

export function isUploadFieldType(type: string): boolean {
  return type === 'file' || isMultiImageType(type) || isMultiFileType(type)
}
