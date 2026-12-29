---
inject: true
to: src/application/validations/entity-status.schema.ts
before: "export const updateUserStatusSchema"
skip_if: "export const update<%= h.changeCase.pascal(name.replace(/-master$/, '')) %>StatusSchema"
---
<%
const pascalEntity = h.changeCase.pascal(name.replace(/-master$/, ''));
%>

export const update<%= pascalEntity %>StatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});
