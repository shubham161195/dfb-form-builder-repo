---
to: src/app/routes.tsx
inject: true
after: hygen:lazy-imports
skip_if: features/<%= folder %>/pages/<%= singular %>ListPage
---
const <%= singular %>ListPage = lazy(() => import('@/features/<%= folder %>/pages/<%= singular %>ListPage'))
<%_ if (hasAddEdit) { _%>
const <%= singular %>ViewPage = lazy(() => import('@/features/<%= folder %>/pages/<%= singular %>ViewPage'))
<%_ if (hasPageForms) { _%>
const <%= singular %>CreatePage = lazy(() => import('@/features/<%= folder %>/pages/<%= singular %>CreatePage'))
const <%= singular %>EditPage = lazy(() => import('@/features/<%= folder %>/pages/<%= singular %>EditPage'))
<%_ } _%>
<%_ } _%>
