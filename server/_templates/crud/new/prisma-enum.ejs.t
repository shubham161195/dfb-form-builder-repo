---
to: src/application/databases/prisma/enums/<%= h.changeCase.kebab(name.replace(/-master$/, '')) %>-status.prisma
---
<%
const entity = name.replace(/-master$/, '');
const pascalEntity = h.changeCase.pascal(entity);
// Always snake_case DB enum name (Category → category_status_enum).
const enumPrefix = h.changeCase.snake(entity);
%>
enum <%= pascalEntity %>Status {
  ACTIVE    @map("active")
  INACTIVE  @map("inactive")

  @@map("<%= enumPrefix %>_status_enum")
}
