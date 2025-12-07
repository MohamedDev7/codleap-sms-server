-- Drop the old trigger if exists
DROP TRIGGER IF EXISTS tr_ProcessMessageLog;
DROP TRIGGER IF EXISTS tr_CopyMessageOutData;

-- Create a simple, clean trigger to copy UserId, price, and is_otp from MessageOut to MessageLog
DELIMITER $$

CREATE TRIGGER tr_CopyMessageOutData
AFTER INSERT ON messagelog
FOR EACH ROW
BEGIN
    -- Copy UserId, price, and is_otp from MessageOut to MessageLog
    -- Match by MessageGuid (preferred) or by message details
    UPDATE messagelog ml
    LEFT JOIN messageout mo ON (
        -- First try to match by MessageGuid (most reliable)
        (mo.MessageGuid = ml.MessageGuid AND ml.MessageGuid IS NOT NULL AND mo.MessageGuid IS NOT NULL)
        OR
        -- Otherwise match by message details
        (
            mo.MessageTo = ml.MessageTo
            AND mo.MessageText = ml.MessageText
            AND mo.MessageParts = ml.MessageParts
        )
    )
    SET
        ml.UserId = COALESCE(ml.UserId, CAST(mo.UserId AS CHAR(50))),
        ml.price = COALESCE(ml.price, mo.price),
        ml.is_otp = COALESCE(ml.is_otp, mo.is_otp)
    WHERE ml.Id = NEW.Id
    AND mo.Id IS NOT NULL  -- Only update if we found a match
    LIMIT 1;
END$$

DELIMITER ;

