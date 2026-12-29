---
inject: true
to: src/application/approval/approval.enums.ts
after: "export enum ApprovalEntityType {"
skip_if: "\\n  <%= h.changeCase.constantCase(name.replace(/-master$/, '')) %> ="
---
<%
// IMPORTANT: skip_if is a RegExp. Anchor on the enum member line (`\n  NAME =`) so a
// shorter name (RECIPE) does not false-match a longer one (DEFAULT_RECIPE).
const entity = name.replace(/-master$/, '');
const approvalEntityType = h.changeCase.constantCase(entity);
%>
  <%= approvalEntityType %> = '<%= approvalEntityType %>',
