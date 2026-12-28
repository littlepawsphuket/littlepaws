-- Keep the shared contact field readable by older staff builds and documents.
WITH source AS (
 SELECT id,trim(line_id) AS v FROM customers
 WHERE archived=0 AND trim(line_id)<>'' AND trim(line_id) NOT LIKE '%(%)%(%)'
), normalized AS (
 SELECT id, CASE
  WHEN lower(v) LIKE '%(fb)' THEN rtrim(substr(v,1,length(v)-4))||' (Facebook)'
  WHEN lower(v) LIKE '%(facebook)' THEN rtrim(substr(v,1,length(v)-10))||' (Facebook)'
  WHEN lower(v) LIKE '%(line)' THEN rtrim(substr(v,1,length(v)-6))||' (LINE)'
  WHEN lower(v) LIKE 'line : %' AND v NOT LIKE '%(%)' THEN trim(substr(v,7))||' (LINE)'
 END AS contact FROM source
)
UPDATE customers SET line_id=n.contact FROM normalized n
WHERE customers.id=n.id AND n.contact IS NOT NULL AND customers.line_id<>n.contact
AND length(n.contact)<=120 AND substr(n.contact,1,1)<>' ';
