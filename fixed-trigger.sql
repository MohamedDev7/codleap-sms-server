-- Drop the old trigger
DROP TRIGGER IF EXISTS tr_ProcessMessageLog;

-- Create the fixed trigger
DELIMITER $$

CREATE TRIGGER tr_ProcessMessageLog 
AFTER INSERT ON messagelog 
FOR EACH ROW 
BEGIN
    DECLARE matched_messageout_id INT DEFAULT NULL;
    
    -- STEP 1: Find the matching MessageOut record and get its ID
    -- Try to match by MessageGuid first (most reliable)
    IF NEW.MessageGuid IS NOT NULL THEN
        SELECT mo.Id INTO matched_messageout_id
        FROM messageout mo
        WHERE mo.MessageGuid = NEW.MessageGuid
        AND mo.IsSent = 1
        LIMIT 1;
    END IF;
    
    -- If no match by GUID, try matching by other fields
    IF matched_messageout_id IS NULL THEN
        SELECT mo.Id INTO matched_messageout_id
        FROM messageout mo
        WHERE CAST(mo.UserId AS CHAR(50)) = NEW.UserId
        AND mo.MessageTo = NEW.MessageTo
        AND mo.MessageText = NEW.MessageText
        AND mo.MessageParts = NEW.MessageParts
        AND mo.IsSent = 1
        ORDER BY mo.Id ASC
        LIMIT 1;
    END IF;
    
    -- STEP 2: If we found a matching MessageOut, copy userId, price and is_otp to MessageLog
    IF matched_messageout_id IS NOT NULL THEN
        UPDATE messagelog ml
        JOIN messageout mo ON mo.Id = matched_messageout_id
        SET
            ml.UserId = CAST(mo.UserId AS CHAR(50)),
            ml.price = mo.price,
            ml.is_otp = mo.is_otp
        WHERE ml.Id = NEW.Id;
    END IF;

    -- STEP 3: Deduct balance from user
    UPDATE users u
    JOIN messagelog ml ON u.id = CAST(ml.UserId AS UNSIGNED)
    SET u.balance = u.balance - ml.MessageParts
    WHERE ml.Id = NEW.Id
    AND ml.StatusCode = 200
    AND u.balance >= ml.MessageParts;

    -- STEP 4: Delete the matched MessageOut record
    IF matched_messageout_id IS NOT NULL THEN
        DELETE FROM messageout 
        WHERE Id = matched_messageout_id;
    END IF;
END$$

DELIMITER ;

