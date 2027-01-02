-- Run after promotions.sql and only after verifying both approved R2 objects.
-- Expected R2 keys match sampleMedia in promotions.mjs. The SHA-256 values and local
-- D1/R2 restore check are in test_promotion_media.mjs (PROMO_ASSETS points at rates.jpg and reel.mp4).
-- Only populate the original, untouched draft. Never republish or replace staff edits.
UPDATE promotions
SET photo='promotions/7925a339-5aeb-03cb-36a6-19759c4bf106.jpg',
    video='promotions/4b721628-3de5-96c7-7fde-9e80032b4580.mp4',
    revision=revision+1, updated_at=CURRENT_TIMESTAMP
WHERE id='stay-pass' AND status='draft' AND revision=1 AND updated_by IS NULL
  AND photo IS NULL AND video IS NULL;
