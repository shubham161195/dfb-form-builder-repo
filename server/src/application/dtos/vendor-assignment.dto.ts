import type { VendorMaterial, VendorSku } from '@prisma/client';
import { formatDate } from '@application/helpers/date.helper';

export class VendorSkuAssignmentDTO {
  id: number;
  vendor_id: number;
  sku_id: number;
  created_at: string;
  updated_at: string;

  constructor(record: VendorSku) {
    this.id = record.id;
    this.vendor_id = record.vendorId;
    this.sku_id = record.skuId;
    this.created_at = formatDate(record.createdAt);
    this.updated_at = formatDate(record.updatedAt);
  }

  static fromModel(record: VendorSku): VendorSkuAssignmentDTO {
    return new VendorSkuAssignmentDTO(record);
  }

  static fromModels(records: VendorSku[]): VendorSkuAssignmentDTO[] {
    return records.map(VendorSkuAssignmentDTO.fromModel);
  }
}

export class VendorMaterialAssignmentDTO {
  id: number;
  vendor_id: number;
  material_id: number;
  created_at: string;
  updated_at: string;

  constructor(record: VendorMaterial) {
    this.id = record.id;
    this.vendor_id = record.vendorId;
    this.material_id = record.materialId;
    this.created_at = formatDate(record.createdAt);
    this.updated_at = formatDate(record.updatedAt);
  }

  static fromModel(record: VendorMaterial): VendorMaterialAssignmentDTO {
    return new VendorMaterialAssignmentDTO(record);
  }

  static fromModels(records: VendorMaterial[]): VendorMaterialAssignmentDTO[] {
    return records.map(VendorMaterialAssignmentDTO.fromModel);
  }
}

export class VendorAssignmentListDTO {
  sku: VendorSkuAssignmentDTO[];
  material: VendorMaterialAssignmentDTO[];

  constructor(sku: VendorSku[], material: VendorMaterial[]) {
    this.sku = VendorSkuAssignmentDTO.fromModels(sku);
    this.material = VendorMaterialAssignmentDTO.fromModels(material);
  }
}

export class VendorAssignmentMutationDTO {
  sku: Array<{ vendor_id: number; sku_id: number }>;
  material: Array<{ vendor_id: number; material_id: number }>;
  links_created: number;

  constructor(data: {
    sku: Array<{ vendor_id: number; sku_id: number }>;
    material: Array<{ vendor_id: number; material_id: number }>;
    links_created: number;
  }) {
    this.sku = data.sku;
    this.material = data.material;
    this.links_created = data.links_created;
  }
}

export class VendorAssignmentActiveSkuListDTO {
  vendor_id: number;
  sku: Array<{ id: number; name: string }>;

  constructor(data: { vendor_id: number; sku: Array<{ id: number; name: string }> }) {
    this.vendor_id = data.vendor_id;
    this.sku = data.sku;
  }
}

export class VendorAssignmentActiveMaterialListDTO {
  vendor_id: number;
  material: Array<{ id: number; name: string }>;

  constructor(data: { vendor_id: number; material: Array<{ id: number; name: string }> }) {
    this.vendor_id = data.vendor_id;
    this.material = data.material;
  }
}
