-- Seylora AI agent: generated content (stone AEO blocks, guides), run log, AI visibility research, site chat

-- CreateTable
CREATE TABLE `AiContent` (
    `id` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(40) NOT NULL,
    `targetId` VARCHAR(190) NOT NULL,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED', 'REJECTED') NOT NULL DEFAULT 'DRAFT',
    `body` JSON NOT NULL,
    `checks` JSON NULL,
    `sourceHash` VARCHAR(64) NULL,
    `model` VARCHAR(60) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `publishedAt` DATETIME(3) NULL,

    INDEX `AiContent_kind_targetId_status_idx`(`kind`, `targetId`, `status`),
    INDEX `AiContent_kind_status_publishedAt_idx`(`kind`, `status`, `publishedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AiRun` (
    `id` VARCHAR(191) NOT NULL,
    `task` VARCHAR(60) NOT NULL,
    `targetId` VARCHAR(190) NULL,
    `ok` BOOLEAN NOT NULL DEFAULT false,
    `attempts` INTEGER NOT NULL DEFAULT 1,
    `tokensIn` INTEGER NOT NULL DEFAULT 0,
    `tokensOut` INTEGER NOT NULL DEFAULT 0,
    `note` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AiRun_task_createdAt_idx`(`task`, `createdAt`),
    INDEX `AiRun_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AiVisibility` (
    `id` VARCHAR(191) NOT NULL,
    `prompt` VARCHAR(300) NOT NULL,
    `cited` BOOLEAN NOT NULL DEFAULT false,
    `mentioned` BOOLEAN NOT NULL DEFAULT false,
    `sources` JSON NULL,
    `answer` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AiVisibility_prompt_createdAt_idx`(`prompt`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ChatSession` (
    `id` VARCHAR(191) NOT NULL,
    `visitorKey` VARCHAR(64) NOT NULL,
    `lang` VARCHAR(8) NULL,
    `topic` VARCHAR(20) NULL,
    `page` VARCHAR(300) NULL,
    `email` VARCHAR(190) NULL,
    `turns` INTEGER NOT NULL DEFAULT 0,
    `handedOff` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ChatSession_createdAt_idx`(`createdAt`),
    INDEX `ChatSession_visitorKey_idx`(`visitorKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ChatTurn` (
    `id` VARCHAR(191) NOT NULL,
    `sessionId` VARCHAR(191) NOT NULL,
    `role` VARCHAR(12) NOT NULL,
    `content` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ChatTurn_sessionId_createdAt_idx`(`sessionId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ChatTurn` ADD CONSTRAINT `ChatTurn_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `ChatSession`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
