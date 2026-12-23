-- For every month, compares the three months ending then with the same three months a year earlier.
-- It also repeats the comparison without the one company that moved the total most.
CREATE OR REPLACE TABLE signals AS
WITH ends AS (
  SELECT unnest(generate_series(DATE '2024-11-01', (SELECT date_trunc('month', max(received)) - INTERVAL 1 MONTH FROM complaints), INTERVAL 1 MONTH))::DATE AS month
),
windows AS (
  SELECT month,
         (month - INTERVAL 2 MONTH)::DATE  AS now_from,  (month + INTERVAL 1 MONTH)::DATE  AS now_to,
         (month - INTERVAL 14 MONTH)::DATE AS then_from, (month - INTERVAL 11 MONTH)::DATE AS then_to
  FROM ends
),
by_company AS (
  SELECT w.month, c.product, c.issue, c.company,
         count(*) FILTER (WHERE received >= now_from  AND received < now_to)  AS now_n,
         count(*) FILTER (WHERE received >= then_from AND received < then_to) AS then_n
  FROM windows w
  JOIN complaints c ON (received >= now_from AND received < now_to) OR (received >= then_from AND received < then_to)
  GROUP BY ALL
),
totals AS (
  SELECT month, product, issue, sum(now_n)::INT AS now_n, sum(then_n)::INT AS then_n, count(*) FILTER (WHERE now_n > 0) AS companies
  FROM by_company GROUP BY ALL
),
-- The company that pushed the total furthest in the direction it moved.
mover AS (
  SELECT b.month, b.product, b.issue, b.now_n AS top_now, b.then_n AS top_then
  FROM by_company b JOIN totals t USING (month, product, issue)
  QUALIFY row_number() OVER (
    PARTITION BY b.month, b.product, b.issue
    ORDER BY (b.now_n - b.then_n) * CASE WHEN t.now_n >= t.then_n THEN 1 ELSE -1 END DESC, b.company) = 1
)
SELECT t.*, m.top_now::INT AS top_now, m.top_then::INT AS top_then
FROM totals t JOIN mover m USING (month, product, issue)
ORDER BY month, product, issue;

-- How cases ended. Recent complaints are left out because many are still open.
CREATE OR REPLACE TABLE outcomes AS
SELECT product, issue, count(*) AS closed,
       round(avg((response = 'Closed with monetary relief')::INT), 4)     AS money_back,
       round(avg((response = 'Closed with non-monetary relief')::INT), 4) AS other_fix
FROM complaints
WHERE response LIKE 'Closed%'
  AND received >= (SELECT date_trunc('month', max(received)) - INTERVAL 14 MONTH FROM complaints)
  AND received <  (SELECT date_trunc('month', max(received)) - INTERVAL 2 MONTH FROM complaints)
GROUP BY ALL;

CREATE OR REPLACE TABLE monthly AS
SELECT product, issue, date_trunc('month', received)::DATE AS month, count(*)::INT AS n
FROM complaints GROUP BY ALL ORDER BY ALL;
