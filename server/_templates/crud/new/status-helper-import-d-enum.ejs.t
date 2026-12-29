---
inject: true
to: src/application/helpers/status.helper.ts
after: // HYGEN_STATUS_ENUM_IMPORTS
skip_if: "(?:^|,|\\n)\\s*<%= h.changeCase.pascal(name.replace(/-master$/, '')) %>Status\\b"
---
<%
// IMPORTANT: skip_if is a RegExp. Anchor on a whole import token so RecipeStatus
// does not false-match inside DefaultRecipeStatus / DefaultRecipeMasterStatus.
const statusEnum = h.changeCase.pascal(name.replace(/-master$/, '')) + 'Status';
%>
  <%= statusEnum %>,
