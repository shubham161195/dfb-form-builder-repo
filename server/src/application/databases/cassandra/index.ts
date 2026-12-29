/**
 * Cassandra database layer.
 *
 * The approval (maker-checker) engine persists to Apache Cassandra. The data
 * model is query-first and denormalized — see `schema.cql` and the migration
 * report for the collection→table mapping.
 */
export { default as cassandraService } from '@helpers/cassandra.helper';
export { CassandraTables, CassandraUdts, APPROVAL_FEED_BUCKET } from '@config/cassandra';
export { getNextSequence, ensureSequenceAtLeast } from './cassandra-sequence';
