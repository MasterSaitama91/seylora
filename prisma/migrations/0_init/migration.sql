-- CreateTable
CREATE TABLE `Organization` (
    `id` VARCHAR(191) NOT NULL,
    `type` ENUM('PLATFORM', 'SUPPLIER', 'RETAILER') NOT NULL,
    `status` ENUM('APPLICANT', 'APPROVED', 'SUSPENDED', 'REJECTED') NOT NULL DEFAULT 'APPLICANT',
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `legalName` VARCHAR(191) NULL,
    `country` VARCHAR(191) NULL,
    `city` VARCHAR(191) NULL,
    `website` VARCHAR(191) NULL,
    `contactName` VARCHAR(191) NULL,
    `contactEmail` VARCHAR(191) NULL,
    `contactPhone` VARCHAR(191) NULL,
    `applicationJson` JSON NULL,
    `reviewNotes` TEXT NULL,
    `approvedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Organization_slug_key`(`slug`),
    INDEX `Organization_type_status_idx`(`type`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SupplierProfile` (
    `orgId` VARCHAR(191) NOT NULL,
    `specialties` VARCHAR(191) NULL,
    `yearsInBusiness` INTEGER NULL,
    `sellsOtherChannels` BOOLEAN NOT NULL DEFAULT true,
    `commissionPct` DECIMAL(5, 2) NULL,
    `payoutNotes` TEXT NULL,

    PRIMARY KEY (`orgId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RetailerProfile` (
    `orgId` VARCHAR(191) NOT NULL,
    `businessType` VARCHAR(191) NULL,
    `taxId` VARCHAR(191) NULL,
    `platform` VARCHAR(191) NULL,
    `monthlyVolume` VARCHAR(191) NULL,
    `verifiedAt` DATETIME(3) NULL,

    PRIMARY KEY (`orgId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `role` ENUM('SUPERADMIN', 'OPS', 'SUPPLIER', 'RETAILER') NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    `lastLoginAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OrganizationMembership` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `role` ENUM('OWNER', 'ADMIN', 'MEMBER') NOT NULL DEFAULT 'MEMBER',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `OrganizationMembership_orgId_idx`(`orgId`),
    UNIQUE INDEX `OrganizationMembership_userId_orgId_key`(`userId`, `orgId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Session` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `tokenHash` VARCHAR(191) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `ip` VARCHAR(191) NULL,
    `userAgent` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Session_tokenHash_key`(`tokenHash`),
    INDEX `Session_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SupplierFeed` (
    `id` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `sourceType` ENUM('CSV_URL', 'GOOGLE_SHEET', 'FIXTURE') NOT NULL,
    `sourceUrl` TEXT NULL,
    `sheetId` VARCHAR(191) NULL,
    `tabName` VARCHAR(191) NULL,
    `schemaVersion` VARCHAR(191) NOT NULL DEFAULT '1.0',
    `status` ENUM('PENDING', 'ACTIVE', 'PAUSED', 'ERROR') NOT NULL DEFAULT 'PENDING',
    `syncIntervalMin` INTEGER NOT NULL DEFAULT 60,
    `lastRunAt` DATETIME(3) NULL,
    `lastSuccessAt` DATETIME(3) NULL,
    `lastError` TEXT NULL,
    `lockedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `SupplierFeed_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FeedSyncRun` (
    `id` VARCHAR(191) NOT NULL,
    `feedId` VARCHAR(191) NOT NULL,
    `trigger` ENUM('SCHEDULED', 'MANUAL') NOT NULL,
    `status` ENUM('RUNNING', 'SUCCESS', 'PARTIAL', 'FAILED') NOT NULL DEFAULT 'RUNNING',
    `startedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `endedAt` DATETIME(3) NULL,
    `sourceHash` VARCHAR(191) NULL,
    `rowsSeen` INTEGER NOT NULL DEFAULT 0,
    `added` INTEGER NOT NULL DEFAULT 0,
    `updated` INTEGER NOT NULL DEFAULT 0,
    `unchanged` INTEGER NOT NULL DEFAULT 0,
    `quarantined` INTEGER NOT NULL DEFAULT 0,
    `missing` INTEGER NOT NULL DEFAULT 0,
    `errorSummary` TEXT NULL,
    `diffJson` JSON NULL,

    INDEX `FeedSyncRun_feedId_startedAt_idx`(`feedId`, `startedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SourceInventoryRow` (
    `id` VARCHAR(191) NOT NULL,
    `feedId` VARCHAR(191) NOT NULL,
    `supplierSku` VARCHAR(191) NOT NULL,
    `rowNumber` INTEGER NULL,
    `rawJson` JSON NOT NULL,
    `rowHash` VARCHAR(191) NOT NULL,
    `status` ENUM('VALID', 'INVALID', 'MISSING') NOT NULL DEFAULT 'VALID',
    `validationErrors` JSON NULL,
    `firstSeenAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastSeenAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastImportedAt` DATETIME(3) NULL,
    `missingSince` DATETIME(3) NULL,

    UNIQUE INDEX `SourceInventoryRow_feedId_supplierSku_key`(`feedId`, `supplierSku`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Gemstone` (
    `id` VARCHAR(191) NOT NULL,
    `publicId` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `supplierOrgId` VARCHAR(191) NOT NULL,
    `supplierSku` VARCHAR(191) NOT NULL,
    `gemstoneType` VARCHAR(191) NOT NULL,
    `variety` VARCHAR(191) NULL,
    `species` VARCHAR(191) NULL,
    `originCountry` VARCHAR(191) NULL,
    `originRegion` VARCHAR(191) NULL,
    `originEvidence` ENUM('SUPPLIER_DECLARED', 'LAB_DOCUMENTED') NOT NULL DEFAULT 'SUPPLIER_DECLARED',
    `shape` VARCHAR(191) NULL,
    `caratWeight` DECIMAL(8, 3) NULL,
    `lengthMm` DECIMAL(6, 2) NULL,
    `widthMm` DECIMAL(6, 2) NULL,
    `depthMm` DECIMAL(6, 2) NULL,
    `color` VARCHAR(191) NULL,
    `colorDescription` VARCHAR(191) NULL,
    `clarity` VARCHAR(191) NULL,
    `transparency` VARCHAR(191) NULL,
    `cutQuality` VARCHAR(191) NULL,
    `treatment` ENUM('UNHEATED', 'HEATED', 'DIFFUSION_TREATED', 'FRACTURE_FILLED', 'OTHER', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
    `treatmentDetails` TEXT NULL,
    `certificationLab` VARCHAR(191) NULL,
    `certificateNumber` VARCHAR(191) NULL,
    `certificateUrl` TEXT NULL,
    `supplierPriceUsd` DECIMAL(12, 2) NULL,
    `supplierAvailability` ENUM('AVAILABLE', 'ON_HOLD', 'SOLD', 'WITHDRAWN') NOT NULL DEFAULT 'AVAILABLE',
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `description` TEXT NULL,
    `supplierUpdatedAt` DATETIME(3) NULL,
    `listingState` ENUM('DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'WITHDRAWN') NOT NULL DEFAULT 'DRAFT',
    `availabilityState` ENUM('AVAILABLE', 'PENDING_SUPPLIER_CONFIRMATION', 'CONFIRMED_RESERVED', 'ORDERED', 'SOLD', 'UNAVAILABLE') NOT NULL DEFAULT 'UNAVAILABLE',
    `mediaComplete` BOOLEAN NOT NULL DEFAULT false,
    `mediaException` BOOLEAN NOT NULL DEFAULT false,
    `mediaExceptionNote` VARCHAR(191) NULL,
    `validationErrors` JSON NULL,
    `sourceMissingSince` DATETIME(3) NULL,
    `lastSyncedAt` DATETIME(3) NULL,
    `platformUpdatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reviewNotes` TEXT NULL,
    `publishedAt` DATETIME(3) NULL,
    `changeSeq` BIGINT NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Gemstone_publicId_key`(`publicId`),
    UNIQUE INDEX `Gemstone_slug_key`(`slug`),
    INDEX `Gemstone_listingState_availabilityState_idx`(`listingState`, `availabilityState`),
    INDEX `Gemstone_gemstoneType_originCountry_idx`(`gemstoneType`, `originCountry`),
    INDEX `Gemstone_changeSeq_idx`(`changeSeq`),
    UNIQUE INDEX `Gemstone_supplierOrgId_supplierSku_key`(`supplierOrgId`, `supplierSku`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GemstoneMedia` (
    `id` VARCHAR(191) NOT NULL,
    `gemstoneId` VARCHAR(191) NOT NULL,
    `kind` ENUM('PHOTO', 'VIDEO') NOT NULL,
    `slot` INTEGER NOT NULL,
    `sourceUrl` TEXT NOT NULL,
    `storagePath` VARCHAR(191) NULL,
    `mimeType` VARCHAR(191) NULL,
    `bytes` INTEGER NULL,
    `width` INTEGER NULL,
    `height` INTEGER NULL,
    `status` ENUM('PENDING', 'APPROVED', 'FAILED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `error` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `GemstoneMedia_gemstoneId_kind_slot_key`(`gemstoneId`, `kind`, `slot`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryEvent` (
    `id` VARCHAR(191) NOT NULL,
    `gemstoneId` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `fromState` VARCHAR(191) NULL,
    `toState` VARCHAR(191) NULL,
    `actorType` VARCHAR(191) NOT NULL,
    `actorId` VARCHAR(191) NULL,
    `meta` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `InventoryEvent_gemstoneId_createdAt_idx`(`gemstoneId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PricingRule` (
    `id` VARCHAR(191) NOT NULL,
    `scope` ENUM('GLOBAL', 'CATEGORY', 'GEMSTONE', 'RETAILER', 'NEGOTIATED') NOT NULL,
    `retailerOrgId` VARCHAR(191) NULL,
    `gemstoneId` VARCHAR(191) NULL,
    `category` VARCHAR(191) NULL,
    `markupPct` DECIMAL(6, 3) NOT NULL,
    `fixedSellUsd` DECIMAL(12, 2) NULL,
    `effectiveFrom` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `effectiveTo` DATETIME(3) NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `reason` TEXT NULL,
    `createdBy` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `PricingRule_scope_active_idx`(`scope`, `active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PriceSnapshot` (
    `id` VARCHAR(191) NOT NULL,
    `gemstoneId` VARCHAR(191) NOT NULL,
    `retailerOrgId` VARCHAR(191) NULL,
    `supplierPriceUsd` DECIMAL(12, 2) NOT NULL,
    `markupPct` DECIMAL(6, 3) NOT NULL,
    `sellPriceUsd` DECIMAL(12, 2) NOT NULL,
    `ruleId` VARCHAR(191) NULL,
    `ruleScope` VARCHAR(191) NOT NULL,
    `context` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PriceSnapshot_gemstoneId_createdAt_idx`(`gemstoneId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AvailabilityHold` (
    `id` VARCHAR(191) NOT NULL,
    `publicId` VARCHAR(191) NOT NULL,
    `gemstoneId` VARCHAR(191) NOT NULL,
    `retailerOrgId` VARCHAR(191) NOT NULL,
    `status` ENUM('PENDING_SUPPLIER_CONFIRMATION', 'CONFIRMED', 'EXPIRED', 'REJECTED', 'CANCELLED', 'CONVERTED') NOT NULL DEFAULT 'PENDING_SUPPLIER_CONFIRMATION',
    `idempotencyKey` VARCHAR(191) NULL,
    `priceSnapshotId` VARCHAR(191) NOT NULL,
    `sellPriceUsd` DECIMAL(12, 2) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `confirmedAt` DATETIME(3) NULL,
    `releasedAt` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `sandbox` BOOLEAN NOT NULL DEFAULT false,
    `createdBy` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AvailabilityHold_publicId_key`(`publicId`),
    UNIQUE INDEX `AvailabilityHold_idempotencyKey_key`(`idempotencyKey`),
    INDEX `AvailabilityHold_gemstoneId_status_idx`(`gemstoneId`, `status`),
    INDEX `AvailabilityHold_retailerOrgId_status_idx`(`retailerOrgId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Order` (
    `id` VARCHAR(191) NOT NULL,
    `publicId` VARCHAR(191) NOT NULL,
    `retailerOrgId` VARCHAR(191) NOT NULL,
    `holdId` VARCHAR(191) NULL,
    `status` ENUM('PLACED', 'CONFIRMED', 'FULFILLING', 'SHIPPED', 'DELIVERED', 'CANCELLED') NOT NULL DEFAULT 'PLACED',
    `idempotencyKey` VARCHAR(191) NULL,
    `sandbox` BOOLEAN NOT NULL DEFAULT false,
    `subtotalUsd` DECIMAL(12, 2) NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `shippingJson` JSON NULL,
    `trackingJson` JSON NULL,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Order_publicId_key`(`publicId`),
    UNIQUE INDEX `Order_holdId_key`(`holdId`),
    UNIQUE INDEX `Order_idempotencyKey_key`(`idempotencyKey`),
    INDEX `Order_retailerOrgId_status_idx`(`retailerOrgId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OrderItem` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `gemstoneId` VARCHAR(191) NOT NULL,
    `priceSnapshotId` VARCHAR(191) NOT NULL,
    `sellPriceUsd` DECIMAL(12, 2) NOT NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ApiCredential` (
    `id` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `keyPrefix` VARCHAR(191) NOT NULL,
    `keyHash` VARCHAR(191) NOT NULL,
    `scopes` VARCHAR(191) NOT NULL,
    `sandbox` BOOLEAN NOT NULL DEFAULT false,
    `lastUsedAt` DATETIME(3) NULL,
    `revokedAt` DATETIME(3) NULL,
    `createdBy` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ApiCredential_keyHash_key`(`keyHash`),
    INDEX `ApiCredential_orgId_idx`(`orgId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `WebhookEndpoint` (
    `id` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `url` TEXT NOT NULL,
    `secret` VARCHAR(191) NOT NULL,
    `events` VARCHAR(191) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `WebhookDelivery` (
    `id` VARCHAR(191) NOT NULL,
    `endpointId` VARCHAR(191) NOT NULL,
    `eventType` VARCHAR(191) NOT NULL,
    `payload` JSON NOT NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `status` VARCHAR(191) NOT NULL DEFAULT 'QUEUED',
    `lastStatus` INTEGER NULL,
    `lastError` TEXT NULL,
    `nextAttempt` DATETIME(3) NULL,
    `deliveredAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `WebhookDelivery_status_nextAttempt_idx`(`status`, `nextAttempt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `JobQueue` (
    `id` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `payload` JSON NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'QUEUED',
    `runAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `maxAttempts` INTEGER NOT NULL DEFAULT 3,
    `lockedAt` DATETIME(3) NULL,
    `lockedBy` VARCHAR(191) NULL,
    `lastError` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `JobQueue_status_runAt_idx`(`status`, `runAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditEvent` (
    `id` VARCHAR(191) NOT NULL,
    `actorId` VARCHAR(191) NULL,
    `action` VARCHAR(191) NOT NULL,
    `targetType` VARCHAR(191) NULL,
    `targetId` VARCHAR(191) NULL,
    `meta` JSON NULL,
    `ip` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AuditEvent_targetType_targetId_idx`(`targetType`, `targetId`),
    INDEX `AuditEvent_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PlatformSetting` (
    `key` VARCHAR(191) NOT NULL,
    `value` JSON NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CmsPage` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `metaTitle` VARCHAR(191) NULL,
    `metaDesc` VARCHAR(191) NULL,
    `bodyMd` LONGTEXT NOT NULL,
    `published` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `CmsPage_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `SupplierProfile` ADD CONSTRAINT `SupplierProfile_orgId_fkey` FOREIGN KEY (`orgId`) REFERENCES `Organization`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RetailerProfile` ADD CONSTRAINT `RetailerProfile_orgId_fkey` FOREIGN KEY (`orgId`) REFERENCES `Organization`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrganizationMembership` ADD CONSTRAINT `OrganizationMembership_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrganizationMembership` ADD CONSTRAINT `OrganizationMembership_orgId_fkey` FOREIGN KEY (`orgId`) REFERENCES `Organization`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Session` ADD CONSTRAINT `Session_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SupplierFeed` ADD CONSTRAINT `SupplierFeed_orgId_fkey` FOREIGN KEY (`orgId`) REFERENCES `Organization`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FeedSyncRun` ADD CONSTRAINT `FeedSyncRun_feedId_fkey` FOREIGN KEY (`feedId`) REFERENCES `SupplierFeed`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SourceInventoryRow` ADD CONSTRAINT `SourceInventoryRow_feedId_fkey` FOREIGN KEY (`feedId`) REFERENCES `SupplierFeed`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Gemstone` ADD CONSTRAINT `Gemstone_supplierOrgId_fkey` FOREIGN KEY (`supplierOrgId`) REFERENCES `Organization`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GemstoneMedia` ADD CONSTRAINT `GemstoneMedia_gemstoneId_fkey` FOREIGN KEY (`gemstoneId`) REFERENCES `Gemstone`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryEvent` ADD CONSTRAINT `InventoryEvent_gemstoneId_fkey` FOREIGN KEY (`gemstoneId`) REFERENCES `Gemstone`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PricingRule` ADD CONSTRAINT `PricingRule_retailerOrgId_fkey` FOREIGN KEY (`retailerOrgId`) REFERENCES `Organization`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PricingRule` ADD CONSTRAINT `PricingRule_gemstoneId_fkey` FOREIGN KEY (`gemstoneId`) REFERENCES `Gemstone`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PriceSnapshot` ADD CONSTRAINT `PriceSnapshot_gemstoneId_fkey` FOREIGN KEY (`gemstoneId`) REFERENCES `Gemstone`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PriceSnapshot` ADD CONSTRAINT `PriceSnapshot_retailerOrgId_fkey` FOREIGN KEY (`retailerOrgId`) REFERENCES `Organization`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AvailabilityHold` ADD CONSTRAINT `AvailabilityHold_gemstoneId_fkey` FOREIGN KEY (`gemstoneId`) REFERENCES `Gemstone`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AvailabilityHold` ADD CONSTRAINT `AvailabilityHold_retailerOrgId_fkey` FOREIGN KEY (`retailerOrgId`) REFERENCES `Organization`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AvailabilityHold` ADD CONSTRAINT `AvailabilityHold_priceSnapshotId_fkey` FOREIGN KEY (`priceSnapshotId`) REFERENCES `PriceSnapshot`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_retailerOrgId_fkey` FOREIGN KEY (`retailerOrgId`) REFERENCES `Organization`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_holdId_fkey` FOREIGN KEY (`holdId`) REFERENCES `AvailabilityHold`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderItem` ADD CONSTRAINT `OrderItem_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderItem` ADD CONSTRAINT `OrderItem_gemstoneId_fkey` FOREIGN KEY (`gemstoneId`) REFERENCES `Gemstone`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderItem` ADD CONSTRAINT `OrderItem_priceSnapshotId_fkey` FOREIGN KEY (`priceSnapshotId`) REFERENCES `PriceSnapshot`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ApiCredential` ADD CONSTRAINT `ApiCredential_orgId_fkey` FOREIGN KEY (`orgId`) REFERENCES `Organization`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WebhookEndpoint` ADD CONSTRAINT `WebhookEndpoint_orgId_fkey` FOREIGN KEY (`orgId`) REFERENCES `Organization`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WebhookDelivery` ADD CONSTRAINT `WebhookDelivery_endpointId_fkey` FOREIGN KEY (`endpointId`) REFERENCES `WebhookEndpoint`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditEvent` ADD CONSTRAINT `AuditEvent_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

