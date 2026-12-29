/**
 * One-time creator for the remaining Head Office and Back Office form modules.
 * Skips Store Master and the existing admin URLs.
 */
import { spawn } from 'node:child_process';
import { access } from 'node:fs/promises';
import path from 'node:path';

import cassandraService from '@helpers/cassandra.helper';
import dynamicFormBuilderService from '@services/dynamic-form-builder.service';
import type { DynamicFormField } from '@application/validations/dynamic-form-builder.schema';

type FieldKind = 'text' | 'email' | 'tel' | 'select' | 'number' | 'time';

type FieldSpec = {
  id: string;
  label: string;
  kind: FieldKind;
  options?: Array<{ label: string; value: string }>;
  showInList?: boolean;
};

type ModuleSpec = {
  name: string;
  formId: string;
  formName: string;
  description: string;
  moduleUrl: string;
  menuName: string;
  group: 'Head Office' | 'Back Office';
  displayField: string;
  idPrefix: string;
  names: [string, string];
  fields: FieldSpec[];
};

const requiredRule = {
  type: 'required' as const,
  value: true,
  message: 'This field is required',
  customMessage: 'This field is required',
};

export const modules: ModuleSpec[] = [
  {
    name: 'hqUser',
    formId: 'hq-user-form',
    formName: 'User Management',
    description: 'Head Office users, region or store assignment, and audit notes.',
    moduleUrl: '/admin/user-management',
    menuName: 'HQ User Management',
    group: 'Head Office',
    displayField: 'full_name',
    idPrefix: 'HQ-USR',
    names: ['Asha Menon', 'Rahul Iyer'],
    fields: [
      { id: 'full-name', label: 'Full Name', kind: 'text', showInList: true },
      { id: 'email', label: 'Email', kind: 'email', showInList: true },
      { id: 'phone', label: 'Phone', kind: 'tel', showInList: true },
      { id: 'role-name', label: 'Role', kind: 'select', showInList: true, options: [
        { label: 'HQ Admin', value: 'hq-admin' },
        { label: 'Area Manager', value: 'area-manager' },
        { label: 'Sales Officer', value: 'sales-officer' },
        { label: 'Territory Manager', value: 'territory-manager' },
      ] },
      { id: 'region', label: 'Region', kind: 'text' },
      { id: 'store-name', label: 'Store Name', kind: 'text' },
      { id: 'audit-notes', label: 'Audit Notes', kind: 'text' },
    ],
  },
  {
    name: 'centralVendor',
    formId: 'central-vendor-form',
    formName: 'Vendor and Supplier',
    description: 'Central vendor onboarding, GST, bank, compliance, and SKU mapping.',
    moduleUrl: '/admin/vendor-supplier',
    menuName: 'Vendor and Supplier',
    group: 'Head Office',
    displayField: 'vendor_name',
    idPrefix: 'VEN',
    names: ['Western Dairy Supplies', 'North Spice Traders'],
    fields: [
      { id: 'vendor-name', label: 'Company Name', kind: 'text', showInList: true },
      { id: 'vendor-id', label: 'Vendor ID', kind: 'text', showInList: true },
      { id: 'contact-person', label: 'Contact Person', kind: 'text', showInList: true },
      { id: 'email', label: 'Email', kind: 'email', showInList: true },
      { id: 'phone', label: 'Phone', kind: 'tel' },
      { id: 'gst-number', label: 'GST Number', kind: 'text' },
      { id: 'bank-account', label: 'Bank Account', kind: 'text' },
      { id: 'address', label: 'Address', kind: 'text' },
      { id: 'compliance-document', label: 'Compliance Document', kind: 'text' },
      { id: 'contract-reference', label: 'Contract Reference', kind: 'text' },
      { id: 'sku-mapping', label: 'Mapped SKUs', kind: 'text' },
    ],
  },
  {
    name: 'productSku',
    formId: 'product-sku-form',
    formName: 'SKU Management',
    description: 'Central SKU master with category, variant, recipe link, and price.',
    moduleUrl: '/admin/sku-management',
    menuName: 'SKU Management',
    group: 'Head Office',
    displayField: 'sku_name',
    idPrefix: 'SKU',
    names: ['Cappuccino', 'Veg Puff'],
    fields: [
      { id: 'sku-name', label: 'SKU Name', kind: 'text', showInList: true },
      { id: 'sku-id', label: 'SKU ID', kind: 'text', showInList: true },
      { id: 'category', label: 'Category', kind: 'select', showInList: true, options: [
        { label: 'Beverage', value: 'beverage' },
        { label: 'Food', value: 'food' },
        { label: 'Merchandise', value: 'merchandise' },
      ] },
      { id: 'details', label: 'Description', kind: 'text', showInList: true },
      { id: 'start-date', label: 'Start Date', kind: 'text' },
      { id: 'end-date', label: 'End Date', kind: 'text' },
      { id: 'size-variant', label: 'Size Variant', kind: 'select', options: [
        { label: 'Medium', value: 'medium' },
        { label: 'Large', value: 'large' },
        { label: 'Not applicable', value: 'not-applicable' },
      ] },
      { id: 'recipe-name', label: 'Linked Recipe', kind: 'text' },
      { id: 'base-price', label: 'Base Price', kind: 'number' },
      { id: 'store-availability', label: 'Store Availability', kind: 'select', options: [
        { label: 'Enabled', value: 'enabled' },
        { label: 'Disabled', value: 'disabled' },
      ] },
    ],
  },
  {
    name: 'cafeRecipe',
    formId: 'cafe-recipe-form',
    formName: 'Recipe Management',
    description: 'Head Office recipes, ingredients, quantity, and compliance certificates.',
    moduleUrl: '/admin/recipe-management',
    menuName: 'Recipe Management',
    group: 'Head Office',
    displayField: 'recipe_name',
    idPrefix: 'REC',
    names: ['Cappuccino Recipe', 'Veg Puff Recipe'],
    fields: [
      { id: 'recipe-name', label: 'Recipe Name', kind: 'text', showInList: true },
      { id: 'recipe-id', label: 'Recipe ID', kind: 'text', showInList: true },
      { id: 'sku-name', label: 'Linked SKU', kind: 'text', showInList: true },
      { id: 'details', label: 'Description', kind: 'text', showInList: true },
      { id: 'preparation-steps', label: 'Preparation Steps', kind: 'text' },
      { id: 'ingredient-name', label: 'Ingredient', kind: 'text' },
      { id: 'quantity', label: 'Quantity', kind: 'number' },
      { id: 'unit', label: 'Unit', kind: 'select', options: [
        { label: 'ml', value: 'ml' },
        { label: 'grams', value: 'grams' },
        { label: 'pieces', value: 'pieces' },
      ] },
      { id: 'compliance-certificate', label: 'Compliance Certificate', kind: 'text' },
      { id: 'version-no', label: 'Version', kind: 'text' },
    ],
  },
  {
    name: 'pricePlan',
    formId: 'price-plan-form',
    formName: 'Pricing',
    description: 'Cluster and channel prices, regional overrides, and promotional dates.',
    moduleUrl: '/admin/pricing',
    menuName: 'Pricing',
    group: 'Head Office',
    displayField: 'sku_name',
    idPrefix: 'PRC',
    names: ['Cappuccino', 'Veg Puff'],
    fields: [
      { id: 'sku-name', label: 'SKU Name', kind: 'text', showInList: true },
      { id: 'cluster-name', label: 'Cluster', kind: 'select', showInList: true, options: [
        { label: 'Metro', value: 'metro' },
        { label: 'Non-metro', value: 'non-metro' },
        { label: 'Special', value: 'special' },
      ] },
      { id: 'base-price', label: 'Base Price', kind: 'number', showInList: true },
      { id: 'channel', label: 'Channel', kind: 'select', showInList: true, options: [
        { label: 'Store', value: 'store' },
        { label: 'BPCL Employees', value: 'bpcl-employees' },
        { label: 'Swiggy', value: 'swiggy' },
        { label: 'Zomato', value: 'zomato' },
      ] },
      { id: 'region', label: 'Region', kind: 'text' },
      { id: 'store-name', label: 'Store Name', kind: 'text' },
      { id: 'promo-price', label: 'Promotional Price', kind: 'number' },
      { id: 'start-date', label: 'Promotion Start', kind: 'text' },
      { id: 'end-date', label: 'Promotion End', kind: 'text' },
    ],
  },
  {
    name: 'storeCluster',
    formId: 'store-cluster-form',
    formName: 'Cluster Management',
    description: 'Store clusters for menu visibility, pricing, and store mapping.',
    moduleUrl: '/admin/cluster-management',
    menuName: 'Cluster Management',
    group: 'Head Office',
    displayField: 'cluster_name',
    idPrefix: 'CLU',
    names: ['Metro', 'Non-metro'],
    fields: [
      { id: 'cluster-name', label: 'Cluster Name', kind: 'select', showInList: true, options: [
        { label: 'Metro', value: 'metro' },
        { label: 'Non-metro', value: 'non-metro' },
        { label: 'Special', value: 'special' },
      ] },
      { id: 'cluster-id', label: 'Cluster ID', kind: 'text', showInList: true },
      { id: 'store-name', label: 'Mapped Store', kind: 'text', showInList: true },
      { id: 'pricing-group', label: 'Pricing Configuration', kind: 'text', showInList: true },
      { id: 'menu-mapping', label: 'Menu Mapping', kind: 'text' },
      { id: 'cluster-state', label: 'Cluster State', kind: 'select', options: [
        { label: 'Active', value: 'active' },
        { label: 'Inactive', value: 'inactive' },
      ] },
    ],
  },
  {
    name: 'loyaltyScheme',
    formId: 'loyalty-scheme-form',
    formName: 'Loyalty Program',
    description: 'Loyalty tiers, earn rules, offers, and customer enrolment.',
    moduleUrl: '/admin/loyalty-program',
    menuName: 'Loyalty Program',
    group: 'Head Office',
    displayField: 'customer_name',
    idPrefix: 'LOY',
    names: ['Meera Shah', 'Karan Desai'],
    fields: [
      { id: 'customer-name', label: 'Customer Name', kind: 'text', showInList: true },
      { id: 'tier-name', label: 'Tier', kind: 'select', showInList: true, options: [
        { label: 'Silver', value: 'silver' },
        { label: 'Gold', value: 'gold' },
        { label: 'Platinum', value: 'platinum' },
      ] },
      { id: 'email', label: 'Email', kind: 'email', showInList: true },
      { id: 'phone', label: 'Phone', kind: 'tel', showInList: true },
      { id: 'loyalty-number', label: 'Loyalty Number', kind: 'text' },
      { id: 'points-per-hundred', label: 'Points Per 100 Rupees', kind: 'number' },
      { id: 'spend-threshold', label: 'Spend Threshold', kind: 'number' },
      { id: 'offer-name', label: 'Offer Name', kind: 'text' },
      { id: 'city', label: 'City', kind: 'text' },
      { id: 'start-date', label: 'Offer Start', kind: 'text' },
      { id: 'end-date', label: 'Offer End', kind: 'text' },
    ],
  },
  {
    name: 'storeDevice',
    formId: 'store-device-form',
    formName: 'Device Management',
    description: 'POS, kiosk, payment, and tablet devices placed in stores.',
    moduleUrl: '/admin/device-management',
    menuName: 'Device Management',
    group: 'Head Office',
    displayField: 'device_type',
    idPrefix: 'DEV',
    names: ['POS Terminal', 'Self Order Kiosk'],
    fields: [
      { id: 'device-type', label: 'Device Type', kind: 'select', showInList: true, options: [
        { label: 'POS Terminal', value: 'pos' },
        { label: 'Kiosk', value: 'kiosk' },
        { label: 'Payment Device', value: 'payment' },
        { label: 'Cash Drawer', value: 'cash-drawer' },
        { label: 'Barcode Scanner', value: 'barcode' },
        { label: 'Tablet', value: 'tablet' },
      ] },
      { id: 'device-id', label: 'Device ID', kind: 'text', showInList: true },
      { id: 'serial-number', label: 'Serial Number', kind: 'text', showInList: true },
      { id: 'model-name', label: 'Model', kind: 'text', showInList: true },
      { id: 'device-status', label: 'Status', kind: 'select', options: [
        { label: 'Active', value: 'active' },
        { label: 'Inactive', value: 'inactive' },
      ] },
      { id: 'store-name', label: 'Store', kind: 'text' },
      { id: 'install-date', label: 'Installation Date', kind: 'text' },
      { id: 'warranty-until', label: 'Warranty Until', kind: 'text' },
      { id: 'ownership', label: 'Ownership', kind: 'text' },
    ],
  },
  {
    name: 'salesInsight',
    formId: 'sales-insight-form',
    formName: 'Sales Performance and Analytics',
    description: 'Store and product sales reports for the monthly mailer.',
    moduleUrl: '/admin/sales-performance',
    menuName: 'Sales Performance',
    group: 'Head Office',
    displayField: 'report_name',
    idPrefix: 'SAL',
    names: ['December Store Sales', 'Cappuccino Performance'],
    fields: [
      { id: 'report-name', label: 'Report Name', kind: 'text', showInList: true },
      { id: 'store-name', label: 'Store', kind: 'text', showInList: true },
      { id: 'product-name', label: 'Product', kind: 'text', showInList: true },
      { id: 'period', label: 'Period', kind: 'text', showInList: true },
      { id: 'sales-amount', label: 'Sales Amount', kind: 'number' },
      { id: 'mailer-note', label: 'Mailer Note', kind: 'text' },
    ],
  },
  {
    name: 'bosStore',
    formId: 'bos-store-form',
    formName: 'Stores',
    description: 'Back office store operations, delivery, kiosk, and local inventory.',
    moduleUrl: '/admin/stores',
    menuName: 'Stores',
    group: 'Back Office',
    displayField: 'store_name',
    idPrefix: 'BOS',
    names: ['Andheri Metro Cafe', 'Pune Camp Cafe'],
    fields: [
      { id: 'store-name', label: 'Store Name', kind: 'text', showInList: true },
      { id: 'store-id', label: 'Store ID', kind: 'text', showInList: true },
      { id: 'delivery-enabled', label: 'Delivery', kind: 'select', showInList: true, options: [
        { label: 'Enabled', value: 'enabled' },
        { label: 'Disabled', value: 'disabled' },
      ] },
      { id: 'kiosk-enabled', label: 'Self-order Kiosk', kind: 'select', showInList: true, options: [
        { label: 'Enabled', value: 'enabled' },
        { label: 'Disabled', value: 'disabled' },
      ] },
      { id: 'staff-count', label: 'Staff Count', kind: 'number' },
      { id: 'local-vendor', label: 'Local Vendor', kind: 'text' },
      { id: 'stock-alert', label: 'Stock Alert', kind: 'text' },
    ],
  },
  {
    name: 'stockOrder',
    formId: 'stock-order-form',
    formName: 'Order and Inventory',
    description: 'Store orders, item quantity, payment, and reorder level.',
    moduleUrl: '/admin/order-inventory',
    menuName: 'Order and Inventory',
    group: 'Back Office',
    displayField: 'order_id',
    idPrefix: 'ORD',
    names: ['ORD-1001', 'ORD-1002'],
    fields: [
      { id: 'order-id', label: 'Order ID', kind: 'text', showInList: true },
      { id: 'store-name', label: 'Store', kind: 'text', showInList: true },
      { id: 'item-name', label: 'Item', kind: 'text', showInList: true },
      { id: 'quantity', label: 'Quantity', kind: 'number', showInList: true },
      { id: 'item-price', label: 'Price', kind: 'number' },
      { id: 'order-status', label: 'Order Status', kind: 'select', options: [
        { label: 'Placed', value: 'placed' },
        { label: 'Preparing', value: 'preparing' },
        { label: 'Completed', value: 'completed' },
      ] },
      { id: 'payment-method', label: 'Payment Method', kind: 'select', options: [
        { label: 'Cash', value: 'cash' },
        { label: 'Card', value: 'card' },
        { label: 'Wallet', value: 'wallet' },
      ] },
      { id: 'reorder-level', label: 'Reorder Level', kind: 'number' },
      { id: 'expiry-date', label: 'Expiry Date', kind: 'text' },
    ],
  },
  {
    name: 'storeStaffAccount',
    formId: 'store-staff-account-form',
    formName: 'Store User Management',
    description: 'Franchisee staff accounts for barista and store manager roles.',
    moduleUrl: '/admin/store-user-management',
    menuName: 'Store User Management',
    group: 'Back Office',
    displayField: 'staff_name',
    idPrefix: 'STF',
    names: ['Neha Kulkarni', 'Imran Qureshi'],
    fields: [
      { id: 'staff-name', label: 'Name', kind: 'text', showInList: true },
      { id: 'user-id', label: 'User ID', kind: 'text', showInList: true },
      { id: 'role-name', label: 'Role', kind: 'select', showInList: true, options: [
        { label: 'Barista', value: 'barista' },
        { label: 'Store Manager', value: 'store-manager' },
      ] },
      { id: 'store-name', label: 'Store', kind: 'text', showInList: true },
      { id: 'phone', label: 'Phone', kind: 'tel' },
    ],
  },
  {
    name: 'localCampaign',
    formId: 'local-campaign-form',
    formName: 'Local Loyalty',
    description: 'Store-level offers such as percent off or buy-one-get-one.',
    moduleUrl: '/admin/local-loyalty',
    menuName: 'Local Loyalty',
    group: 'Back Office',
    displayField: 'offer_name',
    idPrefix: 'LOC',
    names: ['Weekday 10 Percent Off', 'Pastry BOGO'],
    fields: [
      { id: 'offer-name', label: 'Offer Name', kind: 'text', showInList: true },
      { id: 'offer-type', label: 'Offer Type', kind: 'select', showInList: true, options: [
        { label: '10% off', value: 'percent-10' },
        { label: 'BOGO', value: 'bogo' },
      ] },
      { id: 'store-name', label: 'Store', kind: 'text', showInList: true },
      { id: 'start-date', label: 'Start Date', kind: 'text', showInList: true },
      { id: 'end-date', label: 'End Date', kind: 'text' },
    ],
  },
  {
    name: 'shiftRoster',
    formId: 'shift-roster-form',
    formName: 'Staff and Shift',
    description: 'Shift day, date, and hours logged for store staff.',
    moduleUrl: '/admin/staff-shift',
    menuName: 'Staff and Shift',
    group: 'Back Office',
    displayField: 'staff_name',
    idPrefix: 'SHF',
    names: ['Neha Kulkarni', 'Imran Qureshi'],
    fields: [
      { id: 'staff-name', label: 'Staff Name', kind: 'text', showInList: true },
      { id: 'shift-day', label: 'Day', kind: 'text', showInList: true },
      { id: 'shift-date', label: 'Date', kind: 'text', showInList: true },
      { id: 'start-time', label: 'Start Time', kind: 'time', showInList: true },
      { id: 'end-time', label: 'End Time', kind: 'time' },
      { id: 'store-name', label: 'Store', kind: 'text' },
    ],
  },
  {
    name: 'opsReport',
    formId: 'ops-report-form',
    formName: 'Reporting',
    description: 'Store reports for sales, orders, inventory, attendance, and wastage.',
    moduleUrl: '/admin/reporting',
    menuName: 'Reporting',
    group: 'Back Office',
    displayField: 'report_name',
    idPrefix: 'RPT',
    names: ['Daily Sales', 'Wastage Report'],
    fields: [
      { id: 'report-name', label: 'Report', kind: 'select', showInList: true, options: [
        { label: 'Sales', value: 'sales' },
        { label: 'Order', value: 'order' },
        { label: 'Inventory', value: 'inventory' },
        { label: 'Daily Consumption', value: 'daily-consumption' },
        { label: 'Staff Attendance', value: 'staff-attendance' },
        { label: 'Wastage', value: 'wastage' },
      ] },
      { id: 'store-name', label: 'Store', kind: 'text', showInList: true },
      { id: 'period', label: 'Period', kind: 'text', showInList: true },
      { id: 'prepared-by', label: 'Prepared By', kind: 'text', showInList: true },
      { id: 'summary', label: 'Summary', kind: 'text' },
    ],
  },
];

function snake(fieldId: string) {
  return fieldId.replace(/-/g, '_');
}

function kebabModule(name: string) {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

function toFormField(field: FieldSpec): DynamicFormField {
  const validations = [requiredRule];
  if (field.kind === 'email') {
    validations.push({
      type: 'email',
      value: true,
      message: 'Enter a valid email',
      customMessage: 'Enter a valid email',
    });
  }
  if (field.kind === 'tel') {
    validations.push({
      type: 'phone',
      value: true,
      message: 'Enter a valid phone number',
      customMessage: 'Enter a valid phone number',
    });
  }
  return {
    fieldId: field.id,
    type: field.kind,
    label: field.label,
    required: true,
    validations,
    className: 'form-control',
    ...(field.kind === 'time' || field.kind === 'number' ? {} : { placeholder: `Enter ${field.label.toLowerCase()}` }),
    ...(field.options ? { options: field.options } : {}),
    showInList: field.showInList === true,
  } as DynamicFormField;
}

function moduleFields(spec: ModuleSpec) {
  return spec.fields.map((field) => ({
    name: snake(field.id),
    type: field.kind === 'number' ? 'number' : 'string',
    required: true,
  }));
}

async function ensureForm(spec: ModuleSpec) {
  const listed = await dynamicFormBuilderService.listForms({
    page: 1,
    per_page: 100,
    sort: 'createdAt',
    order: 'desc',
  });
  const existing = listed.items.find((form) => form.formId === spec.formId);
  if (existing?.status === 'published') {
    console.log(`FORM_EXISTS ${spec.formId}`);
    return existing;
  }
  if (existing) {
    const published = await dynamicFormBuilderService.publishForm(existing.id, 'frd-setup');
    console.log(`FORM_PUBLISHED ${spec.formId} ${published.id}`);
    return published;
  }
  const created = await dynamicFormBuilderService.createForm(
    {
      formId: spec.formId,
      name: spec.formName,
      description: spec.description,
      moduleUrl: spec.moduleUrl,
      seo: { enabled: false, title: '', description: '', keywords: '' },
      fields: spec.fields.map(toFormField),
    },
    'frd-setup'
  );
  const published = await dynamicFormBuilderService.publishForm(created.id, 'frd-setup');
  console.log(`FORM_PUBLISHED ${spec.formId} ${published.id}`);
  return published;
}

function buildModule(spec: ModuleSpec) {
  const job = {
    module_name: spec.name,
    form_id: spec.formId,
    fields_list: moduleFields(spec),
  };
  return new Promise<void>((resolve, reject) => {
    const child = spawn('node', ['scripts/module-creation-worker.cjs', '--inline'], {
      cwd: process.cwd(),
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let failed = '';
    child.stdout.on('data', (chunk) => process.stdout.write(chunk));
    child.stderr.on('data', (chunk) => {
      failed += chunk.toString();
      process.stderr.write(chunk);
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(failed.trim() || `${spec.name} module build exited ${code}`));
    });
    child.stdin.end(JSON.stringify(job));
  });
}

async function ensureModule(spec: ModuleSpec) {
  const controllerPath = path.join(
    process.cwd(),
    'src',
    'application',
    'controllers',
    `${kebabModule(spec.name)}.controller.ts`
  );
  try {
    await access(controllerPath);
    console.log(`MODULE_EXISTS ${spec.name}`);
    return;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  console.log(`MODULE_START ${spec.name}`);
  await buildModule(spec);
  console.log(`MODULE_DONE ${spec.name}`);
}

async function main() {
  await cassandraService.connect();
  for (const spec of modules) {
    await ensureForm(spec);
  }
  console.log('FORMS_READY');
  for (const spec of modules) {
    await ensureModule(spec);
  }
  console.log('MODULES_READY');
  await cassandraService.disconnect();
}

if (require.main === module) {
main().catch(async (error) => {
  console.error(error instanceof Error ? error.stack || error.message : error);
  try {
    await cassandraService.disconnect();
  } catch {
    // The connection may not have opened.
  }
  process.exit(1);
});
}
