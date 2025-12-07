-- Trigger for Diafaan SMS Server
-- Copies UserId, price, and is_otp from MessageOut to MessageLog
-- Also deletes processed messages from MessageOut

DROP TRIGGER IF EXISTS tr_ProcessMessageLog;
DROP TRIGGER IF EXISTS tr_CopyMessageOutData;

DELIMITER $$

CREATE TRIGGER tr_ProcessMessageLog
AFTER INSERT ON messagelog
FOR EACH ROW
BEGIN
    DECLARE v_messageout_id INT DEFAULT NULL;
    DECLARE v_userid INT DEFAULT NULL;
    DECLARE v_price INT DEFAULT NULL;
    DECLARE v_is_otp INT DEFAULT NULL;
    
    -- Find matching MessageOut record and get the data
    -- Try matching by MessageGuid first (most reliable)
    IF NEW.MessageGuid IS NOT NULL THEN
        SELECT mo.Id, mo.UserId, mo.price, mo.is_otp
        INTO v_messageout_id, v_userid, v_price, v_is_otp
        FROM messageout mo
        WHERE mo.MessageGuid = NEW.MessageGuid
        LIMIT 1;
    END IF;
    
    -- If no match by GUID, try matching by message details
    IF v_messageout_id IS NULL THEN
        SELECT mo.Id, mo.UserId, mo.price, mo.is_otp
        INTO v_messageout_id, v_userid, v_price, v_is_otp
        FROM messageout mo
        WHERE mo.MessageTo = NEW.MessageTo
        AND mo.MessageText = NEW.MessageText
        AND mo.MessageParts = NEW.MessageParts
        ORDER BY mo.Id DESC
        LIMIT 1;
    END IF;
    
    -- If we found a match, copy the data to MessageLog
    IF v_messageout_id IS NOT NULL THEN
        UPDATE messagelog
        SET 
            UserId = CAST(v_userid AS CHAR(50)),
            price = v_price,
            is_otp = v_is_otp
        WHERE Id = NEW.Id;
        
        -- Deduct balance from user (only if message was successful)
        IF NEW.StatusCode = 200 THEN
            UPDATE users
            SET balance = balance - NEW.MessageParts
            WHERE id = v_userid
            AND balance >= NEW.MessageParts;
        END IF;
        
        -- Delete the processed message from MessageOut
        DELETE FROM messageout WHERE Id = v_messageout_id;
    END IF;
END$$

DELIMITER ;

