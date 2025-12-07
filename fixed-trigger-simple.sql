-- Drop the old trigger
DROP TRIGGER IF EXISTS tr_ProcessMessageLog;

-- Create the simpler, more reliable trigger
DELIMITER $$

CREATE TRIGGER tr_ProcessMessageLog 
AFTER INSERT ON messagelog 
FOR EACH ROW 
BEGIN
    -- STEP 1: Copy userId, price and is_otp from MessageOut to MessageLog
    -- Match by MessageGuid (most reliable) OR by multiple fields
    UPDATE messagelog ml
    JOIN messageout mo ON (
        (mo.MessageGuid = NEW.MessageGuid AND NEW.MessageGuid IS NOT NULL AND mo.MessageGuid IS NOT NULL)
        OR
        (
            CAST(mo.UserId AS CHAR(50)) = NEW.UserId
            AND mo.MessageTo = NEW.MessageTo
            AND mo.MessageText = NEW.MessageText
            AND mo.MessageParts = NEW.MessageParts
            AND mo.IsSent = 1
        )
    )
    SET
        ml.UserId = CAST(mo.UserId AS CHAR(50)),
        ml.price = COALESCE(ml.price, mo.price),
        ml.is_otp = COALESCE(ml.is_otp, mo.is_otp)
    WHERE ml.Id = NEW.Id
    LIMIT 1;

    -- STEP 2: Deduct balance from user
    UPDATE users u
    JOIN messagelog ml ON u.id = CAST(ml.UserId AS UNSIGNED)
    SET u.balance = u.balance - ml.MessageParts
    WHERE ml.Id = NEW.Id
    AND ml.StatusCode = 200
    AND u.balance >= ml.MessageParts;

    -- STEP 3: Delete from MessageOut
    -- Delete by MessageGuid first
    DELETE FROM messageout
    WHERE MessageGuid = NEW.MessageGuid
    AND NEW.MessageGuid IS NOT NULL
    AND IsSent = 1
    LIMIT 1;
    
    -- If no MessageGuid match, delete by other fields
    -- Use ROW_COUNT() to check if previous DELETE affected any rows
    IF ROW_COUNT() = 0 THEN
        DELETE FROM messageout
        WHERE CAST(UserId AS CHAR(50)) = NEW.UserId
        AND MessageTo = NEW.MessageTo
        AND MessageText = NEW.MessageText
        AND MessageParts = NEW.MessageParts
        AND IsSent = 1
        ORDER BY Id ASC
        LIMIT 1;
    END IF;
END$$

DELIMITER ;

