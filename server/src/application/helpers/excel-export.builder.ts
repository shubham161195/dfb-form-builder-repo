import ExcelJS from 'exceljs';

export interface ExcelColumn {
  header: string;
  key: string;
  width?: number;
}

export interface ExcelExportPayload {
  sheetName: string;
  columns: ExcelColumn[];
  rows: Record<string, unknown>[];
}

/**
 * Build an in-memory Excel workbook buffer from export payload metadata.
 *
 * @param payload
 * @returns XLSX file buffer
 */
export async function buildExcelBuffer(payload: ExcelExportPayload): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'node-architecture';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(payload.sheetName);
  sheet.columns = payload.columns.map((column) => ({
    header: column.header,
    key: column.key,
    width: column.width ?? 20,
  }));

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.alignment = { vertical: 'middle' };

  for (const row of payload.rows) {
    sheet.addRow(row);
  }

  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export const MENU_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },
  { header: 'Name', key: 'name', width: 28 },
  { header: 'Route', key: 'route', width: 28 },
  { header: 'Parent ID', key: 'parent_id', width: 12 },
  { header: 'Parent Name', key: 'parent_name', width: 28 },
  { header: 'Icon', key: 'icon', width: 24 },
  { header: 'Sort Order', key: 'sort_order', width: 12 },
  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];

export const ROLE_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },
  { header: 'Name', key: 'name', width: 28 },
  { header: 'Description', key: 'description', width: 36 },
  { header: 'Status', key: 'status', width: 12 },
  { header: 'User Count', key: 'user_count', width: 12 },
  { header: 'Menu Permission Count', key: 'menu_permission_count', width: 22 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];

export const PERMISSION_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'Role ID', key: 'role_id', width: 10 },
  { header: 'Role Name', key: 'role_name', width: 24 },
  { header: 'Menu ID', key: 'menu_id', width: 10 },
  { header: 'Menu Name', key: 'menu_name', width: 28 },
  { header: 'Menu Route', key: 'menu_route', width: 28 },
  { header: 'View', key: 'view', width: 10 },
  { header: 'Add', key: 'add', width: 10 },
  { header: 'Edit', key: 'edit', width: 10 },
  { header: 'Delete', key: 'delete', width: 10 },
  { header: 'Export', key: 'export', width: 10 },
  { header: 'Import', key: 'import', width: 10 },
  { header: 'Status', key: 'status', width: 10 },
  { header: 'Approval', key: 'approval', width: 10 },
];

export const BRANCH_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },
  { header: 'Branch Name', key: 'branch_name', width: 28 },
  { header: 'Branch Code', key: 'branch_code', width: 18 },
  { header: 'Address', key: 'address', width: 36 },
  { header: 'Contact No', key: 'contact_no', width: 16 },
  { header: 'State Id', key: 'state_id', width: 12 },
  { header: 'District Id', key: 'district_id', width: 14 },
  { header: 'City Id', key: 'city_id', width: 12 },
  { header: 'PIN', key: 'pin', width: 10 },
  { header: 'Latitude', key: 'lat', width: 14 },
  { header: 'Longitude', key: 'long', width: 14 },
  { header: 'RO Type Id', key: 'ro_type_id', width: 14 },
  { header: 'RO Ownership Type Id', key: 'ro_ownership_type_id', width: 22 },
  { header: 'Menu Card Id', key: 'menu_card_id', width: 14 },
  { header: 'Account Name', key: 'account_name', width: 24 },
  { header: 'Account Number', key: 'account_number', width: 20 },
  { header: 'IFSC', key: 'ifsc', width: 14 },
  { header: 'UPI ID', key: 'upi_id', width: 24 },
  { header: 'Parent ID', key: 'parent_id', width: 12 },
  { header: 'Parent Name', key: 'parent_name', width: 28 },
  { header: 'Status', key: 'status', width: 12 },
  { header: 'User Count', key: 'user_count', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];




export const STATE_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'State Name', key: 'state_name', width: 24 },

  { header: 'State Code', key: 'state_code', width: 24 },

  { header: 'Gst State Code', key: 'gst_state_code', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];



export const DISTRICT_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'District Name', key: 'district_name', width: 24 },

  { header: 'State Id', key: 'state_id', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];



export const CITY_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Name', key: 'name', width: 24 },

  { header: 'District Id', key: 'district_id', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];



export const DEFAULT_RECIPE_MASTER_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Name', key: 'name', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];



export const SKU_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Name', key: 'name', width: 24 },

  { header: 'Version', key: 'version', width: 14 },

  { header: 'Recipe Name', key: 'recipe_name', width: 24 },

  { header: 'Recipe Preparation', key: 'recipe_preparation', width: 32 },

  { header: 'Default Recipe Id', key: 'default_recipe_id', width: 24 },

  { header: 'Description', key: 'description', width: 24 },

  { header: 'Image Id1', key: 'image_id1', width: 14 },

  { header: 'Image Id2', key: 'image_id2', width: 14 },

  { header: 'Image Id3', key: 'image_id3', width: 14 },

  { header: 'Sku Type', key: 'sku_type', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];



export const MENU_CARD_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Name', key: 'name', width: 24 },

  { header: 'Menu Card', key: 'menu_card', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];



export const RECIPE_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Version', key: 'version', width: 24 },

  { header: 'Recipe Name', key: 'recipe_name', width: 24 },

  { header: 'Recipe Preparation', key: 'recipe_preparation', width: 24 },

  { header: 'Sku Id', key: 'sku_id', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];



export const RO_TYPES_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Name', key: 'name', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const RO_OWNERSHIP_TYPE_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Name', key: 'name', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const CUSTOMER_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Name', key: 'name', width: 24 },

  { header: 'Mobile', key: 'mobile', width: 24 },

  { header: 'Email', key: 'email', width: 24 },

  { header: 'Remarks', key: 'remarks', width: 24 },

  { header: 'Loyalty Points', key: 'loyalty_points', width: 24 },

  { header: 'Can Notify', key: 'can_notify', width: 24 },

  { header: 'Branch Id', key: 'branch_id', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const IMAGE_LIBRARY_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Image', key: 'image', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const SHIFT_MASTER_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Name', key: 'name', width: 24 },

  { header: 'Star Time', key: 'star_time', width: 24 },

  { header: 'End Time', key: 'end_time', width: 24 },

  { header: 'Branch Id', key: 'branch_id', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const MATERIAL_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Name', key: 'name', width: 24 },

  { header: 'Image Id', key: 'image_id', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const VENDOR_MASTER_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Name', key: 'name', width: 24 },

  { header: 'Description', key: 'description', width: 24 },

  { header: 'Phone1', key: 'phone1', width: 24 },

  { header: 'Phone2', key: 'phone2', width: 24 },

  { header: 'Email', key: 'email', width: 24 },

  { header: 'Addess', key: 'addess', width: 24 },

  { header: 'Note', key: 'Note', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const WASTE_MASTER_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Sku Id', key: 'sku_id', width: 24 },

  { header: 'Quantity', key: 'quantity', width: 24 },

  { header: 'Wastage Reason', key: 'wastage_reason', width: 24 },

  { header: 'Wastage Date', key: 'wastage_date', width: 24 },

  { header: 'Branch Id', key: 'branch_id', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const ASSET_TYPE_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Name', key: 'name', width: 24 },

  { header: 'Required Info', key: 'required_info', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const ASSETS_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Asset Type Id', key: 'Asset_type_id', width: 24 },

  { header: 'Asset Info', key: 'asset_info', width: 24 },

  { header: 'Branch Id', key: 'branch_id', width: 24 },

  { header: 'Assignment From Date', key: 'assignment_from_date', width: 24 },

  { header: 'Assignment To Date', key: 'assignment_to_date', width: 24 },

  { header: 'Assignment History', key: 'assignment_history', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const INVENTORY_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Vendor Id', key: 'vendor_id', width: 24 },

  { header: 'Sku Id', key: 'sku_id', width: 24 },

  { header: 'Quantity', key: 'quantity', width: 24 },

  { header: 'Expiry Date', key: 'expiry_date', width: 24 },

  { header: 'Branch Id', key: 'branch_id', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const USER_MANAGEMENT_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'User Name', key: 'user_name', width: 24 },

  { header: 'User Role', key: 'user_role', width: 24 },

  { header: 'Profile Photo', key: 'profile_photo', width: 24 },

  { header: 'Account Status', key: 'account_status', width: 24 },

  { header: 'Notification Channels', key: 'notification_channels', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const STAFF_MANAGEMENT_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Staff Name', key: 'staff_name', width: 24 },

  { header: 'Staff Mobile', key: 'staff_mobile', width: 24 },

  { header: 'Staff Gender', key: 'staff_gender', width: 24 },

  { header: 'Staff Image', key: 'staff_image', width: 24 },

  { header: 'Staff City', key: 'staff_city', width: 24 },

  { header: 'Staff Condition', key: 'staff_condition', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];



export const FAMILY_INFORMATION_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Name', key: 'name', width: 24 },

  { header: 'Father Name', key: 'father_name', width: 24 },

  { header: 'Mother Name', key: 'mother_name', width: 24 },

  { header: 'City', key: 'city', width: 24 },

  { header: 'Field 1792069333914 7esf', key: 'field_1792069333914_7esf', width: 24 },

  { header: 'Field 1792069390559 H0fl', key: 'field_1792069390559_h0fl', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const LIBRARY_MANAGEMENT_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Student Name', key: 'student_name', width: 24 },

  { header: 'State Id', key: 'state_id', width: 24 },

  { header: 'District Id', key: 'district_id', width: 24 },

  { header: 'Books Issue', key: 'books_issue', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const QA_INPUT_TEST_ONE_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Display Name', key: 'display_name', width: 24 },

  { header: 'State Id', key: 'state_id', width: 24 },

  { header: 'District Id', key: 'district_id', width: 24 },

  { header: 'City Id', key: 'city_id', width: 24 },

  { header: 'Employment Type', key: 'employment_type', width: 24 },

  { header: 'Preferences', key: 'preferences', width: 24 },

  { header: 'Attachment', key: 'attachment', width: 24 },

  { header: 'Action Button', key: 'action_button', width: 24 },

  { header: 'Favorite Color', key: 'favorite_color', width: 24 },

  { header: 'Birth Date', key: 'birth_date', width: 24 },

  { header: 'Appointment At', key: 'appointment_at', width: 24 },

  { header: 'Contact Email', key: 'contact_email', width: 24 },

  { header: 'Image Action', key: 'image_action', width: 24 },

  { header: 'Hidden Token', key: 'hidden_token', width: 24 },

  { header: 'Billing Month', key: 'billing_month', width: 24 },

  { header: 'Quantity', key: 'quantity', width: 24 },

  { header: 'Account Password', key: 'account_password', width: 24 },

  { header: 'Score Range', key: 'score_range', width: 24 },

  { header: 'Search Term', key: 'search_term', width: 24 },

  { header: 'Reset Action', key: 'reset_action', width: 24 },

  { header: 'Submit Action', key: 'submit_action', width: 24 },

  { header: 'Phone Number', key: 'phone_number', width: 24 },

  { header: 'Reminder Time', key: 'reminder_time', width: 24 },

  { header: 'Website Url', key: 'website_url', width: 24 },

  { header: 'Report Week', key: 'report_week', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const QA_COMPREHENSIVE_FIELD_COVERAGE20261105_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'State', key: 'state', width: 24 },

  { header: 'District', key: 'district', width: 24 },

  { header: 'City', key: 'city', width: 24 },

  { header: 'Full Name', key: 'full_name', width: 24 },

  { header: 'Contact Method', key: 'contact_method', width: 24 },

  { header: 'File Upload', key: 'file_upload', width: 24 },

  { header: 'Theme Color', key: 'theme_color', width: 24 },

  { header: 'Start Date', key: 'start_date', width: 24 },

  { header: 'Appointment', key: 'appointment', width: 24 },

  { header: 'Email Address', key: 'email_address', width: 24 },

  { header: 'Internal Token', key: 'internal_token', width: 24 },

  { header: 'Billing Month', key: 'billing_month', width: 24 },

  { header: 'Age', key: 'age', width: 24 },

  { header: 'Account Password', key: 'account_password', width: 24 },

  { header: 'Satisfaction', key: 'satisfaction', width: 24 },

  { header: 'Search Term', key: 'search_term', width: 24 },

  { header: 'Telephone', key: 'telephone', width: 24 },

  { header: 'Preferred Time', key: 'preferred_time', width: 24 },

  { header: 'Website', key: 'website', width: 24 },

  { header: 'Reporting Week', key: 'reporting_week', width: 24 },

  { header: 'Interests', key: 'interests', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const DEMO_FORM_TESTING_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Name', key: 'name', width: 24 },

  { header: 'Multi Select', key: 'multi_select', width: 24 },

  { header: 'Multi Images', key: 'multi_images', width: 24 },

  { header: 'Menu Items', key: 'menu_items', width: 24 },

  { header: 'State Id', key: 'state_id', width: 24 },

  { header: 'District Id', key: 'district_id', width: 24 },

  { header: 'Country Id', key: 'country_id', width: 24 },

  { header: 'External State Id', key: 'external_state_id', width: 24 },

  { header: 'City Id', key: 'city_id', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const STORE_MASTER_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Store Type', key: 'store_type', width: 24 },

  { header: 'Store Id', key: 'store_id', width: 24 },

  { header: 'Store Name', key: 'store_name', width: 24 },

  { header: 'Store Owner Name', key: 'store_owner_name', width: 24 },

  { header: 'Bl Code', key: 'bl_code', width: 24 },

  { header: 'Email', key: 'email', width: 24 },

  { header: 'Phone', key: 'phone', width: 24 },

  { header: 'Time Zone', key: 'time_zone', width: 24 },

  { header: 'Store Format', key: 'store_format', width: 24 },

  { header: 'Opening Time', key: 'opening_time', width: 24 },

  { header: 'Closing Time', key: 'closing_time', width: 24 },

  { header: 'Gst Number', key: 'gst_number', width: 24 },

  { header: 'Fssai Number', key: 'fssai_number', width: 24 },

  { header: 'Fssai Document', key: 'fssai_document', width: 24 },

  { header: 'Compliance Documents', key: 'compliance_documents', width: 24 },

  { header: 'Pincode', key: 'pincode', width: 24 },

  { header: 'State', key: 'state', width: 24 },

  { header: 'District', key: 'district', width: 24 },

  { header: 'City', key: 'city', width: 24 },

  { header: 'Address', key: 'address', width: 24 },

  { header: 'Pricing Group', key: 'pricing_group', width: 24 },

  { header: 'Loyalty Eligibility', key: 'loyalty_eligibility', width: 24 },

  { header: 'Allowed Devices', key: 'allowed_devices', width: 24 },

  { header: 'Central Supplier', key: 'central_supplier', width: 24 },

  { header: 'Local Inventory List', key: 'local_inventory_list', width: 24 },

  { header: 'Deactivation Document', key: 'deactivation_document', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const HQ_USER_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Full Name', key: 'full_name', width: 24 },

  { header: 'Email', key: 'email', width: 24 },

  { header: 'Phone', key: 'phone', width: 24 },

  { header: 'Role Name', key: 'role_name', width: 24 },

  { header: 'Region', key: 'region', width: 24 },

  { header: 'Store Name', key: 'store_name', width: 24 },

  { header: 'Audit Notes', key: 'audit_notes', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const CENTRAL_VENDOR_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Vendor Name', key: 'vendor_name', width: 24 },

  { header: 'Vendor Id', key: 'vendor_id', width: 24 },

  { header: 'Contact Person', key: 'contact_person', width: 24 },

  { header: 'Email', key: 'email', width: 24 },

  { header: 'Phone', key: 'phone', width: 24 },

  { header: 'Gst Number', key: 'gst_number', width: 24 },

  { header: 'Bank Account', key: 'bank_account', width: 24 },

  { header: 'Address', key: 'address', width: 24 },

  { header: 'Compliance Document', key: 'compliance_document', width: 24 },

  { header: 'Contract Reference', key: 'contract_reference', width: 24 },

  { header: 'Sku Mapping', key: 'sku_mapping', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const PRODUCT_SKU_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Sku Name', key: 'sku_name', width: 24 },

  { header: 'Sku Id', key: 'sku_id', width: 24 },

  { header: 'Category', key: 'category', width: 24 },

  { header: 'Details', key: 'details', width: 24 },

  { header: 'Start Date', key: 'start_date', width: 24 },

  { header: 'End Date', key: 'end_date', width: 24 },

  { header: 'Size Variant', key: 'size_variant', width: 24 },

  { header: 'Recipe Name', key: 'recipe_name', width: 24 },

  { header: 'Base Price', key: 'base_price', width: 24 },

  { header: 'Store Availability', key: 'store_availability', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const CAFE_RECIPE_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Recipe Name', key: 'recipe_name', width: 24 },

  { header: 'Recipe Id', key: 'recipe_id', width: 24 },

  { header: 'Sku Name', key: 'sku_name', width: 24 },

  { header: 'Details', key: 'details', width: 24 },

  { header: 'Preparation Steps', key: 'preparation_steps', width: 24 },

  { header: 'Ingredient Name', key: 'ingredient_name', width: 24 },

  { header: 'Quantity', key: 'quantity', width: 24 },

  { header: 'Unit', key: 'unit', width: 24 },

  { header: 'Compliance Certificate', key: 'compliance_certificate', width: 24 },

  { header: 'Version No', key: 'version_no', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const PRICE_PLAN_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Sku Name', key: 'sku_name', width: 24 },

  { header: 'Cluster Name', key: 'cluster_name', width: 24 },

  { header: 'Base Price', key: 'base_price', width: 24 },

  { header: 'Channel', key: 'channel', width: 24 },

  { header: 'Region', key: 'region', width: 24 },

  { header: 'Store Name', key: 'store_name', width: 24 },

  { header: 'Promo Price', key: 'promo_price', width: 24 },

  { header: 'Start Date', key: 'start_date', width: 24 },

  { header: 'End Date', key: 'end_date', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const STORE_CLUSTER_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Cluster Name', key: 'cluster_name', width: 24 },

  { header: 'Cluster Id', key: 'cluster_id', width: 24 },

  { header: 'Store Name', key: 'store_name', width: 24 },

  { header: 'Pricing Group', key: 'pricing_group', width: 24 },

  { header: 'Menu Mapping', key: 'menu_mapping', width: 24 },

  { header: 'Cluster State', key: 'cluster_state', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const LOYALTY_SCHEME_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Customer Name', key: 'customer_name', width: 24 },

  { header: 'Tier Name', key: 'tier_name', width: 24 },

  { header: 'Email', key: 'email', width: 24 },

  { header: 'Phone', key: 'phone', width: 24 },

  { header: 'Loyalty Number', key: 'loyalty_number', width: 24 },

  { header: 'Points Per Hundred', key: 'points_per_hundred', width: 24 },

  { header: 'Spend Threshold', key: 'spend_threshold', width: 24 },

  { header: 'Offer Name', key: 'offer_name', width: 24 },

  { header: 'City', key: 'city', width: 24 },

  { header: 'Start Date', key: 'start_date', width: 24 },

  { header: 'End Date', key: 'end_date', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const STORE_DEVICE_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Device Type', key: 'device_type', width: 24 },

  { header: 'Device Id', key: 'device_id', width: 24 },

  { header: 'Serial Number', key: 'serial_number', width: 24 },

  { header: 'Model Name', key: 'model_name', width: 24 },

  { header: 'Device Status', key: 'device_status', width: 24 },

  { header: 'Store Name', key: 'store_name', width: 24 },

  { header: 'Install Date', key: 'install_date', width: 24 },

  { header: 'Warranty Until', key: 'warranty_until', width: 24 },

  { header: 'Ownership', key: 'ownership', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const SALES_INSIGHT_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Report Name', key: 'report_name', width: 24 },

  { header: 'Store Name', key: 'store_name', width: 24 },

  { header: 'Product Name', key: 'product_name', width: 24 },

  { header: 'Period', key: 'period', width: 24 },

  { header: 'Sales Amount', key: 'sales_amount', width: 24 },

  { header: 'Mailer Note', key: 'mailer_note', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const BOS_STORE_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Store Name', key: 'store_name', width: 24 },

  { header: 'Store Id', key: 'store_id', width: 24 },

  { header: 'Delivery Enabled', key: 'delivery_enabled', width: 24 },

  { header: 'Kiosk Enabled', key: 'kiosk_enabled', width: 24 },

  { header: 'Staff Count', key: 'staff_count', width: 24 },

  { header: 'Local Vendor', key: 'local_vendor', width: 24 },

  { header: 'Stock Alert', key: 'stock_alert', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const STOCK_ORDER_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Order Id', key: 'order_id', width: 24 },

  { header: 'Store Name', key: 'store_name', width: 24 },

  { header: 'Item Name', key: 'item_name', width: 24 },

  { header: 'Quantity', key: 'quantity', width: 24 },

  { header: 'Item Price', key: 'item_price', width: 24 },

  { header: 'Order Status', key: 'order_status', width: 24 },

  { header: 'Payment Method', key: 'payment_method', width: 24 },

  { header: 'Reorder Level', key: 'reorder_level', width: 24 },

  { header: 'Expiry Date', key: 'expiry_date', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const STORE_STAFF_ACCOUNT_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Staff Name', key: 'staff_name', width: 24 },

  { header: 'User Id', key: 'user_id', width: 24 },

  { header: 'Role Name', key: 'role_name', width: 24 },

  { header: 'Store Name', key: 'store_name', width: 24 },

  { header: 'Phone', key: 'phone', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const LOCAL_CAMPAIGN_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Offer Name', key: 'offer_name', width: 24 },

  { header: 'Offer Type', key: 'offer_type', width: 24 },

  { header: 'Store Name', key: 'store_name', width: 24 },

  { header: 'Start Date', key: 'start_date', width: 24 },

  { header: 'End Date', key: 'end_date', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const SHIFT_ROSTER_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Staff Name', key: 'staff_name', width: 24 },

  { header: 'Shift Day', key: 'shift_day', width: 24 },

  { header: 'Shift Date', key: 'shift_date', width: 24 },

  { header: 'Start Time', key: 'start_time', width: 24 },

  { header: 'End Time', key: 'end_time', width: 24 },

  { header: 'Store Name', key: 'store_name', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];


export const OPS_REPORT_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },

  { header: 'Report Name', key: 'report_name', width: 24 },

  { header: 'Store Name', key: 'store_name', width: 24 },

  { header: 'Period', key: 'period', width: 24 },

  { header: 'Prepared By', key: 'prepared_by', width: 24 },

  { header: 'Summary', key: 'summary', width: 24 },

  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];

export const USER_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },
  { header: 'Name', key: 'name', width: 28 },
  { header: 'Email', key: 'email', width: 32 },
  { header: 'Mobile', key: 'mobile', width: 16 },
  { header: 'Mobile 2', key: 'mobile_no2', width: 16 },
  { header: 'Remarks', key: 'remarks', width: 32 },
  { header: 'Photo ID', key: 'photo_id', width: 12 },
  { header: 'Role', key: 'role_name', width: 24 },
  { header: 'Shift', key: 'shift_name', width: 24 },
  { header: 'Primary Branch', key: 'primary_branch_name', width: 28 },
  { header: 'Branch Count', key: 'branch_count', width: 14 },
  { header: 'Status', key: 'status', width: 12 },
  { header: 'Last Login', key: 'last_login', width: 22 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];
