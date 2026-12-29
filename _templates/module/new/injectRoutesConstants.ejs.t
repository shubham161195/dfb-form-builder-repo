---
to: src/constants/routes.ts
inject: true
after: hygen:routes
skip_if: "<%= pluralCamel %>: '<%= moduleUrl %>'"
---
  <%= pluralCamel %>: '<%= moduleUrl %>',
<%_ if (hasAddEdit) { _%>
  <%= singularCamel %>Detail: (id: string) => `<%= moduleUrl %>/${id}`,
<%_ if (hasPageForms) { _%>
  <%= singularCamel %>Create: '<%= moduleUrl %>/create',
  <%= singularCamel %>Edit: (id: string) => `<%= moduleUrl %>/edit/${id}`,
<%_ } _%>
<%_ } _%>
