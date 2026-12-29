---
inject: true
to: src/application/helpers/status.helper.ts
before: "export function isAlreadyInactiveError"
skip_if: "export function to<%= h.changeCase.pascal(name.replace(/-master$/, '')) %>Status\\("
---
<%
const entity = name.replace(/-master$/, '');
const pascalEntity = h.changeCase.pascal(entity);
const statusEnum = pascalEntity + 'Status';
%>
export function to<%= pascalEntity %>Status(status: EntityActiveStatus): <%= statusEnum %> {
  return status === 'active' ? <%= statusEnum %>.ACTIVE : <%= statusEnum %>.INACTIVE;
}

