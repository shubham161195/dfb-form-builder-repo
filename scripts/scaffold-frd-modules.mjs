const modules = [
  ['hqUser', 'User Management', 'hq-user-form', '/admin/user-management', 'full_name'],
  ['centralVendor', 'Vendor and Supplier', 'central-vendor-form', '/admin/vendor-supplier', 'vendor_name'],
  ['productSku', 'SKU Management', 'product-sku-form', '/admin/sku-management', 'sku_name'],
  ['cafeRecipe', 'Recipe Management', 'cafe-recipe-form', '/admin/recipe-management', 'recipe_name'],
  ['pricePlan', 'Pricing', 'price-plan-form', '/admin/pricing', 'sku_name'],
  ['storeCluster', 'Cluster Management', 'store-cluster-form', '/admin/cluster-management', 'cluster_name'],
  ['loyaltyScheme', 'Loyalty Program', 'loyalty-scheme-form', '/admin/loyalty-program', 'customer_name'],
  ['storeDevice', 'Device Management', 'store-device-form', '/admin/device-management', 'device_type'],
  ['salesInsight', 'Sales Performance and Analytics', 'sales-insight-form', '/admin/sales-performance', 'report_name'],
  ['bosStore', 'Stores', 'bos-store-form', '/admin/stores', 'store_name'],
  ['stockOrder', 'Order and Inventory', 'stock-order-form', '/admin/order-inventory', 'order_id'],
  ['storeStaffAccount', 'Store User Management', 'store-staff-account-form', '/admin/store-user-management', 'staff_name'],
  ['localCampaign', 'Local Loyalty', 'local-campaign-form', '/admin/local-loyalty', 'offer_name'],
  ['shiftRoster', 'Staff and Shift', 'shift-roster-form', '/admin/staff-shift', 'staff_name'],
  ['opsReport', 'Reporting', 'ops-report-form', '/admin/reporting', 'report_name'],
];

for (const [name, displayName, formId, moduleUrl, displayField] of modules) {
  const response = await fetch('http://localhost:5173/__dev/scaffold-module', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name,
      displayName,
      formId,
      moduleUrl,
      formPresentation: 'page',
      displayField,
      seoTitle: displayName,
      seoDescription: `Manage ${displayName} records.`,
      seoKeywords: displayName,
    }),
  });
  const body = await response.text();
  console.log(`${response.status} ${name} ${body}`);
  if (!response.ok) process.exitCode = 1;
}
