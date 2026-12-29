import { ApprovalAction, ApproverType } from '@application/constants';
import { ApprovalEntityType, MenuRoute } from '@application/constants';
import approvalPolicyRepository from '@repositories/approval-policy.repository';
import cassandraService from '@helpers/cassandra.helper';

const APPROVAL_POLICIES = [
  { entityType: ApprovalEntityType.USER, menuRoute: MenuRoute.USERS },
  { entityType: ApprovalEntityType.BRANCH, menuRoute: MenuRoute.BRANCHES },
  { entityType: ApprovalEntityType.MENU, menuRoute: MenuRoute.MENUS },
  { entityType: ApprovalEntityType.ROLE, menuRoute: MenuRoute.ROLES },
  // HYGEN_APPROVAL_POLICIES

  { entityType: ApprovalEntityType.OPS_REPORT, menuRoute: MenuRoute.OPS_REPORTS },


  { entityType: ApprovalEntityType.SHIFT_ROSTER, menuRoute: MenuRoute.SHIFT_ROSTERS },


  { entityType: ApprovalEntityType.LOCAL_CAMPAIGN, menuRoute: MenuRoute.LOCAL_CAMPAIGNS },


  { entityType: ApprovalEntityType.STORE_STAFF_ACCOUNT, menuRoute: MenuRoute.STORE_STAFF_ACCOUNTS },


  { entityType: ApprovalEntityType.STOCK_ORDER, menuRoute: MenuRoute.STOCK_ORDERS },


  { entityType: ApprovalEntityType.BOS_STORE, menuRoute: MenuRoute.BOS_STORES },


  { entityType: ApprovalEntityType.SALES_INSIGHT, menuRoute: MenuRoute.SALES_INSIGHTS },


  { entityType: ApprovalEntityType.STORE_DEVICE, menuRoute: MenuRoute.STORE_DEVICES },


  { entityType: ApprovalEntityType.LOYALTY_SCHEME, menuRoute: MenuRoute.LOYALTY_SCHEMES },


  { entityType: ApprovalEntityType.STORE_CLUSTER, menuRoute: MenuRoute.STORE_CLUSTERS },


  { entityType: ApprovalEntityType.PRICE_PLAN, menuRoute: MenuRoute.PRICE_PLANS },


  { entityType: ApprovalEntityType.CAFE_RECIPE, menuRoute: MenuRoute.CAFE_RECIPES },


  { entityType: ApprovalEntityType.PRODUCT_SKU, menuRoute: MenuRoute.PRODUCT_SKUS },


  { entityType: ApprovalEntityType.CENTRAL_VENDOR, menuRoute: MenuRoute.CENTRAL_VENDORS },


  { entityType: ApprovalEntityType.HQ_USER, menuRoute: MenuRoute.HQ_USERS },


  { entityType: ApprovalEntityType.STORE_MASTER, menuRoute: MenuRoute.STORE_MASTERS },


  { entityType: ApprovalEntityType.DEMO_FORM_TESTING, menuRoute: MenuRoute.DEMO_FORM_TESTINGS },


  { entityType: ApprovalEntityType.QA_COMPREHENSIVE_FIELD_COVERAGE20261105, menuRoute: MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S },


  { entityType: ApprovalEntityType.VENDOR_MASTER, menuRoute: MenuRoute.VENDOR_MASTERS },

  { entityType: ApprovalEntityType.VENDOR_ASSIGNMENT, menuRoute: MenuRoute.VENDOR_MASTERS },

  { entityType: ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT, menuRoute: MenuRoute.BRANCHES },


  { entityType: ApprovalEntityType.MATERIAL, menuRoute: MenuRoute.MATERIALS },


  { entityType: ApprovalEntityType.SHIFT_MASTER, menuRoute: MenuRoute.SHIFT_MASTERS },


  { entityType: ApprovalEntityType.IMAGE_LIBRARY, menuRoute: MenuRoute.IMAGE_LIBRARIES },


  { entityType: ApprovalEntityType.RO_OWNERSHIP_TYPE, menuRoute: MenuRoute.RO_OWNERSHIP_TYPES },


  { entityType: ApprovalEntityType.RO_TYPES, menuRoute: MenuRoute.RO_TYPES },


  { entityType: ApprovalEntityType.MENU_CARD, menuRoute: MenuRoute.MENU_CARDS },


  { entityType: ApprovalEntityType.SKU, menuRoute: MenuRoute.SKUS },


  { entityType: ApprovalEntityType.CITY, menuRoute: MenuRoute.CITIES },


  { entityType: ApprovalEntityType.DISTRICT, menuRoute: MenuRoute.DISTRICTS },


  { entityType: ApprovalEntityType.STATE, menuRoute: MenuRoute.STATES },

] as const;

const APPROVAL_ACTIONS = [
  ApprovalAction.CREATE,
  ApprovalAction.UPDATE,
  ApprovalAction.DELETE,
] as const;

export async function seedApprovalPolicies() {
  if (!cassandraService.isCassandraEnabled()) {
    console.log('⏭️  Skipping approval policies seed — Cassandra is disabled\n');
    return;
  }

  console.log('📝 Seeding approval policies (Cassandra)...');

  await cassandraService.connect();

  for (const policy of APPROVAL_POLICIES) {
    for (const action of APPROVAL_ACTIONS) {
      await approvalPolicyRepository.upsertPolicy({
        entityType: policy.entityType,
        menuRoute: policy.menuRoute,
        action,
        requiresApproval: true,
        autoApproveIfMakerHasPermission: true,
        approverType: ApproverType.MENU_PERMISSION,
        approverRef: policy.menuRoute,
      });
    }
  }

  console.log('✅ Approval policies seeded\n');
}
