---
inject: true
to: src/application/routes/index.ts
after: // HYGEN_ROUTES_USE
---
<%
const entity = name.replace(/-master$/, '');
const plural = h.inflection.pluralize(entity);
const pluralKebab = h.changeCase.kebab(plural);
const pluralLabel = plural.charAt(0).toUpperCase() + plural.slice(1);
%>
/**
 * <%= pluralLabel %> routes
 */
router.use('/<%= pluralKebab %>', <%= h.changeCase.camel(name) %>Routes);
