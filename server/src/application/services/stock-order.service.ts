
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { StockOrder, Prisma } from '@prisma/client';
import { StockOrderStatus } from '@application/databases/prisma/sqlite-enums';
import { ApprovalEntityType, MenuRoute } from '@application/constants';
import type { ApprovalActor, ApprovalMutationResult } from '@application/approval/approval.types';
import {
  approveEntityApprovalRequest,
  rejectEntityApprovalRequest,
  loadEntityListApprovalData,
  submitEntityCreateApproval,
  submitEntityUpdateApproval,
  submitEntityDeleteApproval,
} from '@application/helpers/approval.helper';
import type { PendingApprovalRowSource } from '@application/dtos/approval.dto';
import type { EntityActiveStatus } from '@application/helpers/status.helper';
import { toStockOrderStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  STOCK_ORDER_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { StockOrderListFilter } from '@repositories/stock-order.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import stockOrderRepository from '@repositories/stock-order.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const STOCK_ORDER_IMPORT_COLUMNS = [

  { key: 'order_id', sample: 'Sample' },

  { key: 'store_name', sample: 'Sample' },

  { key: 'item_name', sample: 'Sample' },

  { key: 'quantity', sample: '1' },

  { key: 'item_price', sample: '1' },

  { key: 'order_status', sample: 'Sample' },

  { key: 'payment_method', sample: 'Sample' },

  { key: 'reorder_level', sample: '1' },

  { key: 'expiry_date', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface StockOrderQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  includeApproval?: boolean;
  skipCache?: boolean;
}

interface PaginatedResult<T> {
  data: T[];
  pagination: ApiPaginationMeta;
}

type StockOrderCreatePayload = {

  order_id: string;

  store_name: string;

  item_name: string;

  quantity: number;

  item_price: number;

  order_status: string;

  payment_method: string;

  reorder_level: number;

  expiry_date: string;

  status?: 'active' | 'inactive';
};

type StockOrderUpdatePayload = Partial<StockOrderCreatePayload>;

export interface StockOrderListResult {
  data: StockOrder[];
  pagination: PaginatedResult<StockOrder>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type StockOrderMutationResult = ApprovalMutationResult<StockOrder>;

export type StockOrderExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface StockOrderExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class StockOrderService {
  private normalizeStatus(status?: string): StockOrderStatus {
    return status?.toLowerCase() === 'inactive' ? StockOrderStatus.INACTIVE : StockOrderStatus.ACTIVE;
  }

  private buildCreatePayload(data: StockOrderCreatePayload): Record<string, unknown> {
    return {

      orderId: data.order_id,

      storeName: data.store_name,

      itemName: data.item_name,

      quantity: data.quantity,

      itemPrice: data.item_price,

      orderStatus: data.order_status,

      paymentMethod: data.payment_method,

      reorderLevel: data.reorder_level,

      expiryDate: data.expiry_date,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: StockOrderUpdatePayload): Record<string, unknown> {
    return {

      orderId: data.order_id !== undefined
        ? data.order_id
        : undefined,

      storeName: data.store_name !== undefined
        ? data.store_name
        : undefined,

      itemName: data.item_name !== undefined
        ? data.item_name
        : undefined,

      quantity: data.quantity !== undefined
        ? data.quantity
        : undefined,

      itemPrice: data.item_price !== undefined
        ? data.item_price
        : undefined,

      orderStatus: data.order_status !== undefined
        ? data.order_status
        : undefined,

      paymentMethod: data.payment_method !== undefined
        ? data.payment_method
        : undefined,

      reorderLevel: data.reorder_level !== undefined
        ? data.reorder_level
        : undefined,

      expiryDate: data.expiry_date !== undefined
        ? data.expiry_date
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private stockOrderToSnapshot(record: StockOrder): Record<string, unknown> {
    return {

      orderId: record.orderId,

      storeName: record.storeName,

      itemName: record.itemName,

      quantity: record.quantity,

      itemPrice: record.itemPrice,

      orderStatus: record.orderStatus,

      paymentMethod: record.paymentMethod,

      reorderLevel: record.reorderLevel,

      expiryDate: record.expiryDate,

      status: record.status.toLowerCase(),
    };
  }

  private async loadStockOrder(entityId: number): Promise<StockOrder> {
    const record = await stockOrderRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`StockOrder ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: StockOrderCreatePayload, actor: ApprovalActor): Promise<StockOrderMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.STOCK_ORDER,
          menuRoute: MenuRoute.STOCK_ORDERS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadStockOrder(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StockOrder created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`StockOrder create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating stockOrder:');
      throw error;
    }
  }

  async findAll(options: StockOrderQueryOptions = {}): Promise<StockOrderListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'order_id',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await stockOrderRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.STOCK_ORDER,
        MenuRoute.STOCK_ORDERS,
        entityIds,
        includeApproval
      );

      const pagination = buildPaginationMeta(page, limit, total);

      return {
        data,
        pendingByEntityId,
        pendingCreates,
        pagination,
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching stockOrders:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return stockOrderRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching stockOrder with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: StockOrderUpdatePayload,
    actor: ApprovalActor
  ): Promise<StockOrderMutationResult | null> {
    try {
      const existing = await stockOrderRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.STOCK_ORDER,
          menuRoute: MenuRoute.STOCK_ORDERS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.stockOrderToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadStockOrder(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StockOrder updated: id ${id}`);
      } else {
        logger.info(`StockOrder update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating stockOrder with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<StockOrderMutationResult | null> {
    try {
      const existing = await stockOrderRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('StockOrder is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.STOCK_ORDER,
          menuRoute: MenuRoute.STOCK_ORDERS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.stockOrderToSnapshot(existing),
        },
        (entityId) => this.loadStockOrder(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StockOrder deleted (soft): id ${id}`);
      } else {
        logger.info(`StockOrder delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting stockOrder with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: StockOrderQueryOptions = {}): Promise<{
    data: StockOrder[];
    pagination: StockOrderListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'order_id',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await stockOrderRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active stockOrders:');
      throw error;
    }
  }

  async exportToExcel(options: StockOrderExportOptions = {}): Promise<StockOrderExportResult> {
    try {
      const filter: StockOrderListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await stockOrderRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        order_id: record.orderId,


        store_name: record.storeName,


        item_name: record.itemName,


        quantity: record.quantity,


        item_price: record.itemPrice,


        order_status: record.orderStatus,


        payment_method: record.paymentMethod,


        reorder_level: record.reorderLevel,


        expiry_date: record.expiryDate,


        status: record.status === StockOrderStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'StockOrders',
        columns: STOCK_ORDER_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`StockOrder export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('stock-orders-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting stockOrders to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<StockOrder | null> {
    try {
      const existing = await stockOrderRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toStockOrderStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await stockOrderRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`StockOrder status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating stockOrder status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(STOCK_ORDER_IMPORT_COLUMNS, format, 'stock-orders');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, STOCK_ORDER_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const order_id = String(row.order_id || '').trim();

        if (!order_id) {
          throw new Error('order_id is required');
        }


        const store_name = String(row.store_name || '').trim();

        if (!store_name) {
          throw new Error('store_name is required');
        }


        const item_name = String(row.item_name || '').trim();

        if (!item_name) {
          throw new Error('item_name is required');
        }


        const quantityRaw = String(row.quantity || '').trim();
        const quantity = quantityRaw === '' ? null : Number(quantityRaw);
        if (quantityRaw !== '' && Number.isNaN(quantity)) {
          throw new Error('quantity must be a number');
        }

        if (quantity === null) {
          throw new Error('quantity is required');
        }


        const item_priceRaw = String(row.item_price || '').trim();
        const item_price = item_priceRaw === '' ? null : Number(item_priceRaw);
        if (item_priceRaw !== '' && Number.isNaN(item_price)) {
          throw new Error('item_price must be a number');
        }

        if (item_price === null) {
          throw new Error('item_price is required');
        }


        const order_status = String(row.order_status || '').trim();

        if (!order_status) {
          throw new Error('order_status is required');
        }


        const payment_method = String(row.payment_method || '').trim();

        if (!payment_method) {
          throw new Error('payment_method is required');
        }


        const reorder_levelRaw = String(row.reorder_level || '').trim();
        const reorder_level = reorder_levelRaw === '' ? null : Number(reorder_levelRaw);
        if (reorder_levelRaw !== '' && Number.isNaN(reorder_level)) {
          throw new Error('reorder_level must be a number');
        }

        if (reorder_level === null) {
          throw new Error('reorder_level is required');
        }


        const expiry_date = String(row.expiry_date || '').trim();

        if (!expiry_date) {
          throw new Error('expiry_date is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          order_id,

          store_name,

          item_name,

          quantity,

          item_price,

          order_status,

          payment_method,

          reorder_level,

          expiry_date,

          status,
        };


        const mutation = await this.create(payload, actor);
        if (mutation.kind === 'pending') {
          result.pending += 1;
        } else {
          result.created += 1;
        }

      } catch (error) {
        result.failed += 1;
        result.errors.push({
          row: rowNum,
          message: getErrorMessage(error) || 'Import row failed',
        });
      }
    }

    return result;
  }

  async approveApprovalRequest(requestId: number, actor: ApprovalActor, comment?: string) {
    const request = await approveEntityApprovalRequest(
      requestId,
      ApprovalEntityType.STOCK_ORDER,
      'stockOrder',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.STOCK_ORDER,
      'stockOrder',
      actor,
      reason
    );
  }
}

export default new StockOrderService();
