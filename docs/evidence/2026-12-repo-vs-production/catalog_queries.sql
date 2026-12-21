-- Task #71: schema catalog snapshot, used to compare production with a local
-- database rebuilt from supabase/migrations (PR #28 branch).
--
-- READ ONLY. This is one SELECT over the system catalogs. It does not write,
-- create or change anything, and it reads no member data (no rows from app
-- tables, no auth.users rows). Function bodies are reduced to md5 hashes.
--
-- How to run on production (Supabase dashboard > SQL Editor):
--   1. Paste this whole file and press Run. It returns about 18 rows, one per
--      section, with columns: section | item_count | items (JSON).
--   2. Use the result's "Export > Download CSV" (or "Copy as CSV") and save it
--      as production_catalog.csv next to this file.
--
-- The same file runs locally with:
--   psql --csv -f catalog_queries.sql > local_catalog.csv

WITH
app_roles AS (
  SELECT 0::oid AS oid, 'PUBLIC'::text AS name
  UNION ALL
  SELECT oid, rolname::text FROM pg_roles
  WHERE rolname IN ('anon', 'authenticated', 'service_role')
),
rels AS (
  SELECT c.oid, n.nspname::text AS schema, c.relname::text AS name, c.relkind,
         c.relowner, c.relacl, c.relrowsecurity, c.relforcerowsecurity,
         c.reloptions
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind IN ('r', 'p', 'v', 'm', 'S', 'f')
    AND NOT EXISTS (SELECT 1 FROM pg_depend d
                    WHERE d.objid = c.oid AND d.deptype = 'e')
),
procs AS (
  SELECT p.oid, n.nspname::text AS schema, p.proname::text AS name,
         pg_get_function_identity_arguments(p.oid) AS args, p.prokind,
         p.prosecdef, p.proconfig, p.proowner, p.proacl, p.provolatile,
         p.prosrc, l.lanname::text AS lang,
         pg_get_function_result(p.oid) AS result
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  JOIN pg_language l ON l.oid = p.prolang
  WHERE n.nspname = 'public'
    AND NOT EXISTS (SELECT 1 FROM pg_depend d
                    WHERE d.objid = p.oid AND d.deptype = 'e')
),
sections AS (

  -- 1. Server version (deparsed policy/view text can vary by major version).
  SELECT 'meta' AS section,
         jsonb_build_array(jsonb_build_object(
           'key', 'server_version',
           'server_version', current_setting('server_version'))) AS items

  UNION ALL
  -- 2. Extensions.
  SELECT 'extensions',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', e.extname, 'version', e.extversion,
           'schema', n.nspname) ORDER BY e.extname), '[]')
  FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace

  UNION ALL
  -- 3. Enums in public.
  SELECT 'enums',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', x.typname, 'labels', x.labels) ORDER BY x.typname), '[]')
  FROM (
    SELECT t.typname::text AS typname,
           jsonb_agg(e.enumlabel ORDER BY e.enumsortorder) AS labels
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    JOIN pg_enum e ON e.enumtypid = t.oid
    WHERE n.nspname = 'public'
    GROUP BY t.typname
  ) x

  UNION ALL
  -- 4. Relations in public: kind, owner, RLS enabled / forced, options.
  SELECT 'relations',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', r.name,
           'kind', r.relkind::text,
           'owner', pg_get_userbyid(r.relowner),
           'rls_enabled', r.relrowsecurity,
           'rls_forced', r.relforcerowsecurity,
           'options', r.reloptions) ORDER BY r.name), '[]')
  FROM rels r

  UNION ALL
  -- 5. Columns of tables and views: type, default, nullability, identity.
  SELECT 'columns',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', r.name || '.' || a.attname,
           'type', format_type(a.atttypid, a.atttypmod),
           'not_null', a.attnotnull,
           'default', pg_get_expr(ad.adbin, ad.adrelid),
           'identity', nullif(a.attidentity::text, ''),
           'generated', nullif(a.attgenerated::text, ''))
           ORDER BY r.name, a.attname), '[]')
  FROM rels r
  JOIN pg_attribute a ON a.attrelid = r.oid AND a.attnum > 0
                     AND NOT a.attisdropped
  LEFT JOIN pg_attrdef ad ON ad.adrelid = a.attrelid AND ad.adnum = a.attnum
  WHERE r.relkind IN ('r', 'p', 'v', 'm', 'f')

  UNION ALL
  -- 6. Constraints (keyed by table + definition, so auto-generated names
  --    that differ between databases are reported separately).
  SELECT 'constraints',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', r.name || ' :: ' || pg_get_constraintdef(c.oid),
           'name', c.conname,
           'type', c.contype::text,
           'deferrable', c.condeferrable)
           ORDER BY r.name, pg_get_constraintdef(c.oid)), '[]')
  FROM pg_constraint c JOIN rels r ON r.oid = c.conrelid

  UNION ALL
  -- 7. Indexes.
  SELECT 'indexes',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', r.name || '.' || ic.relname,
           'definition', pg_get_indexdef(i.indexrelid))
           ORDER BY r.name, ic.relname), '[]')
  FROM pg_index i
  JOIN rels r ON r.oid = i.indrelid
  JOIN pg_class ic ON ic.oid = i.indexrelid

  UNION ALL
  -- 8. Views: options (security_invoker etc.) and normalized definition.
  SELECT 'views',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', r.name,
           'kind', r.relkind::text,
           'options', r.reloptions,
           'definition_md5', md5(regexp_replace(pg_get_viewdef(r.oid, true),
                                                '\s+', ' ', 'g')),
           'definition', regexp_replace(pg_get_viewdef(r.oid, true),
                                        '\s+', ' ', 'g'))
           ORDER BY r.name), '[]')
  FROM rels r WHERE r.relkind IN ('v', 'm')

  UNION ALL
  -- 9. Functions: security, search_path / other settings, body hash.
  --    body_md5_norm ignores whitespace and line-ending differences.
  SELECT 'functions',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', p.name || '(' || p.args || ')',
           'kind', p.prokind::text,
           'language', p.lang,
           'returns', p.result,
           'security', CASE WHEN p.prosecdef THEN 'DEFINER' ELSE 'INVOKER' END,
           'volatility', p.provolatile::text,
           'config', p.proconfig,
           'owner', pg_get_userbyid(p.proowner),
           'body_md5_norm', md5(btrim(regexp_replace(p.prosrc, '\s+', ' ', 'g'))),
           'body_md5_raw', md5(p.prosrc))
           ORDER BY p.name, p.args), '[]')
  FROM procs p

  UNION ALL
  -- 10. Table / view / sequence privileges for PUBLIC, anon, authenticated,
  --     service_role (NULL ACL is expanded to the built-in default).
  SELECT 'relation_grants',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', g.name || ' -> ' || g.grantee,
           'privileges', g.privs) ORDER BY g.name, g.grantee), '[]')
  FROM (
    SELECT r.name, ar.name AS grantee,
           string_agg(x.privilege_type, ',' ORDER BY x.privilege_type) AS privs
    FROM rels r
    CROSS JOIN LATERAL aclexplode(coalesce(r.relacl,
        acldefault(CASE WHEN r.relkind = 'S' THEN 's' ELSE 'r' END::"char",
                   r.relowner))) x
    JOIN app_roles ar ON ar.oid = x.grantee
    GROUP BY r.name, ar.name
  ) g

  UNION ALL
  -- 11. Column-level privileges (only columns with their own ACL).
  SELECT 'column_grants',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', g.col || ' -> ' || g.grantee,
           'privileges', g.privs) ORDER BY g.col, g.grantee), '[]')
  FROM (
    SELECT r.name || '.' || a.attname AS col, ar.name AS grantee,
           string_agg(x.privilege_type, ',' ORDER BY x.privilege_type) AS privs
    FROM rels r
    JOIN pg_attribute a ON a.attrelid = r.oid AND a.attnum > 0
                       AND NOT a.attisdropped AND a.attacl IS NOT NULL
    CROSS JOIN LATERAL aclexplode(a.attacl) x
    JOIN app_roles ar ON ar.oid = x.grantee
    GROUP BY 1, 2
  ) g

  UNION ALL
  -- 12. Function EXECUTE privileges (NULL ACL = default = PUBLIC EXECUTE).
  SELECT 'function_grants',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', g.fn || ' -> ' || g.grantee,
           'privileges', g.privs) ORDER BY g.fn, g.grantee), '[]')
  FROM (
    SELECT p.name || '(' || p.args || ')' AS fn, ar.name AS grantee,
           string_agg(x.privilege_type, ',' ORDER BY x.privilege_type) AS privs
    FROM procs p
    CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,
                                           acldefault('f'::"char", p.proowner))) x
    JOIN app_roles ar ON ar.oid = x.grantee
    GROUP BY 1, 2
  ) g

  UNION ALL
  -- 13. Default privileges that apply to new objects in public.
  SELECT 'default_privileges',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', g.owner || ' / ' || g.objtype || ' -> ' || g.grantee,
           'privileges', g.privs)
           ORDER BY g.owner, g.objtype, g.grantee), '[]')
  FROM (
    SELECT pg_get_userbyid(d.defaclrole) AS owner,
           d.defaclobjtype::text
             || CASE WHEN d.defaclnamespace = 0 THEN ' (all schemas)'
                     ELSE '' END AS objtype,
           ar.name AS grantee,
           string_agg(x.privilege_type, ',' ORDER BY x.privilege_type) AS privs
    FROM pg_default_acl d
    LEFT JOIN pg_namespace n ON n.oid = d.defaclnamespace
    CROSS JOIN LATERAL aclexplode(d.defaclacl) x
    JOIN app_roles ar ON ar.oid = x.grantee
    WHERE d.defaclnamespace = 0 OR n.nspname = 'public'
    GROUP BY 1, 2, 3
  ) g

  UNION ALL
  -- 14. RLS policies on public tables and storage.objects.
  SELECT 'policies',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', p.schemaname || '.' || p.tablename || ' :: ' || p.policyname,
           'permissive', p.permissive,
           'cmd', p.cmd,
           'roles', p.roles,
           'qual', regexp_replace(p.qual, '\s+', ' ', 'g'),
           'with_check', regexp_replace(p.with_check, '\s+', ' ', 'g'))
           ORDER BY p.schemaname, p.tablename, p.policyname), '[]')
  FROM pg_policies p
  WHERE p.schemaname = 'public'
     OR (p.schemaname = 'storage' AND p.tablename = 'objects')

  UNION ALL
  -- 15. Triggers on public tables, plus any trigger in auth / storage that
  --     calls a public function (e.g. the new-user profile trigger).
  SELECT 'triggers',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', tn.nspname || '.' || tc.relname || ' :: ' || t.tgname,
           'enabled', t.tgenabled::text,
           'definition', pg_get_triggerdef(t.oid))
           ORDER BY tn.nspname, tc.relname, t.tgname), '[]')
  FROM pg_trigger t
  JOIN pg_class tc ON tc.oid = t.tgrelid
  JOIN pg_namespace tn ON tn.oid = tc.relnamespace
  JOIN pg_proc fp ON fp.oid = t.tgfoid
  JOIN pg_namespace fn ON fn.oid = fp.pronamespace
  WHERE NOT t.tgisinternal
    AND (tn.nspname = 'public'
         OR (tn.nspname IN ('auth', 'storage') AND fn.nspname = 'public'))

  UNION ALL
  -- 16. Storage buckets (configuration only, no objects).
  SELECT 'storage_buckets',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', b.id,
           'name', b.name,
           'public', b.public,
           'file_size_limit', b.file_size_limit,
           'allowed_mime_types', b.allowed_mime_types) ORDER BY b.id), '[]')
  FROM storage.buckets b

  UNION ALL
  -- 17. Tables published to Realtime.
  SELECT 'publication_tables',
         coalesce(jsonb_agg(jsonb_build_object(
           'key', pt.pubname || ' :: ' || pt.schemaname || '.' || pt.tablename)
           ORDER BY pt.pubname, pt.schemaname, pt.tablename), '[]')
  FROM pg_publication_tables pt
  WHERE pt.schemaname = 'public'

  UNION ALL
  -- 18. Migration history recorded by the Supabase CLI / GitHub integration
  --     (version and name only, not the SQL text). Read through
  --     query_to_xml so the snapshot still runs if that table does not exist.
  SELECT 'migration_history',
         CASE WHEN to_regclass('supabase_migrations.schema_migrations') IS NULL
              THEN '[{"key": "__schema_migrations_table_missing__"}]'::jsonb
              ELSE (
                SELECT coalesce(jsonb_agg(jsonb_build_object(
                         'key', m.version, 'name', m.name)
                         ORDER BY m.version), '[]')
                FROM (
                  SELECT (xpath('/row/version/text()', r))[1]::text AS version,
                         (xpath('/row/name/text()', r))[1]::text AS name
                  FROM unnest(xpath('/table/row', query_to_xml(
                    'SELECT version, name FROM supabase_migrations.schema_migrations',
                    false, false, ''))) AS r
                ) m)
         END
)
SELECT section,
       jsonb_array_length(items) AS item_count,
       items::text AS items
FROM sections
ORDER BY array_position(ARRAY[
  'meta', 'extensions', 'enums', 'relations', 'columns', 'constraints',
  'indexes', 'views', 'functions', 'relation_grants', 'column_grants',
  'function_grants', 'default_privileges', 'policies', 'triggers',
  'storage_buckets', 'publication_tables', 'migration_history'], section);
