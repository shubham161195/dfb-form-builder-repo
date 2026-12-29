---
inject: true
to: src/application/databases/prisma/seeders/approval-policies.seeder.ts
after: "// HYGEN_APPROVAL_POLICIES"
skip_if: "entityType: ApprovalEntityType\\.<%= h.changeCase.constantCase(name.replace(/-master$/, '')) %>,"
---
<%
// IMPORTANT: skip_if is a RegExp. Match the full `entityType: ApprovalEntityType.X,`
// token so RECIPE does not false-match DEFAULT_RECIPE.
const entity = name.replace(/-master$/, '');
const approvalEntityType = h.changeCase.constantCase(entity);
const menuRouteKey = h.changeCase.constantCase(h.inflection.pluralize(entity));
%>
  { entityType: ApprovalEntityType.<%= approvalEntityType %>, menuRoute: MenuRoute.<%= menuRouteKey %> },
