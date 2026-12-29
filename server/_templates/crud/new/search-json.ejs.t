---
to: uploads/search/<%= name %>-search.json
---
<%
const fieldList = (locals.fields || '').split(',').filter(Boolean);
const skipFields = ['created_by', 'updated_by', 'created_at', 'updated_at', 'status'];
const apiFields = fieldList.filter(f => !skipFields.includes(f.split(':')[0].trim()));
function normalizeFieldType(fieldType, fieldName) {
  const raw = (fieldType || 'string').trim().toLowerCase().replace(/\?$/, '');
  if (/phone|mobile/.test(fieldName.toLowerCase())) return 'string';
  if (raw === 'number' || raw === 'numner') return 'number';
  if (raw === 'boolean') return 'boolean';
  if (raw === 'json') return 'json';
  return 'string';
}
function isImageField(fieldName) {
  return fieldName.trim().toLowerCase().startsWith('image');
}
const searchableFields = apiFields
  .map((field) => {
    const fieldName = field.split(':')[0].trim();
    const prismaField = h.changeCase.camel(fieldName);
    const fieldType = normalizeFieldType(field.split(':')[1], fieldName);
    return { prismaField, fieldType, fieldName };
  })
  .filter(
    (f) =>
      f.fieldType !== 'number' &&
      f.fieldType !== 'boolean' &&
      f.fieldType !== 'json' &&
      !isImageField(f.fieldName)
  )
  .map((f) => f.prismaField);
const searchFieldsJson =
  searchableFields.length > 0
    ? searchableFields.map((f) => '"' + f + '"').join(', ')
    : '';
%>
{
  "module": "<%= name %>",
  "searchFields": [<%= searchFieldsJson %>]
}
