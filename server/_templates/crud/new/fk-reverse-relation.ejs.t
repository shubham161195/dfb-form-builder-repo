---
inject: true
to: "<% const _s=['parent_id','created_by','updated_by']; const _self=String(name||'').replace(/-master$/,''); const _fl=(locals.fields||'').split(',').filter(Boolean); const _fk=_fl.map(f=>f.split(':')).map(([n,t])=>({fn:String(n||'').trim(),raw:String(t||'').trim().toLowerCase().replace(/[?]$/,'')})).find(f=>f.fn.endsWith('_id')&&!_s.includes(f.fn)&&(f.raw==='number'||f.raw==='numner')&&f.fn.slice(0,-3).replace(/_/g,'-')!==_self); const _fkName=_fk?_fk.fn:''; %>src/application/databases/prisma/models/<%= _fkName ? h.changeCase.kebab(_fkName.replace(/_id$/,'')) + '-master' : 'user-master' %>.prisma"
before: "  @@index\\(\\[status\\]\\)"
skip_if: "<% const _s2=['parent_id','created_by','updated_by']; const _self2=String(name||'').replace(/-master$/,''); const _fl2=(locals.fields||'').split(',').filter(Boolean); const _fk2=_fl2.map(f=>f.split(':')).map(([n,t])=>({fn:String(n||'').trim(),raw:String(t||'').trim().toLowerCase().replace(/[?]$/,'')})).find(f=>f.fn.endsWith('_id')&&!_s2.includes(f.fn)&&(f.raw==='number'||f.raw==='numner')&&f.fn.slice(0,-3).replace(/_/g,'-')!==_self2); const _fkName2=_fk2?_fk2.fn:''; %><%= _fkName2 ? '@relation\\\\(\"' + h.changeCase.snake(name) + '_' + _fkName2.replace(/_id$/,'') + '\"\\\\)' : 'model UserMaster' %>"
---
<%
// NOTE: only the first `*_id` field (excluding parent_id/created_by/updated_by) gets a
// reverse relation injected. If a model has 2+ FK fields, reverse relations for the
// 2nd+ FK must be added manually (documented limitation).
//
// IMPORTANT: hygen treats `before` / `skip_if` as RegExp. Escape [ ] ( ) when anchoring
// on Prisma lines like `@@index([status])`, otherwise the inject is a silent no-op.
// Use the full `@relation("...")` form in skip_if so shorter entity names (e.g. recipe)
// do not false-match longer ones (e.g. default_recipe).
const skip = ['parent_id', 'created_by', 'updated_by'];
const self = String(name || '').replace(/-master$/, '');
const fieldList = (locals.fields || '').split(',').filter(Boolean);
const fk = fieldList
  .map(f => f.split(':'))
  .map(([fieldName, fieldType]) => ({
    fn: String(fieldName || '').trim(),
    raw: String(fieldType || '').trim().toLowerCase().replace(/\?$/, ''),
  }))
  .find((field) => field.fn.endsWith('_id') && !skip.includes(field.fn) && (field.raw === 'number' || field.raw === 'numner') && field.fn.slice(0, -3).replace(/_/g, '-') !== self);
const fkName = fk ? fk.fn : '';
%>
<% if (fkName) {
  const relatedEntity = fkName.replace(/_id$/, '');
  const pascal = h.changeCase.pascal(name);
  const relationPrefix = h.changeCase.snake(name);
  const relationName = relationPrefix + '_' + relatedEntity;
  const pluralField = h.inflection.pluralize(name.replace(/-master$/, ''));
%>
  <%= pluralField %> <%= pascal %>[] @relation("<%= relationName %>")
<% } %>
