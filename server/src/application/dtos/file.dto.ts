import type { FileMetadata } from '@prisma/client';
import type { FileStatus } from '@application/databases/prisma/sqlite-enums';

function toApiStatus(status: FileStatus): 'active' | 'inactive' | 'deleted' {
  if (status === 'INACTIVE') {
    return 'inactive';
  }
  if (status === 'DELETED') {
    return 'deleted';
  }
  return 'active';
}

export class FileResponseDTO {
  id: number;
  original_name: string;
  mime_type: string;
  size: number;
  url: string;
  category: string | null;
  description: string | null;
  status: 'active' | 'inactive' | 'deleted';

  constructor(record: FileMetadata) {
    this.id = record.id;
    this.original_name = record.originalName;
    this.mime_type = record.mimeType;
    this.size = record.size;
    this.url = record.url;
    this.category = record.category;
    this.description = record.description;
    this.status = toApiStatus(record.status);
  }

  static fromModel(record: FileMetadata): FileResponseDTO {
    return new FileResponseDTO(record);
  }

  static fromModels(records: FileMetadata[]): FileResponseDTO[] {
    return records.map((record) => FileResponseDTO.fromModel(record));
  }
}