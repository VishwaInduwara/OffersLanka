-- Real merchants created by the first live sync had no category yet. Give each
-- one the category of its offers so the merchant directory can group them.
update public.merchants m
set category_id = sub.category_id
from (
  select distinct on (o.merchant_id) o.merchant_id, oc.category_id
  from public.offers o
  join public.offer_categories oc on oc.offer_id = o.id
  where o.merchant_id is not null and oc.category_id is not null
  order by o.merchant_id, oc.category_id
) sub
where m.id = sub.merchant_id
  and m.category_id is null
  and m.is_demo = false;
