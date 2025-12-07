-- Drop the view if it exists
DROP VIEW IF EXISTS vw_MessageOutLive;

-- Create the MySQL version of vw_MessageOutLive
CREATE VIEW vw_MessageOutLive AS
SELECT 
    m.Id, 
    m.MessageTo, 
    m.MessageFrom, 
    m.MessageText, 
    m.MessageType, 
    m.Gateway, 
    m.UserId, 
    m.UserInfo, 
    m.MessageGuid, 
    m.MessageInfo, 
    m.Priority, 
    m.Scheduled, 
    m.ValidityPeriod, 
    m.TLVList, 
    m.IsRead, 
    m.IsSent, 
    m.MessageParts, 
    m.is_otp, 
    m.price
FROM MessageOut AS m
INNER JOIN users AS u ON m.UserId = u.id
WHERE u.balance >= m.MessageParts;

