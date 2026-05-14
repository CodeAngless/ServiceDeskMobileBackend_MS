-- =============================================================================
-- Seed Users: Reliance (2) + Innovate (2) + MobileAdmin (1)
-- =============================================================================
-- Password: Hitachi@123  →  cnZd+v+hFHcVW72T8xFuUqAOb55YskrF2WnDoxxRRkE=
--
-- Credentials table:
-- ┌─────────────────────┬─────────────────┬─────────────┐
-- │ LoginName           │ Password        │ Role        │
-- ├─────────────────────┼─────────────────┼─────────────┤
-- │ reliance.user1      │ Hitachi@123     │ Reliance    │
-- │ reliance.user2      │ Hitachi@123     │ Reliance    │
-- │ innovate.user1      │ Hitachi@123     │ Innovate    │
-- │ innovate.user2      │ Hitachi@123     │ Innovate    │
-- │ mobile.admin        │ Hitachi@123     │ MobileAdmin │
-- └─────────────────────┴─────────────────┴─────────────┘
--
-- Scope IDs (from SD_UserScope):
--   Reliance    : 1111111101
--   Innovate    : 1111111102
--   MobileAdmin : 1111111103
--
-- Org: Hitachi (Org_ID = 1279020940)
-- =============================================================================

USE MarksandSpancer_Local;
GO

BEGIN TRANSACTION;

-- ── 1. Derive next available UserID ──────────────────────────────────────────
DECLARE @BaseID NUMERIC(18,0);
SELECT @BaseID = ISNULL(MAX(UserID), 2000000000) FROM SD_User_Master;

DECLARE @R1  NUMERIC(18,0) = @BaseID + 1;   -- reliance.user1
DECLARE @R2  NUMERIC(18,0) = @BaseID + 2;   -- reliance.user2
DECLARE @I1  NUMERIC(18,0) = @BaseID + 3;   -- innovate.user1
DECLARE @I2  NUMERIC(18,0) = @BaseID + 4;   -- innovate.user2
DECLARE @MA1 NUMERIC(18,0) = @BaseID + 5;   -- mobile.admin

DECLARE @Pass    NVARCHAR(200) = N'cnZd+v+hFHcVW72T8xFuUqAOb55YskrF2WnDoxxRRkE=';
DECLARE @OrgID   NUMERIC(18,0) = 1279020940;
DECLARE @LocCode NVARCHAR(50)  = N'New Delhi';
DECLARE @DepCode NVARCHAR(50)  = N'Information Technology';

-- ── 2. Reliance users ─────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM SD_User_Master WHERE LoginName = 'reliance.user1')
  INSERT INTO SD_User_Master
    (UserID, UserName, LoginName, Pass, UserRole, UserType, Org_ID,
     EmailID, ContactNo, EmpID, UserScope, LocCode, DepCode, AccountCreatnDt, Status, InsertBy, InsertDt)
  VALUES
    (@R1, 'Reliance User One', 'reliance.user1', @Pass, 'Reliance', NULL, @OrgID,
     'reliance.user1@hitachi.com', '9000000001', 'EMP-R001', '1111111101',
     @LocCode, @DepCode, GETDATE(), 1, 'seed', GETDATE());

IF NOT EXISTS (SELECT 1 FROM SD_User_Master WHERE LoginName = 'reliance.user2')
  INSERT INTO SD_User_Master
    (UserID, UserName, LoginName, Pass, UserRole, UserType, Org_ID,
     EmailID, ContactNo, EmpID, UserScope, LocCode, DepCode, AccountCreatnDt, Status, InsertBy, InsertDt)
  VALUES
    (@R2, 'Reliance User Two', 'reliance.user2', @Pass, 'Reliance', NULL, @OrgID,
     'reliance.user2@hitachi.com', '9000000002', 'EMP-R002', '1111111101',
     @LocCode, @DepCode, GETDATE(), 1, 'seed', GETDATE());

-- ── 3. Innovate users ─────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM SD_User_Master WHERE LoginName = 'innovate.user1')
  INSERT INTO SD_User_Master
    (UserID, UserName, LoginName, Pass, UserRole, UserType, Org_ID,
     EmailID, ContactNo, EmpID, UserScope, LocCode, DepCode, AccountCreatnDt, Status, InsertBy, InsertDt)
  VALUES
    (@I1, 'Innovate User One', 'innovate.user1', @Pass, 'Innovate', NULL, @OrgID,
     'innovate.user1@hitachi.com', '9000000003', 'EMP-I001', '1111111102',
     @LocCode, @DepCode, GETDATE(), 1, 'seed', GETDATE());

IF NOT EXISTS (SELECT 1 FROM SD_User_Master WHERE LoginName = 'innovate.user2')
  INSERT INTO SD_User_Master
    (UserID, UserName, LoginName, Pass, UserRole, UserType, Org_ID,
     EmailID, ContactNo, EmpID, UserScope, LocCode, DepCode, AccountCreatnDt, Status, InsertBy, InsertDt)
  VALUES
    (@I2, 'Innovate User Two', 'innovate.user2', @Pass, 'Innovate', NULL, @OrgID,
     'innovate.user2@hitachi.com', '9000000004', 'EMP-I002', '1111111102',
     @LocCode, @DepCode, GETDATE(), 1, 'seed', GETDATE());

-- ── 4. Mobile Admin user ──────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM SD_User_Master WHERE LoginName = 'mobile.admin')
  INSERT INTO SD_User_Master
    (UserID, UserName, LoginName, Pass, UserRole, UserType, Org_ID,
     EmailID, ContactNo, EmpID, UserScope, LocCode, DepCode, AccountCreatnDt, Status, InsertBy, InsertDt)
  VALUES
    (@MA1, 'Mobile Admin', 'mobile.admin', @Pass, 'MobileAdmin', NULL, @OrgID,
     'mobile.admin@hitachi.com', '9000000005', 'EMP-MA001', '1111111103',
     @LocCode, @DepCode, GETDATE(), 1, 'seed', GETDATE());

COMMIT TRANSACTION;
GO

-- ── 5. Verify ─────────────────────────────────────────────────────────────────
SELECT UserName, LoginName, UserRole, UserScope, EmailID
FROM SD_User_Master
WHERE LoginName IN ('reliance.user1','reliance.user2','innovate.user1','innovate.user2','mobile.admin')
ORDER BY UserRole, LoginName;
GO
