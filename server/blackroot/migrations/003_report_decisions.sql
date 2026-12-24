ALTER TABLE br_online.reports ADD COLUMN decisions jsonb NOT NULL DEFAULT '[]'
 CHECK(jsonb_typeof(decisions)='array' AND jsonb_array_length(decisions)<=50);
