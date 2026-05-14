-- =============================================================================
-- Mobile Extensions: Roles, Device Tracking, OTP, Session Management
-- Run against: MarksandSpancer_Local
-- =============================================================================

USE MarksandSpancer_Local;
GO

-- ─── 1. New Roles in ALM_Role ─────────────────────────────────────────────────
-- Check and insert only if not already present

IF NOT EXISTS (SELECT 1 FROM ALM_Role WHERE RoleName = 'Reliance')
  INSERT INTO ALM_Role (RoleName, InsertBy, InsertDt, IsActive)
  VALUES ('Reliance', 'seed', GETDATE(), 1);

IF NOT EXISTS (SELECT 1 FROM ALM_Role WHERE RoleName = 'Innovate')
  INSERT INTO ALM_Role (RoleName, InsertBy, InsertDt, IsActive)
  VALUES ('Innovate', 'seed', GETDATE(), 1);

IF NOT EXISTS (SELECT 1 FROM ALM_Role WHERE RoleName = 'MobileAdmin')
  INSERT INTO ALM_Role (RoleName, InsertBy, InsertDt, IsActive)
  VALUES ('MobileAdmin', 'seed', GETDATE(), 1);

-- ─── 2. New Scopes in SD_UserScope ────────────────────────────────────────────
-- ScopeID = ABS(CHECKSUM(NEWID())) pattern used by existing records
-- Using fixed large IDs to avoid collision with existing 896976904 / 1799405964 etc.

IF NOT EXISTS (SELECT 1 FROM SD_UserScope WHERE ScopeName = 'Reliance')
  INSERT INTO SD_UserScope (ScopeID, ScopeName, ScopeDesc, IsActive)
  VALUES (CAST(1111111101 AS NUMERIC(18,0)), 'Reliance', 'Reliance partner end users — create and view own tickets', 1);

IF NOT EXISTS (SELECT 1 FROM SD_UserScope WHERE ScopeName = 'Innovate')
  INSERT INTO SD_UserScope (ScopeID, ScopeName, ScopeDesc, IsActive)
  VALUES (CAST(1111111102 AS NUMERIC(18,0)), 'Innovate', 'Innovate partner end users — create and view own tickets', 1);

IF NOT EXISTS (SELECT 1 FROM SD_UserScope WHERE ScopeName = 'MobileAdmin')
  INSERT INTO SD_UserScope (ScopeID, ScopeName, ScopeDesc, IsActive)
  VALUES (CAST(1111111103 AS NUMERIC(18,0)), 'MobileAdmin', 'Mobile Admin — full visibility of all users and tickets', 1);

GO

-- ─── 3. Mobile_OTP Table ──────────────────────────────────────────────────────
-- Stores one-time passwords for login and device-change verification

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Mobile_OTP')
CREATE TABLE Mobile_OTP (
  id          INT           IDENTITY(1,1)  NOT NULL PRIMARY KEY,
  userId      NUMERIC(18,0) NOT NULL,
  email       VARCHAR(100)  NOT NULL,
  otp         VARCHAR(6)    NOT NULL,
  purpose     VARCHAR(20)   NOT NULL DEFAULT 'LOGIN',   -- LOGIN | DEVICE_CHANGE
  expiresAt   DATETIME      NOT NULL,
  usedAt      DATETIME      NULL,
  attempts    INT           NOT NULL DEFAULT 0,          -- brute-force counter
  createdAt   DATETIME      NOT NULL DEFAULT GETDATE()
);

CREATE INDEX IX_Mobile_OTP_userId ON Mobile_OTP (userId);
GO

-- ─── 4. Mobile_User_Device Table ─────────────────────────────────────────────
-- One row per device per user — isPrimaryDevice = 1 is the trusted device

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Mobile_User_Device')
CREATE TABLE Mobile_User_Device (
  id              INT           IDENTITY(1,1)  NOT NULL PRIMARY KEY,
  userId          NUMERIC(18,0) NOT NULL,
  deviceId        VARCHAR(100)  NOT NULL,
  deviceType      VARCHAR(10)   NOT NULL,   -- android | ios
  deviceName      VARCHAR(100)  NULL,        -- e.g. "iPhone 15 Pro"
  isPrimaryDevice BIT           NOT NULL DEFAULT 1,
  isActive        BIT           NOT NULL DEFAULT 1,
  lastLogin       DATETIME      NULL,
  createdAt       DATETIME      NOT NULL DEFAULT GETDATE(),
  updatedAt       DATETIME      NOT NULL DEFAULT GETDATE(),
  CONSTRAINT UQ_Mobile_Device UNIQUE (userId, deviceId)
);

CREATE INDEX IX_Mobile_Device_userId ON Mobile_User_Device (userId);
GO

-- ─── 5. Mobile_User_Session Table ────────────────────────────────────────────
-- Tracks every login / logout event for audit and admin visibility

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Mobile_User_Session')
CREATE TABLE Mobile_User_Session (
  id          INT           IDENTITY(1,1)  NOT NULL PRIMARY KEY,
  userId      NUMERIC(18,0) NOT NULL,
  deviceId    VARCHAR(100)  NULL,
  sessionToken VARCHAR(255) NULL,           -- hashed JWT jti or token hash
  loginTime   DATETIME      NOT NULL DEFAULT GETDATE(),
  logoutTime  DATETIME      NULL,
  isActive    BIT           NOT NULL DEFAULT 1,
  ipAddress   VARCHAR(50)   NULL
);

CREATE INDEX IX_Mobile_Session_userId   ON Mobile_User_Session (userId);
CREATE INDEX IX_Mobile_Session_isActive ON Mobile_User_Session (isActive);
GO

-- ─── 6. Verify ────────────────────────────────────────────────────────────────

SELECT 'ALM_Role new entries' AS CheckItem, RoleName
FROM ALM_Role
WHERE RoleName IN ('Reliance', 'Innovate', 'MobileAdmin');

SELECT 'SD_UserScope new entries' AS CheckItem, ScopeName
FROM SD_UserScope
WHERE ScopeName IN ('Reliance', 'Innovate', 'MobileAdmin');

SELECT 'New tables' AS CheckItem, name
FROM sys.tables
WHERE name IN ('Mobile_OTP', 'Mobile_User_Device', 'Mobile_User_Session');
GO
