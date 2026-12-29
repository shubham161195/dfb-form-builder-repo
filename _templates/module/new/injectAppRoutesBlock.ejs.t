---
to: src/app/routes.tsx
inject: true
after: hygen:feature-routes
skip_if: "path: '<%= routePath %>'"
---
          {
            path: '<%= routePath %>',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.<%= pluralCamel %>} action="view">
                    <<%= singular %>ListPage />
                  </RoutePermissionGuard>,
                ),
              },
<%_ if (hasAddEdit) { _%>
<%_ if (hasPageForms) { _%>
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.<%= pluralCamel %>} action="add">
                    <<%= singular %>CreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.<%= pluralCamel %>} action="edit">
                    <<%= singular %>EditPage />
                  </RoutePermissionGuard>,
                ),
              },
<%_ } _%>
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.<%= pluralCamel %>} action="view">
                    <<%= singular %>ViewPage />
                  </RoutePermissionGuard>,
                ),
              },
<%_ } _%>
            ],
          },
