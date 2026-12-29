import type { BranchVendorMaterial, BranchVendorSku } from '@prisma/client';
import { formatDate } from '@application/helpers/date.helper';

export class BranchVendorSkuAssignmentDTO {
  id: number;
  branch_id: number;
  vendor_sku_id: number;
  created_at: string;
  updated_at: string;

  constructor(record: BranchVendorSku) {
    this.id = record.id;
    this.branch_id = record.branchId;
    this.vendor_sku_id = record.vendorSkuId;
    this.created_at = formatDate(record.createdAt);
    this.updated_at = formatDate(record.updatedAt);
  }

  static fromModel(record: BranchVendorSku): BranchVendorSkuAssignmentDTO {
    return new BranchVendorSkuAssignmentDTO(record);
  }

  static fromModels(records: BranchVendorSku[]): BranchVendorSkuAssignmentDTO[] {
    return records.map(BranchVendorSkuAssignmentDTO.fromModel);
  }
}

export class BranchVendorMaterialAssignmentDTO {
  id: number;
  branch_id: number;
  vendor_material_id: number;
  created_at: string;
  updated_at: string;

  constructor(record: BranchVendorMaterial) {
    this.id = record.id;
    this.branch_id = record.branchId;
    this.vendor_material_id = record.vendorMaterialId;
    this.created_at = formatDate(record.createdAt);
    this.updated_at = formatDate(record.updatedAt);
  }

  static fromModel(record: BranchVendorMaterial): BranchVendorMaterialAssignmentDTO {
    return new BranchVendorMaterialAssignmentDTO(record);
  }

  static fromModels(records: BranchVendorMaterial[]): BranchVendorMaterialAssignmentDTO[] {
    return records.map(BranchVendorMaterialAssignmentDTO.fromModel);
  }
}

export class BranchVendorAssignmentListDTO {
  vendor_sku: BranchVendorSkuAssignmentDTO[];
  vendor_material: BranchVendorMaterialAssignmentDTO[];

  constructor(vendorSku: BranchVendorSku[], vendorMaterial: BranchVendorMaterial[]) {
    this.vendor_sku = BranchVendorSkuAssignmentDTO.fromModels(vendorSku);
    this.vendor_material = BranchVendorMaterialAssignmentDTO.fromModels(vendorMaterial);
  }
}

export class BranchVendorAssignmentMutationDTO {
  vendor_sku: Array<{ branch_id: number; vendor_sku_id: number }>;
  vendor_material: Array<{ branch_id: number; vendor_material_id: number }>;
  links_created?: number;
  links_deleted?: number;

  constructor(data: {
    vendor_sku: Array<{ branch_id: number; vendor_sku_id: number }>;
    vendor_material: Array<{ branch_id: number; vendor_material_id: number }>;
    links_created?: number;
    links_deleted?: number;
  }) {
    this.vendor_sku = data.vendor_sku;
    this.vendor_material = data.vendor_material;
    if (data.links_created !== undefined) {
      this.links_created = data.links_created;
    }
    if (data.links_deleted !== undefined) {
      this.links_deleted = data.links_deleted;
    }
  }
}
