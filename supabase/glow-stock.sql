-- Glow Collections: products and opening stock from the stock taking of 1 Dec 2026 (97 items).
-- Run once in Supabase > SQL Editor. Safe to run twice: items already there by name are left alone,
-- and opening stock is only added to items that have no stock yet. Only touches Glow Collections.
--  * price = the first price on the list; the second price is saved as "Lowest price" on each item
--    (a field shown in Products > Edit). Cost is 0: the owner fills in cost prices in Products.
--  * category = "Main - Sub", e.g. "Ladies - Dresses".
--  * two items had no quantity on the list (Short dresses with belt, Wicton cotton panties): stock 0,
--    so the till will not sell them until the owner adds their stock.
do $$
declare bid uuid; br uuid; n int; added int; stocked int;
begin
  select count(*) into n from businesses where name ilike 'glow collection%';
  if n <> 1 then raise exception 'Expected 1 business named Glow collection, found %', n; end if;
  select id into bid from businesses where name ilike 'glow collection%';
  select id into br from branches where business_id = bid order by created_at limit 1;
  if br is null then raise exception 'Glow Collections has no branch'; end if;

  -- "Lowest price" field on every item (Products > Edit)
  update businesses
     set custom_fields = coalesce(custom_fields, '[]'::jsonb) || '[{"key": "lowest_price", "label": "Lowest price", "type": "number"}]'::jsonb
   where id = bid and not coalesce(custom_fields, '[]'::jsonb) @> '[{"key": "lowest_price"}]'::jsonb;

  create temp table glow_in(name text, qty numeric, unit text, price numeric, lowest numeric, category text) on commit drop;
  insert into glow_in values
    ('Bras', 4, 'pc', 550, 500, 'Underwear - Ladies'),
    ('Marvins', 8, 'pc', 250, 150, 'Accessories - Headwear'),
    ('Thrifted trench coats', 4, 'pc', 1800, 1000, 'Ladies - Jackets & sweaters'),
    ('Poncho', 4, 'pc', 1800, 1400, 'Ladies - Jackets & sweaters'),
    ('Men jeans', 12, 'pc', 1500, 1300, 'Men - Bottoms'),
    ('Men official trousers', 3, 'pc', 1500, 850, 'Men - Bottoms'),
    ('Khaki trousers', 1, 'pc', 1000, null, 'Men - Bottoms'),
    ('Cotton vests (pack)', 3, 'pack', 500, null, 'Underwear - Vests'),
    ('Life vests', 15, 'pc', 100, 80, 'Underwear - Vests'),
    ('Ladies shorts (jeans, leather, chiffon)', 6, 'pc', 1200, 1000, 'Ladies - Bottoms'),
    ('Ladies jeans', 17, 'pc', 1500, 1200, 'Ladies - Bottoms'),
    ('Thrifted jeans', 12, 'pc', 800, 600, 'Ladies - Bottoms'),
    ('Kids jeans', 4, 'pc', 1200, 900, 'Kids - Boys & girls'),
    ('Ladies official trousers', 3, 'pc', 1700, 1600, 'Ladies - Bottoms'),
    ('Ladies 2pc trouser and top', 9, 'pc', 1800, 1500, 'Ladies - Sets'),
    ('Dera 2pc', 4, 'pc', 1200, 850, 'Ladies - Sets'),
    ('Short 2pc set', 3, 'pc', 1700, 1600, 'Ladies - Sets'),
    ('Jumpsuit', 5, 'pc', 1400, 1000, 'Ladies - Sets'),
    ('Dera', 1, 'pc', 800, null, 'Ladies - Dresses'),
    ('Headscarves', 9, 'pc', 250, 200, 'Accessories - Headwear'),
    ('Gym wear', 3, 'pc', 800, 700, 'Ladies - Sets'),
    ('Ronde tight', 1, 'pc', 900, 800, 'Ladies - Bottoms'),
    ('Tights', 12, 'pc', 400, 250, 'Ladies - Bottoms'),
    ('Palazzo', 1, 'pc', 400, null, 'Ladies - Bottoms'),
    ('Pull neck', 1, 'pc', 350, null, 'Ladies - Tops'),
    ('Kids girls tops', 6, 'pc', 400, 300, 'Kids - Girls'),
    ('Kids boys t-shirts', 7, 'pc', 600, 400, 'Kids - Boys'),
    ('Crop tops', 11, 'pc', 600, 350, 'Ladies - Tops'),
    ('Bodysuit tops', 3, 'pc', 900, 600, 'Ladies - Tops'),
    ('Kids sweaters', 4, 'pc', 600, 450, 'Kids - Boys & girls'),
    ('Kids jacket', 1, 'pc', 1000, null, 'Kids - Boys & girls'),
    ('Boys 2pc and 3pc sets', 7, 'pc', 2000, 1800, 'Kids - Boys'),
    ('Boys tracksuit', 1, 'pc', 1300, 1200, 'Kids - Boys'),
    ('Girls 2pc trouser and top', 6, 'pc', 2000, 1500, 'Kids - Girls'),
    ('Girls dresses', 15, 'pc', 1800, 1300, 'Kids - Girls'),
    ('Girls 3pc skirt and top', 2, 'pc', 1500, null, 'Kids - Girls'),
    ('Kids thrifted dresses', 3, 'pc', 900, 700, 'Kids - Girls'),
    ('Girls dress (single)', 1, 'pc', 850, null, 'Kids - Girls'),
    ('Men jerseys', 10, 'pc', 550, 400, 'Men - Tops'),
    ('3D t-shirts', 2, 'pc', 500, null, 'Men - Tops'),
    ('Men polo shirts', 10, 'pc', 900, 750, 'Men - Tops'),
    ('Men t-shirts', 4, 'pc', 800, 700, 'Men - Tops'),
    ('Men sweaters', 3, 'pc', 900, 800, 'Men - Tops'),
    ('Men official shirts', 4, 'pc', 500, null, 'Men - Tops'),
    ('Ladies official shirts', 10, 'pc', 1200, 800, 'Ladies - Tops'),
    ('Chiffon tops', 3, 'pc', 500, 400, 'Ladies - Tops'),
    ('Thrifted ladies tops', 28, 'pc', 500, 250, 'Ladies - Tops'),
    ('Ladies light hoodies', 2, 'pc', 800, 600, 'Ladies - Jackets & sweaters'),
    ('Sweater tops', 1, 'pc', 800, 700, 'Ladies - Tops'),
    ('Boho skirts', 1, 'pc', 1200, null, 'Ladies - Skirts'),
    ('Official skirts', 1, 'pc', 750, 700, 'Ladies - Skirts'),
    ('Thrifted skirts', 10, 'pc', 550, 350, 'Ladies - Skirts'),
    ('Knitted sweater (600)', 1, 'pc', 600, null, 'Ladies - Jackets & sweaters'),
    ('Ladies leather jackets', 2, 'pc', 1800, 1500, 'Ladies - Jackets & sweaters'),
    ('Leather jacket with fur', 1, 'pc', 2500, null, 'Ladies - Jackets & sweaters'),
    ('Knitted sweater (900)', 1, 'pc', 900, null, 'Ladies - Jackets & sweaters'),
    ('Women sweaters', 6, 'pc', 1800, null, 'Ladies - Jackets & sweaters'),
    ('Women kimono sweaters', 2, 'pc', 2200, null, 'Ladies - Jackets & sweaters'),
    ('Straight bodycon dress', 3, 'pc', 1000, null, 'Ladies - Dresses'),
    ('Shimmer short dress', 2, 'pc', 800, 700, 'Ladies - Dresses'),
    ('Knitted dress', 2, 'pc', 1500, 1400, 'Ladies - Dresses'),
    ('Official dress', 2, 'pc', 1600, 1500, 'Ladies - Dresses'),
    ('Long-sleeved shirt dress', 4, 'pc', 1500, null, 'Ladies - Dresses'),
    ('Long dress', 2, 'pc', 1500, 1400, 'Ladies - Dresses'),
    ('2pc skirt and top', 1, 'pc', 1000, 900, 'Ladies - Sets'),
    ('Dress with belt', 1, 'pc', 1400, 1300, 'Ladies - Dresses'),
    ('Short dresses with belt', 0, 'pc', 1000, 900, 'Ladies - Dresses'),
    ('Flowered chiffon dress', 1, 'pc', 1800, null, 'Ladies - Dresses'),
    ('Black dress with belt', 1, 'pc', 1000, null, 'Ladies - Dresses'),
    ('White dress with belt', 1, 'pc', 1600, 1500, 'Ladies - Dresses'),
    ('Sleeveless brown dress', 1, 'pc', 1600, 1500, 'Ladies - Dresses'),
    ('Skater dress, stripes', 2, 'pc', 1200, 1100, 'Ladies - Dresses'),
    ('Skater dress, plain', 3, 'pc', 1300, 1200, 'Ladies - Dresses'),
    ('Skater dress, mustard', 1, 'pc', 1500, 1300, 'Ladies - Dresses'),
    ('Thrifted dresses (1300)', 3, 'pc', 1300, 1200, 'Ladies - Dresses'),
    ('Velvet dresses', 3, 'pc', 900, 800, 'Ladies - Dresses'),
    ('Thrifted dresses (1000)', 5, 'pc', 1000, 800, 'Ladies - Dresses'),
    ('Sport shorts', 2, 'pc', 300, 250, 'Men - Bottoms'),
    ('Yeshi boxers', 5, 'pc', 200, null, 'Underwear - Men'),
    ('Brazil boxers', 14, 'pc', 230, 200, 'Underwear - Men'),
    ('Kids boys boxers (Best)', 9, 'pc', 150, null, 'Underwear - Kids'),
    ('Kids small boxers', 7, 'pc', 100, null, 'Underwear - Kids'),
    ('Cheke panties', 4, 'pc', 100, null, 'Underwear - Ladies'),
    ('Wicton cotton panties', 0, 'pc', 150, null, 'Underwear - Ladies'),
    ('Doll shoes', 3, 'pc', 500, null, 'Shoes'),
    ('Sandals', 2, 'pc', 550, 500, 'Shoes'),
    ('Slippers', 1, 'pc', 180, 150, 'Shoes'),
    ('Boys jeans', 1, 'pc', 750, 700, 'Kids - Boys'),
    ('Boys polo shorts', 1, 'pc', 600, 500, 'Kids - Boys'),
    ('Rubbers', 3, 'pc', 500, null, 'Shoes'),
    ('Handkerchiefs', 3, 'pc', 30, null, 'Accessories - Other'),
    ('Dresses on offer', 6, 'pc', 500, null, 'Ladies - Dresses'),
    ('Blue dress', 1, 'pc', 750, null, 'Ladies - Dresses'),
    ('Net pant', 1, 'pc', 250, 230, 'Underwear - Ladies'),
    ('Kids skirt (thrifted)', 1, 'pc', 500, null, 'Kids - Girls'),
    ('Belt', 1, 'pc', 200, null, 'Accessories - Belts'),
    ('Big belts', 2, 'pc', 800, null, 'Accessories - Belts');

  insert into categories(business_id, name)
    select bid, c from (values ('Accessories - Belts'), ('Accessories - Headwear'), ('Accessories - Other'), ('Kids - Boys'), ('Kids - Boys & girls'), ('Kids - Girls'), ('Ladies - Bottoms'), ('Ladies - Dresses'), ('Ladies - Jackets & sweaters'), ('Ladies - Sets'), ('Ladies - Skirts'), ('Ladies - Tops'), ('Men - Bottoms'), ('Men - Tops'), ('Shoes'), ('Underwear - Kids'), ('Underwear - Ladies'), ('Underwear - Men'), ('Underwear - Vests')) v(c)
    on conflict do nothing;

  insert into products(business_id, name, price, cost, unit, track_stock, low_stock_level, category, custom)
    select bid, g.name, g.price, 0, g.unit, true, 1, g.category,
           case when g.lowest is null then '{}'::jsonb else jsonb_build_object('lowest_price', g.lowest::text) end
      from glow_in g
     where not exists (select 1 from products p where p.business_id = bid and lower(p.name) = lower(g.name));
  get diagnostics added = row_count;

  -- opening stock, only for items with no stock yet (the movement is the record Stock > History shows)
  insert into stock_movements(business_id, branch_id, product_id, change, reason)
    select bid, br, p.id, g.qty, 'Opening stock (stock taking 1 Dec 2026)'
      from glow_in g join products p on p.business_id = bid and lower(p.name) = lower(g.name)
     where g.qty > 0 and not exists (select 1 from stock s where s.product_id = p.id and s.branch_id = br);
  insert into stock(product_id, branch_id, business_id, qty)
    select p.id, br, bid, g.qty
      from glow_in g join products p on p.business_id = bid and lower(p.name) = lower(g.name)
     where g.qty > 0 and not exists (select 1 from stock s where s.product_id = p.id and s.branch_id = br);
  get diagnostics stocked = row_count;
  raise notice 'Glow Collections: % items added, % given opening stock', added, stocked;
end $$;

-- check: should show 97 items, 419 pieces in stock
select count(*) as items, sum(coalesce(s.qty, 0)) as pieces, count(*) filter (where p.cost = 0) as cost_to_fill
  from products p left join stock s on s.product_id = p.id
 where p.business_id = (select id from businesses where name ilike 'glow collection%');
