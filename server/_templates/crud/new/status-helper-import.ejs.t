---
inject: true
to: src/application/helpers/status.helper.ts
after: "import { BranchStatus, UserStatus"
skip_if: "[:, ]<%= h.changeCase.pascal(name.replace(/-master$/, '')) %>Status\\b"
---
<%
// IMPORTANT: skip_if is a RegExp. Require a token boundary before the enum name so
// RecipeStatus does not false-match inside DefaultRecipeStatus.
const statusEnum = h.changeCase.pascal(name.replace(/-master$/, '')) + 'Status';
%>
, <%= statusEnum %>
