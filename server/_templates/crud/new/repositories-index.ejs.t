---
inject: true
to: src/application/repositories/index.ts
after: "// HYGEN_REPOSITORY_EXPORTS"
---
<%
const entity = name.replace(/-master$/, '');
const pascalEntity = h.changeCase.pascal(entity);
%>
/** <%= pascalEntity %> data access */
export { default as <%= h.changeCase.camel(entity) %>Repository } from './<%= h.changeCase.kebab(entity) %>.repository';
