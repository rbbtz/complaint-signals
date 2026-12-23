-- Loads the public complaint file and keeps money transfers, wallets and virtual currency.
-- $FILE is replaced with the path to complaints.csv.
CREATE OR REPLACE TABLE complaints AS
SELECT
  "Date received"::DATE              AS received,
  "Sub-product"                      AS product,
  "Issue"                            AS issue,
  "Company"                          AS company,
  "Company response to consumer"     AS response
FROM read_csv('$FILE', header = true, all_varchar = true, quote = '"', escape = '"')
WHERE "Product" = 'Money transfer, virtual currency, or money service'
  AND "Sub-product" IN ('Mobile or digital wallet', 'Domestic (US) money transfer',
                        'International money transfer', 'Virtual currency')
  AND "Date received"::DATE >= DATE '2023-09-01';
