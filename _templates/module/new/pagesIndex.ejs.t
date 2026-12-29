---
to: src/features/<%= folder %>/pages/index.ts
---
export { default as <%= singular %>ListPage } from './<%= singular %>ListPage'
<%_ if (hasAddEdit) { _%>
export { default as <%= singular %>ViewPage } from './<%= singular %>ViewPage'
<%_ if (hasPageForms) { _%>
export { default as <%= singular %>CreatePage } from './<%= singular %>CreatePage'
export { default as <%= singular %>EditPage } from './<%= singular %>EditPage'
<%_ } _%>
<%_ } _%>
