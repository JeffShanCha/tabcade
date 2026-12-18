-- Existing lists start at 1. Revision 0 means the key has never been written.
ALTER TABLE libraries ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
-- A bounded receipt history handles a lost response followed by a retry.
ALTER TABLE libraries ADD COLUMN receipts TEXT NOT NULL DEFAULT '[]';
