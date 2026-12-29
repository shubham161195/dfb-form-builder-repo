-- Phone numbers exceed INT4 range (e.g. 9999999999); store as VARCHAR like other mobile fields.
ALTER TABLE "vendor_masters"
  ALTER COLUMN "phone1" TYPE VARCHAR(20) USING "phone1"::text,
  ALTER COLUMN "phone2" TYPE VARCHAR(20) USING "phone2"::text;
