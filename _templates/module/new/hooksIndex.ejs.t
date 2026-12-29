---
to: src/features/<%= folder %>/hooks/index.ts
---
export * from './<%= pluralCamel %>Keys'
export * from './use<%= plural %>Query'
export * from './use<%= plural %>ActiveListQuery'
<%_ if (hasAddEdit) { _%>
export * from './use<%= singular %>Query'
<%_ } _%>
export * from './use<%= singular %>Mutations'
