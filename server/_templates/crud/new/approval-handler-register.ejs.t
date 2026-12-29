---
inject: true
to: src/application/approval/handlers/approval-handler.registry.ts
after: "roleApprovalApplyHandler\\);"
skip_if: "hygen-register:<%= h.changeCase.camel(name.replace(/-master$/, '')) %>ApprovalApplyHandler"
---
<%
const entity = name.replace(/-master$/, '');
%>
    this.register(<%= h.changeCase.camel(entity) %>ApprovalApplyHandler); // hygen-register:<%= h.changeCase.camel(entity) %>ApprovalApplyHandler
