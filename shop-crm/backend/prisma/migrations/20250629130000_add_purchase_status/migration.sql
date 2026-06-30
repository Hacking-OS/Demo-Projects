-- AlterTable
ALTER TABLE `purchases` ADD COLUMN `status` ENUM('PENDING', 'PARTIAL', 'PAID', 'OVERDUE', 'CANCELLED', 'WRITTEN_OFF') NOT NULL DEFAULT 'PENDING';

UPDATE `purchases` SET `status` = 'PAID'
WHERE `paid_amount` >= `total_amount`;

UPDATE `purchases` SET `status` = 'OVERDUE'
WHERE `paid_amount` < `total_amount`
  AND `due_date` IS NOT NULL
  AND `due_date` < NOW();

UPDATE `purchases` SET `status` = 'PARTIAL'
WHERE `paid_amount` > 0
  AND `paid_amount` < `total_amount`
  AND (`due_date` IS NULL OR `due_date` >= NOW());
