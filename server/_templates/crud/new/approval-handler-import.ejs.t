---
inject: true
to: src/application/approval/handlers/approval-handler.registry.ts
after: "import roleApprovalApplyHandler from './role-approval-apply.handler';"
skip_if: "import <%= h.changeCase.camel(name.replace(/-master$/, '')) %>ApprovalApplyHandler from"
---
<%
const entity = name.replace(/-master$/, '');
%>
import <%= h.changeCase.camel(entity) %>ApprovalApplyHandler from './<%= h.changeCase.kebab(entity) %>-approval-apply.handler';
