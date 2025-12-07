-- Diagnostic queries to understand why DELETE is not working

-- 1. Check MessageOut records that should be deleted
SELECT 
    'MessageOut records with IsSent=1' as Description,
    COUNT(*) as Count
FROM messageout
WHERE IsSent = 1;

-- 2. Check if there are matching records between MessageOut and MessageLog
SELECT 
    'Matching records (by fields)' as Description,
    COUNT(*) as Count
FROM messageout mo
JOIN messagelog ml ON (
    CAST(mo.UserId AS CHAR(50)) = ml.UserId
    AND mo.MessageTo = ml.MessageTo
    AND mo.MessageText = ml.MessageText
    AND mo.MessageParts = ml.MessageParts
)
WHERE mo.IsSent = 1;

-- 3. Check if there are matching records by MessageGuid
SELECT 
    'Matching records (by GUID)' as Description,
    COUNT(*) as Count
FROM messageout mo
JOIN messagelog ml ON mo.MessageGuid = ml.MessageGuid
WHERE mo.MessageGuid IS NOT NULL
AND ml.MessageGuid IS NOT NULL
AND mo.IsSent = 1;

-- 4. Show sample MessageOut records
SELECT 
    'Sample MessageOut records' as Description;
SELECT 
    Id,
    MessageTo,
    LEFT(MessageText, 30) as MessageText,
    UserId,
    MessageParts,
    IsSent,
    MessageGuid
FROM messageout
WHERE IsSent = 1
LIMIT 10;

-- 5. Show sample MessageLog records
SELECT 
    'Sample MessageLog records' as Description;
SELECT 
    Id,
    MessageTo,
    LEFT(MessageText, 30) as MessageText,
    UserId,
    MessageParts,
    StatusCode,
    MessageGuid
FROM messagelog
ORDER BY Id DESC
LIMIT 10;

-- 6. Check IsSent values distribution
SELECT 
    'IsSent distribution in MessageOut' as Description;
SELECT 
    IsSent,
    COUNT(*) as Count
FROM messageout
GROUP BY IsSent;

-- 7. Find orphaned MessageOut records (no matching MessageLog)
SELECT 
    'Orphaned MessageOut (no match in MessageLog)' as Description,
    COUNT(*) as Count
FROM messageout mo
WHERE mo.IsSent = 1
AND NOT EXISTS (
    SELECT 1 FROM messagelog ml
    WHERE CAST(mo.UserId AS CHAR(50)) = ml.UserId
    AND mo.MessageTo = ml.MessageTo
    AND mo.MessageText = ml.MessageText
    AND mo.MessageParts = ml.MessageParts
);

