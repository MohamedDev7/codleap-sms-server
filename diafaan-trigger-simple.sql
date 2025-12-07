-- Simple trigger for Diafaan SMS Server
-- ONLY copies UserId, price, and is_otp from MessageOut to MessageLog
-- Does NOT delete messages or deduct balance

DROP TRIGGER IF EXISTS tr_ProcessMessageLog;
DROP TRIGGER IF EXISTS tr_CopyMessageOutData;

DELIMITER $$

CREATE TRIGGER tr_CopyMessageOutData
AFTER INSERT ON messagelog
FOR EACH ROW
BEGIN
    -- Copy UserId, price, and is_otp from matching MessageOut record
    UPDATE messagelog ml
    SET 
        ml.UserId = (
            SELECT CAST(mo.UserId AS CHAR(50))
            FROM messageout mo
            WHERE (
                -- Match by MessageGuid (preferred)
                (mo.MessageGuid = NEW.MessageGuid AND NEW.MessageGuid IS NOT NULL)
                OR
                -- Match by message details
                (
                    mo.MessageTo = NEW.MessageTo
                    AND mo.MessageText = NEW.MessageText
                    AND mo.MessageParts = NEW.MessageParts
                )
            )
            ORDER BY mo.Id DESC
            LIMIT 1
        ),
        ml.price = (
            SELECT mo.price
            FROM messageout mo
            WHERE (
                (mo.MessageGuid = NEW.MessageGuid AND NEW.MessageGuid IS NOT NULL)
                OR
                (
                    mo.MessageTo = NEW.MessageTo
                    AND mo.MessageText = NEW.MessageText
                    AND mo.MessageParts = NEW.MessageParts
                )
            )
            ORDER BY mo.Id DESC
            LIMIT 1
        ),
        ml.is_otp = (
            SELECT mo.is_otp
            FROM messageout mo
            WHERE (
                (mo.MessageGuid = NEW.MessageGuid AND NEW.MessageGuid IS NOT NULL)
                OR
                (
                    mo.MessageTo = NEW.MessageTo
                    AND mo.MessageText = NEW.MessageText
                    AND mo.MessageParts = NEW.MessageParts
                )
            )
            ORDER BY mo.Id DESC
            LIMIT 1
        )
    WHERE ml.Id = NEW.Id;
END$$

DELIMITER ;

