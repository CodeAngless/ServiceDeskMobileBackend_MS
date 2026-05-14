-- =============================================================================
-- Seed Users: 3 Technicians + 4 End Users
-- =============================================================================
-- Password encryption: AES-256-CBC / PBKDF2-SHA1 (matches frmAddRequester.aspx.cs)
-- Key        : #PCVISOR@DEVELOPER#
-- Salt       : "Ivan Medvedev" bytes
-- Iterations : 1000
-- Input enc  : UTF-16LE   |   Output enc : Base64
--
-- Seed credentials (for login testing):
-- ┌──────────────┬─────────────┬─────────────┐
-- │ LoginName    │ Password    │ Role        │
-- ├──────────────┼─────────────┼─────────────┤
-- │ tech.john    │ Tech@1234   │ Technician  │
-- │ tech.sarah   │ Tech@1234   │ Technician  │
-- │ tech.mike    │ Tech@1234   │ Technician  │
-- │ user.alice   │ User@1234   │ End User    │
-- │ user.bob     │ User@1234   │ End User    │
-- │ user.carol   │ User@1234   │ End User    │
-- │ user.david   │ User@1234   │ End User    │
-- └──────────────┴─────────────┴─────────────┘
--
-- Scope IDs (from SD_UserScope):
--   Technician : 1799405964
--   End User   : 2037386202
--
-- NOTE: Adjust LocCode / DepCode to valid codes from your SD_Location /
--       SD_Department tables if FK validation is enforced at the app layer.
-- =============================================================================

BEGIN TRANSACTION;

-- ---------------------------------------------------------------------------
-- 1. Derive next available UserID (SD_User_Master.UserID is NOT IDENTITY)
-- ---------------------------------------------------------------------------
DECLARE @BaseID numeric(18,0);
SELECT @BaseID = ISNULL(MAX(UserID), 100000) FROM SD_User_Master;

DECLARE @T1 numeric(18,0) = @BaseID + 1;   -- tech.john
DECLARE @T2 numeric(18,0) = @BaseID + 2;   -- tech.sarah
DECLARE @T3 numeric(18,0) = @BaseID + 3;   -- tech.mike
DECLARE @E1 numeric(18,0) = @BaseID + 4;   -- user.alice
DECLARE @E2 numeric(18,0) = @BaseID + 5;   -- user.bob
DECLARE @E3 numeric(18,0) = @BaseID + 6;   -- user.carol
DECLARE @E4 numeric(18,0) = @BaseID + 7;   -- user.david

-- ---------------------------------------------------------------------------
-- 2. Resolve Org_ID from SD_OrgMaster
--    Override @OrgID below if you need a specific org (e.g. 490405417)
-- ---------------------------------------------------------------------------
DECLARE @OrgID varchar(25);
SELECT TOP 1 @OrgID = CAST(Org_ID AS varchar(25))
FROM SD_OrgMaster
ORDER BY ID;

-- ---------------------------------------------------------------------------
-- 3. Guard: abort if any LoginName already exists
-- ---------------------------------------------------------------------------
IF EXISTS (
    SELECT 1 FROM SD_User_Master
    WHERE LoginName IN (
        'tech.john','tech.sarah','tech.mike',
        'user.alice','user.bob','user.carol','user.david'
    )
)
BEGIN
    RAISERROR('Seed aborted: one or more LoginNames already exist. Remove them first or skip this script.', 16, 1);
    ROLLBACK TRANSACTION;
    RETURN;
END

-- ---------------------------------------------------------------------------
-- 4. SD_User_Master — Technicians
--    UserScope : '1799405964' (Technician scope from SD_UserScope)
--    UserRole  : 'Technician' (from ALM_Role)
--    Pass      : Encrypt('Tech@1234') => vT2bsIvBvacNuMpEh6c1tMCRdvHb7KM2wVcQOnmc8A0=
-- ---------------------------------------------------------------------------
INSERT INTO SD_User_Master (
    UserID, EmpID, UserName, FirstName, LastName, EmailID,
    LoginName, Pass,
    UserScope, UserRole,
    LocCode, DepCode, Manager_UserID,
    Designation, ContactNo, UserRemarks,
    AccountCreatnDt, Status, DomainType, Org_ID, ISMfa,
    InsertDt, SDRole,
    ALM, CP, SR
)
VALUES
-- tech.john
(@T1, 'EMP-T001', 'John Smith',  'John',  'Smith',
 'john.smith@hitachi.com',   'tech.john',
 'vT2bsIvBvacNuMpEh6c1tMCRdvHb7KM2wVcQOnmc8A0=',
 '1799405964', 'Technician',
 'NewDelhi', 'IT', '',
 'IT Technician', '9000000001', '',
 GETDATE(), '1', 'Internal', @OrgID, 0,
 GETDATE(), 'Technician',
 1, 0, 1),

-- tech.sarah
(@T2, 'EMP-T002', 'Sarah Johnson', 'Sarah', 'Johnson',
 'sarah.johnson@hitachi.com', 'tech.sarah',
 'vT2bsIvBvacNuMpEh6c1tMCRdvHb7KM2wVcQOnmc8A0=',
 '1799405964', 'Technician',
 'NewDelhi', 'IT', '',
 'IT Technician', '9000000002', '',
 GETDATE(), '1', 'Internal', @OrgID, 0,
 GETDATE(), 'Technician',
 1, 0, 1),

-- tech.mike
(@T3, 'EMP-T003', 'Mike Davis',  'Mike',  'Davis',
 'mike.davis@hitachi.com',   'tech.mike',
 'vT2bsIvBvacNuMpEh6c1tMCRdvHb7KM2wVcQOnmc8A0=',
 '1799405964', 'Technician',
 'NewDelhi', 'IT', '',
 'IT Technician', '9000000003', '',
 GETDATE(), '1', 'Internal', @OrgID, 0,
 GETDATE(), 'Technician',
 1, 0, 1);

-- ---------------------------------------------------------------------------
-- 5. SD_User_Master — End Users
--    UserScope : '2037386202' (End User scope from SD_UserScope)
--    UserRole  : 'User' (from ALM_Role)
--    Pass      : Encrypt('User@1234') => JD3wjyFNRrjz36fvFRSOCPDl5NWf0gqrH/Rzyv4orUA=
-- ---------------------------------------------------------------------------
INSERT INTO SD_User_Master (
    UserID, EmpID, UserName, FirstName, LastName, EmailID,
    LoginName, Pass,
    UserScope, UserRole,
    LocCode, DepCode, Manager_UserID,
    Designation, ContactNo, UserRemarks,
    AccountCreatnDt, Status, DomainType, Org_ID, ISMfa,
    InsertDt, SDRole,
    ALM, CP, SR
)
VALUES
-- user.alice
(@E1, 'EMP-E001', 'Alice Brown',    'Alice', 'Brown',
 'alice.brown@hitachi.com',    'user.alice',
 'JD3wjyFNRrjz36fvFRSOCPDl5NWf0gqrH/Rzyv4orUA=',
 '2037386202', 'User',
 'NewDelhi', 'IT', '',
 'Staff', '9000000004', '',
 GETDATE(), '1', 'Internal', @OrgID, 0,
 GETDATE(), NULL,
 0, 0, 1),

-- user.bob
(@E2, 'EMP-E002', 'Bob Wilson',     'Bob',   'Wilson',
 'bob.wilson@hitachi.com',     'user.bob',
 'JD3wjyFNRrjz36fvFRSOCPDl5NWf0gqrH/Rzyv4orUA=',
 '2037386202', 'User',
 'NewDelhi', 'IT', '',
 'Staff', '9000000005', '',
 GETDATE(), '1', 'Internal', @OrgID, 0,
 GETDATE(), NULL,
 0, 0, 1),

-- user.carol
(@E3, 'EMP-E003', 'Carol Taylor',   'Carol', 'Taylor',
 'carol.taylor@hitachi.com',   'user.carol',
 'JD3wjyFNRrjz36fvFRSOCPDl5NWf0gqrH/Rzyv4orUA=',
 '2037386202', 'User',
 'NewDelhi', 'IT', '',
 'Staff', '9000000006', '',
 GETDATE(), '1', 'Internal', @OrgID, 0,
 GETDATE(), NULL,
 0, 0, 1),

-- user.david
(@E4, 'EMP-E004', 'David Martinez', 'David', 'Martinez',
 'david.martinez@hitachi.com', 'user.david',
 'JD3wjyFNRrjz36fvFRSOCPDl5NWf0gqrH/Rzyv4orUA=',
 '2037386202', 'User',
 'NewDelhi', 'IT', '',
 'Staff', '9000000007', '',
 GETDATE(), '1', 'Internal', @OrgID, 0,
 GETDATE(), NULL,
 0, 0, 1);

-- ---------------------------------------------------------------------------
-- 6. SD_Technician — link technician users to the technician table
--    RefUserID = SD_User_Master.UserID  (FK relationship)
--    TechLoginName = SD_User_Master.LoginName
-- ---------------------------------------------------------------------------
INSERT INTO SD_Technician (
    RefUserID, TechLoginName, RequstTypeRef, CategoryFK,
    CreatedDt, CreatedBy, IsActive, OrgRef, TechLevel
)
VALUES
(@T1, 'tech.john',  NULL, NULL, GETDATE(), 'seed-script', 1,
 CAST(@OrgID AS numeric(18,0)), 'L1'),

(@T2, 'tech.sarah', NULL, NULL, GETDATE(), 'seed-script', 1,
 CAST(@OrgID AS numeric(18,0)), 'L1'),

(@T3, 'tech.mike',  NULL, NULL, GETDATE(), 'seed-script', 1,
 CAST(@OrgID AS numeric(18,0)), 'L1');

-- ---------------------------------------------------------------------------
-- 7. SD_Mfa — MFA disabled by default for all seed users
--    ISMfa = 0 in SD_User_Master means MFA is off (checked in auth.service.js)
--    SD_Mfa row is required by the web portal (inserted by SD_spAddRequester)
-- ---------------------------------------------------------------------------
INSERT INTO SD_Mfa (UserID, MFAStatus, InsertDt)
VALUES
(@T1, '1', GETDATE()),
(@T2, '1', GETDATE()),
(@T3, '1', GETDATE()),
(@E1, '1', GETDATE()),
(@E2, '1', GETDATE()),
(@E3, '1', GETDATE()),
(@E4, '1', GETDATE());

-- ---------------------------------------------------------------------------
-- 8. Verify inserted rows
-- ---------------------------------------------------------------------------
SELECT
    u.UserID,
    u.LoginName,
    u.UserName,
    s.ScopeName,
    u.UserRole,
    u.Status,
    u.Org_ID,
    CASE WHEN t.TechID IS NOT NULL THEN 'YES' ELSE 'NO' END AS InTechTable
FROM SD_User_Master u
LEFT JOIN SD_UserScope s
    ON CAST(u.UserScope AS varchar) = CAST(s.ScopeID AS varchar)
LEFT JOIN SD_Technician t
    ON t.RefUserID = u.UserID
WHERE u.LoginName IN (
    'tech.john','tech.sarah','tech.mike',
    'user.alice','user.bob','user.carol','user.david'
)
ORDER BY s.ScopeName, u.LoginName;

COMMIT TRANSACTION;

-- =============================================================================
-- ROLLBACK SCRIPT (run this to undo the seed):
-- =============================================================================
-- BEGIN TRANSACTION;
-- DELETE FROM SD_Mfa       WHERE UserID IN (SELECT UserID FROM SD_User_Master WHERE LoginName IN ('tech.john','tech.sarah','tech.mike','user.alice','user.bob','user.carol','user.david'));
-- DELETE FROM SD_Technician WHERE TechLoginName IN ('tech.john','tech.sarah','tech.mike');
-- DELETE FROM SD_User_Master WHERE LoginName IN ('tech.john','tech.sarah','tech.mike','user.alice','user.bob','user.carol','user.david');
-- COMMIT TRANSACTION;
