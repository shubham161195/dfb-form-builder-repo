---
inject: true
to: src/swagger.ts
before: // HYGEN_SWAGGER_TAGS
---
<%
const entity = name.replace(/-master$/, '');
const plural = h.inflection.pluralize(entity);
const pluralLabel = plural.charAt(0).toUpperCase() + plural.slice(1);
const singularLabel = entity.charAt(0).toUpperCase() + entity.slice(1);
%>
      {
        name: '<%= pluralLabel %>',
        description:
          '<%= singularLabel %> master data management. JSON request bodies and responses use custom encryption via request_data / response_data. Use /custom-crypto/encrypt and /custom-crypto/decrypt.',
      },
