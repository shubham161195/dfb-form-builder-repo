---
inject: true
to: src/application/databases/prisma/models/user-master.prisma
before: "  // HYGEN_USER_RELATIONS"
skip_if: "@relation\\(\"<%= h.changeCase.snake(name) %>_created_by\"\\)"
---
<%
// IMPORTANT: skip_if must match the full @relation("..._created_by") string.
// A bare "..._created_by" substring false-matches longer names
// (e.g. recipe_master_created_by inside default_recipe_master_created_by)
// and silently skips the inject.
const pascal = h.changeCase.pascal(name);
const pluralEntity = h.inflection.pluralize(name.replace(/-master$/, ''));
const relationPrefix = h.changeCase.snake(name);
const createdField = 'created' + h.changeCase.pascal(pluralEntity);
const updatedField = 'updated' + h.changeCase.pascal(pluralEntity);
%>
  <%- createdField %> <%- pascal %>[] @relation("<%- relationPrefix %>_created_by")
  <%- updatedField %> <%- pascal %>[] @relation("<%- relationPrefix %>_updated_by")
