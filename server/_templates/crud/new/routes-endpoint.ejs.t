---
inject: true
to: src/application/routes/index.ts
after: "// HYGEN_ENDPOINTS"
---
<%
const entity = name.replace(/-master$/, '');
const plural = h.inflection.pluralize(entity);
const pluralKebab = h.changeCase.kebab(plural);
%>
        '<%= pluralKebab %>': '/<%= pluralKebab %>',
