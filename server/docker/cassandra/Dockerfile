FROM cassandra:4.1

# Default local-dev credentials are empty (AllowAllAuthenticator).
# Production deployments should override cassandra.yaml / use secrets.

EXPOSE 9042

HEALTHCHECK --interval=30s --timeout=10s --start-period=90s --retries=5 \
  CMD cqlsh -e "DESCRIBE KEYSPACES" || exit 1
