-- Book sales: "It's All GAY" (God, AI, You) by Eugene Karoki, KES 200 via Paystack (M-Pesa or card).
-- Run once in Supabase > SQL editor. Then create a PRIVATE storage bucket named "books"
-- and upload the PDF to it as its-all-gay.pdf (or set BOOK_FILE to its name).

create table if not exists book_orders (
  reference   text primary key,
  name        text not null,
  email       text not null,
  phone       text,
  amount      numeric(10,2) not null,
  currency    text not null default 'KES',
  status      text not null default 'pending' check (status in ('pending','paid','failed','abandoned')),
  channel     text,
  paid_at     timestamptz,
  downloads   int not null default 0,
  created_at  timestamptz not null default now()
);

-- Only the server (service role) touches this table. No policies = no access from the browser.
alter table book_orders enable row level security;
revoke all on book_orders from anon, authenticated;

create index if not exists book_orders_email_idx on book_orders (email);
