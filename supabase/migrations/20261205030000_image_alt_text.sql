-- Optional description for each product photo (docs/PRODUCTION_READINESS.md P2-8).
-- image_alts[i] describes images[i]; used as alt text for screen readers and image search.
alter table public.products
  add column image_alts text[] not null default '{}'
  check (cardinality(image_alts) <= 8 and char_length(array_to_string(image_alts, '')) <= 1600);
