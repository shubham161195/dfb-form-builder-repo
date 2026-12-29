---
inject: true
to: src/application/constants/rbac.constants.ts
after: "// HYGEN_API_ROUTES"
skip_if: "<%= h.changeCase.constantCase(h.inflection.pluralize(name.replace(/-master$/, ''))) %>: '/admin/<%= h.changeCase.kebab(h.inflection.pluralize(name.replace(/-master$/, ''))) %>'"
---
<%
const entity = name.replace(/-master$/, '');
const plural = h.inflection.pluralize(entity);
const pluralKebab = h.changeCase.kebab(plural);
const menuRouteKey = h.changeCase.constantCase(plural);
%>
  <%= menuRouteKey %>: '/admin/<%= pluralKebab %>',
