-- CCLS ADRAR: commercial product units and kiosk pricing
-- Run once in Supabase SQL Editor. Existing product rows remain unchanged.
alter table public.products
  add column if not exists sale_basis text not null default 'bulk_qtx'
    check (sale_basis in ('bulk_qtx','kg','liter')),
  add column if not exists package_label text not null default '',
  add column if not exists package_size numeric(14,3) not null default 0
    check (package_size >= 0),
  add column if not exists package_unit text not null default 'none'
    check (package_unit in ('kg','liter','none')),
  add column if not exists subsidized_unit_price numeric(14,2) not null default 0
    check (subsidized_unit_price >= 0),
  add column if not exists ttc_unit_price numeric(14,2) not null default 0
    check (ttc_unit_price >= 0),
  add column if not exists kiosk_visible boolean not null default false;

create index if not exists products_kiosk_visible_idx
  on public.products (kiosk_visible) where kiosk_visible = true;

alter table public.products
  add column if not exists image_url text not null default '';
