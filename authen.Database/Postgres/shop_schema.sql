-- Schema of the shop (PostgreSQL 13 or newer). Safe to run again: nothing is dropped.
-- psql -d <database> -f shop_schema.sql

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS shop_product (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name         varchar(200)  NOT NULL,
    description  varchar(4000) NOT NULL DEFAULT '',
    price        numeric(14,0) NOT NULL CHECK (price > 0),
    image_url    varchar(1000) NOT NULL DEFAULT '',
    poster       varchar(200)  NOT NULL,             -- name shown to customers
    seller_id    varchar(64)   NOT NULL,             -- MongoDB id of the account that owns the row
    stock        integer       NOT NULL CHECK (stock >= 0),  -- last guard against overselling
    is_active    boolean       NOT NULL DEFAULT true,
    version      integer       NOT NULL DEFAULT 1,   -- optimistic concurrency, see UpdateAsync
    created_at   timestamptz   NOT NULL DEFAULT now()
);

-- The storefront (newest first) reads the primary key backwards and needs no index of its own.
-- "My products" of one seller.
CREATE INDEX IF NOT EXISTS shop_product_seller_idx ON shop_product (seller_id, id DESC);
-- One name per seller: importing the same file twice cannot create duplicates.
CREATE UNIQUE INDEX IF NOT EXISTS shop_product_seller_name_uq ON shop_product (seller_id, lower(name));
-- A B-tree cannot serve ILIKE '%text%'; a trigram index can (search text of 3 characters or more).
CREATE INDEX IF NOT EXISTS shop_product_name_trgm_idx ON shop_product USING gin (name gin_trgm_ops);

CREATE TABLE IF NOT EXISTS shop_order (
    id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id        varchar(64)   NOT NULL,
    -- Sent by the browser: the same key always gives the same order (double click, retry).
    request_key        uuid          NOT NULL,
    status             varchar(16)   NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending', 'paying', 'paid', 'confirmed', 'expired')),
    total              numeric(16,0) NOT NULL CHECK (total > 0),
    payment_method     varchar(16)   NOT NULL DEFAULT '',
    created_at         timestamptz   NOT NULL DEFAULT now(),
    expires_at         timestamptz   NOT NULL,       -- stock is reserved until then
    payment_started_at timestamptz,
    UNIQUE (customer_id, request_key)
);

CREATE INDEX IF NOT EXISTS shop_order_customer_idx ON shop_order (customer_id, id DESC);
-- The expiry worker only looks at open orders, a small part of the table.
CREATE INDEX IF NOT EXISTS shop_order_open_idx ON shop_order (expires_at) WHERE status IN ('pending', 'paying');

CREATE TABLE IF NOT EXISTS shop_order_line (
    order_id     bigint        NOT NULL REFERENCES shop_order (id) ON DELETE CASCADE,
    product_id   bigint        NOT NULL REFERENCES shop_product (id),
    product_name varchar(200)  NOT NULL,             -- name and price at the time of purchase
    price        numeric(14,0) NOT NULL,
    quantity     integer       NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (order_id, product_id)
);

CREATE INDEX IF NOT EXISTS shop_order_line_product_idx ON shop_order_line (product_id);

CREATE TABLE IF NOT EXISTS shop_payment (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id    bigint        NOT NULL REFERENCES shop_order (id) ON DELETE CASCADE,
    method      varchar(16)   NOT NULL,
    amount      numeric(16,0) NOT NULL,
    status      varchar(16)   NOT NULL DEFAULT 'processing'
                CHECK (status IN ('processing', 'succeeded', 'failed')),
    reference   varchar(100)  NOT NULL DEFAULT '',
    created_at  timestamptz   NOT NULL DEFAULT now(),
    finished_at timestamptz
);

CREATE INDEX IF NOT EXISTS shop_payment_order_idx ON shop_payment (order_id);
-- An order can never be paid twice, whatever the application does.
CREATE UNIQUE INDEX IF NOT EXISTS shop_payment_once_uq ON shop_payment (order_id) WHERE status = 'succeeded';
