---
inject: true
to: src/application/approval/pending/entity-pending-storage.registry.ts
after: "// HYGEN_PENDING_STORAGE_REGISTER"
skip_if: "hygen-register:<%= h.changeCase.camel(name.replace(/-master$/, '')) %>PendingStorageHandler"
---
<%
const entity = name.replace(/-master$/, '');
%>
    this.register(<%= h.changeCase.camel(entity) %>PendingStorageHandler); // hygen-register:<%= h.changeCase.camel(entity) %>PendingStorageHandler
