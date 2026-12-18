-- The country a visit came from (WEB-70), from Cloudflare's own lookup
-- (request.cf.country), on view events only, as ref and referrer are.
-- Country only: no city, region or network. Unknown and Tor are null.
ALTER TABLE events ADD COLUMN country TEXT;
