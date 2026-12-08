-- Listing views per stone per UTC day, for supplier and admin analytics. Additive table, no foreign keys.
CREATE TABLE GemstoneViewDaily (
    gemstoneId VARCHAR(191) NOT NULL,
    viewDate DATE NOT NULL,
    views INTEGER NOT NULL DEFAULT 0,
    tradeViews INTEGER NOT NULL DEFAULT 0,

    INDEX GemstoneViewDaily_viewDate_idx(viewDate),
    PRIMARY KEY (gemstoneId, viewDate)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
