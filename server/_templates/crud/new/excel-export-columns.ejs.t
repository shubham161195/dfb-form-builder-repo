---
inject: true
to: src/application/helpers/excel-export.builder.ts
before: "export const USER_EXPORT_COLUMNS"
skip_if: "export const <%= h.changeCase.constantCase(name.replace(/-master$/, '')) %>_EXPORT_COLUMNS"
---
<%
// IMPORTANT: skip_if is a RegExp. Match the full `export const NAME_EXPORT_COLUMNS`
// declaration so RECIPE_EXPORT_COLUMNS does not false-match DEFAULT_RECIPE_EXPORT_COLUMNS.
const entity = name.replace(/-master$/, '');
const pascalEntity = h.changeCase.pascal(entity);
const approvalEntityType = h.changeCase.constantCase(entity);
const fieldList = (locals.fields || '').split(',').filter(Boolean);
const skipFields = ['created_by', 'updated_by', 'created_at', 'updated_at', 'status'];
const apiFields = fieldList.filter(f => !skipFields.includes(f.split(':')[0].trim()));
%>
export const <%= approvalEntityType %>_EXPORT_COLUMNS: ExcelColumn[] = [
  { header: 'ID', key: 'id', width: 10 },
<% apiFields.forEach(field => {
  const fn = field.split(':')[0].trim();
  const header = fn.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
%>
  { header: '<%= header %>', key: '<%= fn %>', width: 24 },
<% }) %>
  { header: 'Status', key: 'status', width: 12 },
  { header: 'Created At', key: 'created_at', width: 22 },
  { header: 'Updated At', key: 'updated_at', width: 22 },
];
