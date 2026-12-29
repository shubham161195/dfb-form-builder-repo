FROM postgres:16-alpine
 
# Fixes "locale: not found" warning during initdb by installing full locale support

RUN apk add --no-cache musl-locales musl-locales-lang
 
# Optional: bake in any custom init SQL/scripts

# COPY ./init-scripts/ /docker-entrypoint-initdb.d/
 
# Optional: custom postgresql.conf tuned for this environment

# COPY ./postgresql.conf /etc/postgresql/postgresql.conf

# CMD ["postgres", "-c", "config_file=/etc/postgresql/postgresql.conf"]
 