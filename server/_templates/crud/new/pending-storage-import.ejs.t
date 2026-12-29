---
inject: true
to: src/application/approval/pending/entity-pending-storage.registry.ts
after: "// HYGEN_PENDING_STORAGE_IMPORTS"
skip_if: "import <%= h.changeCase.camel(name.replace(/-master$/, '')) %>PendingStorageHandler from"
---
<%
const entity = name.replace(/-master$/, '');
%>
import <%= h.changeCase.camel(entity) %>PendingStorageHandler from './<%= h.changeCase.kebab(entity) %>-pending-storage.handler';
