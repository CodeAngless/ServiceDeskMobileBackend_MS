import bcrypt from 'bcrypt';
import sql from 'mssql';
import { poolPromise } from '../../config/dbConnections.js';

const TEST_USER = {
  LoginName: 'auth_test_user',
  EmpID: 'EMP_TEST_001',
  FirstName: 'Auth',
  LastName: 'TestUser',
  EmailID: 'auth_test_user@test.com',
  ContactNo: '9999999999',
  Org_ID: 1,
  LocCode: 'LOC01',
  DepCode: 'DEP01',
  Designation: 'QA Engineer',
  UserRole: 'USER',
  UserScope: 'INTERNAL',
  SDRole: 'NONE',
  Status: 'ACTIVE',
  DomainType: 'LOCAL',
  UserID: 999999,
  UserName: 'Auth Test User',
  Password: 'Test@123',
};

export async function createAuthIntegrationUser() {
  const pool = await poolPromise;
  const hashPassword = await bcrypt.hash(TEST_USER.Password, 10);

  const request = pool.request();

  // ✅ STEP 1: Clean up if user already exists
  await request
    .input('LoginName', sql.VarChar, TEST_USER.LoginName)
    .query(`
      DELETE FROM dbo.SD_User_Master
      WHERE LoginName = @LoginName
    `);

  // ✅ STEP 2: Insert fresh user
  await pool.request()
    .input('LoginName', sql.VarChar, TEST_USER.LoginName)
    .input('EmpID', sql.VarChar, TEST_USER.EmpID)
    .input('FirstName', sql.VarChar, TEST_USER.FirstName)
    .input('LastName', sql.VarChar, TEST_USER.LastName)
    .input('Pass', sql.VarChar, hashPassword)
    .input('EmailID', sql.VarChar, TEST_USER.EmailID)
    .input('ContactNo', sql.VarChar, TEST_USER.ContactNo)
    .input('Org_ID', sql.Int, TEST_USER.Org_ID)
    .input('LocCode', sql.VarChar, TEST_USER.LocCode)
    .input('DepCode', sql.VarChar, TEST_USER.DepCode)
    .input('Designation', sql.VarChar, TEST_USER.Designation)
    .input('UserRole', sql.VarChar, TEST_USER.UserRole)
    .input('UserScope', sql.VarChar, TEST_USER.UserScope)
    .input('SDRole', sql.VarChar, TEST_USER.SDRole)
    .input('Status', sql.VarChar, TEST_USER.Status)
    .input('DomainType', sql.VarChar, TEST_USER.DomainType)
    .input('UserID', sql.Int, TEST_USER.UserID)
    .input('UserName', sql.VarChar, TEST_USER.UserName)
    .query(`
      INSERT INTO dbo.SD_User_Master
      (LoginName, EmpID, FirstName, LastName, Pass, EmailID,
       ContactNo, Org_ID, LocCode, DepCode, Designation, UserRole,
       UserScope, SDRole,
       Status, DomainType, UserID, UserName)
      VALUES
      (@LoginName, @EmpID, @FirstName, @LastName, @Pass, @EmailID,
       @ContactNo, @Org_ID, @LocCode, @DepCode, @Designation, @UserRole,
       @UserScope, @SDRole,
       @Status, @DomainType, @UserID, @UserName)
    `);
}

export async function deleteAuthIntegrationUser() {
  const pool = await poolPromise;

  await pool.request()
    .input('LoginName', sql.VarChar, TEST_USER.LoginName)
    .query(`
      DELETE FROM dbo.SD_User_Master
      WHERE LoginName = @LoginName
    `);
}
