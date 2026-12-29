export interface ImportRowError {
  row: number;
  message: string;
}

export interface ImportResultDTO {
  total: number;
  created: number;
  updated: number;
  pending: number;
  failed: number;
  errors: ImportRowError[];
}

export interface ImportColumnDef {
  key: string;
  sample: string;
}