-- In-house inbox for hello@seyloragems.com (conversations + messages)

-- CreateTable
CREATE TABLE `MailThread` (
    `id` VARCHAR(191) NOT NULL,
    `subject` VARCHAR(400) NOT NULL,
    `contactEmail` VARCHAR(190) NOT NULL,
    `contactName` VARCHAR(190) NULL,
    `orgId` VARCHAR(191) NULL,
    `folder` ENUM('INBOX', 'ARCHIVED', 'SPAM', 'SYSTEM', 'TRASH') NOT NULL DEFAULT 'INBOX',
    `unread` INTEGER NOT NULL DEFAULT 0,
    `starred` BOOLEAN NOT NULL DEFAULT false,
    `msgCount` INTEGER NOT NULL DEFAULT 0,
    `snippet` VARCHAR(300) NULL,
    `lastAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastDir` ENUM('IN', 'OUT') NOT NULL DEFAULT 'IN',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `MailThread_folder_lastAt_idx`(`folder`, `lastAt`),
    INDEX `MailThread_contactEmail_idx`(`contactEmail`),
    INDEX `MailThread_orgId_idx`(`orgId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MailMessage` (
    `id` VARCHAR(191) NOT NULL,
    `threadId` VARCHAR(191) NOT NULL,
    `direction` ENUM('IN', 'OUT') NOT NULL,
    `externalId` VARCHAR(100) NULL,
    `messageId` VARCHAR(255) NULL,
    `inReplyTo` TEXT NULL,
    `refs` TEXT NULL,
    `fromEmail` VARCHAR(190) NOT NULL,
    `fromName` VARCHAR(190) NULL,
    `toJson` JSON NULL,
    `ccJson` JSON NULL,
    `subject` VARCHAR(400) NOT NULL,
    `textBody` MEDIUMTEXT NULL,
    `htmlBody` MEDIUMTEXT NULL,
    `strippedReply` MEDIUMTEXT NULL,
    `attachments` JSON NULL,
    `spamScore` DECIMAL(6, 2) NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'received',
    `error` VARCHAR(400) NULL,
    `sentById` VARCHAR(191) NULL,
    `msgDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `MailMessage_externalId_key`(`externalId`),
    INDEX `MailMessage_threadId_idx`(`threadId`),
    INDEX `MailMessage_messageId_idx`(`messageId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `MailThread` ADD CONSTRAINT `MailThread_orgId_fkey` FOREIGN KEY (`orgId`) REFERENCES `Organization`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MailMessage` ADD CONSTRAINT `MailMessage_threadId_fkey` FOREIGN KEY (`threadId`) REFERENCES `MailThread`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
