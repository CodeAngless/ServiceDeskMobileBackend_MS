import { poolPromise, sql } from "../config/dbConnections.js";
import bcrypt from "bcrypt";

// ─── Ticket number reservation (two-phase commit) ────────────────────────────

async function reserveTicketNumber(Deskref, OrgRef, increment = 1) {
  const pool = await poolPromise;
  const result = await pool.request()
    .input("Deskref", sql.VarChar, Deskref)
    .input("OrgRef",  sql.VarChar, String(OrgRef))
    .query(`
      SELECT LastUpdatedID, ReqPrefix
      FROM SD_TicketIncrementRef
      WHERE ReqRef = @Deskref AND OrgRef = @OrgRef
    `);

  if (result.recordset.length === 0) {
    throw new Error("No matching record found in SD_TicketIncrementRef.");
  }

  const { LastUpdatedID, ReqPrefix } = result.recordset[0];
  const newID     = parseInt(LastUpdatedID, 10) + increment;
  const Ticketref1 = `${ReqPrefix}${newID.toString().padStart(7, "0")}`;

  return { Ticketref1, newID };
}

async function confirmTicketNumber(Deskref, OrgRef, newID) {
  const pool = await poolPromise;
  await pool.request()
    .input("NewID",  sql.Int,     newID)
    .input("Deskref",sql.VarChar, Deskref)
    .input("OrgRef", sql.VarChar, String(OrgRef))
    .query(`
      UPDATE SD_TicketIncrementRef
      SET LastUpdatedID = @NewID
      WHERE ReqRef = @Deskref AND OrgRef = @OrgRef
    `);
}

// ─── Controllers ─────────────────────────────────────────────────────────────
// Auth is handled upstream by authMiddleware — req.user is populated here.

const dashLoginController = {

  createUser: async (req, res, next) => {
    try {
      const pool = await poolPromise;
      const {
        LoginName, EmpID, FirstName, LastName, Pass, EmailID,
        ContactNo, Org_ID, LocCode, DepCode, Designation, UserRole,
        UserScope, SDRole, Status, DomainType, UserID, UserName,
      } = req.body;

      const existing = await pool.request()
        .input("LoginName", sql.VarChar, LoginName)
        .query(`SELECT UserID FROM dbo.SD_User_Master WHERE LoginName = @LoginName`);

      if (existing.recordset.length > 0) {
        return res.status(200).json({ status: 200, response: "Login Name already exist" });
      }

      const hashPassword = await bcrypt.hash(Pass, 14);

      await pool.request()
        .input("LoginName",   sql.VarChar, LoginName)
        .input("EmpID",       sql.VarChar, EmpID)
        .input("FirstName",   sql.VarChar, FirstName)
        .input("LastName",    sql.VarChar, LastName)
        .input("Pass",        sql.VarChar, hashPassword)
        .input("EmailID",     sql.VarChar, EmailID)
        .input("ContactNo",   sql.VarChar, ContactNo)
        .input("Org_ID",      sql.VarChar, Org_ID)
        .input("LocCode",     sql.VarChar, LocCode)
        .input("DepCode",     sql.VarChar, DepCode)
        .input("Designation", sql.VarChar, Designation)
        .input("UserRole",    sql.VarChar, UserRole)
        .input("UserScope",   sql.VarChar, UserScope)
        .input("SDRole",      sql.VarChar, SDRole)
        .input("Status",      sql.VarChar, Status)
        .input("DomainType",  sql.VarChar, DomainType)
        .input("UserID",      sql.VarChar, UserID)
        .input("UserName",    sql.VarChar, UserName)
        .query(`
          INSERT INTO dbo.SD_User_Master
            (LoginName, EmpID, FirstName, LastName, Pass, EmailID,
             ContactNo, Org_ID, LocCode, DepCode, Designation, UserRole,
             UserScope, SDRole, Status, DomainType, UserID, UserName)
          VALUES
            (@LoginName, @EmpID, @FirstName, @LastName, @Pass, @EmailID,
             @ContactNo, @Org_ID, @LocCode, @DepCode, @Designation, @UserRole,
             @UserScope, @SDRole, @Status, @DomainType, @UserID, @UserName)
        `);

      return res.status(200).json({ status: 200, response: "User Created!!" });
    } catch (err) {
      next(err);
    }
  },

  createTicket: async (req, res, next) => {
    try {
      const { Ticketref1, newID } = await reserveTicketNumber(
        req.body.Deskref,
        req.body.organizationFK
      );

      const randomId = String(Math.floor(10000000 + Math.random() * 90000000));
      const pool     = await poolPromise;

      const result = await pool.request()
        .input("id",                sql.VarChar,    randomId)
        .input("Deskref",           sql.VarChar,    req.body.Deskref)
        .input("TicketNumber",      sql.VarChar,    Ticketref1)
        .input("orgServDeskDefnFK", sql.Int,         req.body.orgServDeskDefnFK)
        .input("sdPriorityFK",      sql.Int,         req.body.sdPriorityFK)
        .input("sdSeverityFK",      sql.Int,         req.body.sdSeverityFK)
        .input("sdCategoryRef",     sql.VarChar,    req.body.sdCategoryRef)
        .input("creationDateTime",  sql.DateTime,   new Date(req.body.creationDateTime))
        .input("TicketSummary",     sql.NVarChar,   req.body.TicketSummary)
        .input("TicketDesc",        sql.NVarChar,   req.body.TicketDesc)
        .input("submitterType",     sql.VarChar,    req.body.submitterType)
        .input("submitterName",     sql.VarChar,    req.body.submitterName)
        .input("submitterEmailAddr",sql.VarChar,    req.body.submitterEmailAddr)
        .input("submitterPhone",    sql.VarChar,    req.body.submitterPhone)
        .input("assigneeType",      sql.VarChar,    req.body.assigneeType)
        .input("organizationFK",    sql.Int,         req.body.organizationFK)
        .input("sourceType",        sql.VarChar,    req.body.sourceType)
        .input("expectedDueDate",   sql.DateTime,   new Date(req.body.expectedDueDate))
        .input("categoryFullText",  sql.NVarChar,   req.body.categoryFullText)
        .input("SubmitterID",       sql.VarChar,    req.body.SubmitterID)
        .input("location",          sql.VarChar,    req.body.location)
        .input("Department",        sql.VarChar,    req.body.Department)
        .input("Option",            sql.VarChar,    "AddTicket")
        .input("OrgName",           sql.VarChar,    "ABCD")
        .output("Ticketref",        sql.VarChar(50))
        .output("Error",            sql.VarChar(50))
        .execute("SD_spSDIncident");

      if (result.output.Error === "Exists") {
        return res.status(409).json({
          status: 409,
          message: "Ticket already exists or failed to create.",
          ticketNumber: Ticketref1,
          output: result.output,
        });
      }

      await confirmTicketNumber(req.body.Deskref, req.body.organizationFK, newID);

      return res.status(201).json({
        status: 200,
        message: "Ticket Created Successfully!",
        ticketNumber: Ticketref1,
        output: result.output,
      });
    } catch (err) {
      next(err);
    }
  },

  findTicketById: async (req, res, next) => {
    try {
      const pool   = await poolPromise;
      const result = await pool.request()
        .input("Ticketref",      sql.VarChar, req.body.Ticketref)
        .input("organizationFK", sql.VarChar, String(req.body.organizationFK))
        .query(`
          SELECT * FROM SDIncident
          WHERE Ticketref = @Ticketref AND organizationFK = @organizationFK
        `);

      return res.status(200).json({ status: 200, response: result.recordset });
    } catch (err) {
      next(err);
    }
  },

  getOrganisation: async (req, res, next) => {
    try {
      const pool   = await poolPromise;
      const result = await pool.request().query(`SELECT * FROM SD_OrgMaster`);
      return res.status(200).json({ status: 200, response: result.recordset });
    } catch (err) {
      next(err);
    }
  },

  getRequestType: async (req, res, next) => {
    try {
      const pool   = await poolPromise;
      const result = await pool.request()
        .input("OrgRef", sql.VarChar, req.body.OrgRef)
        .query(`SELECT * FROM SD_RequestType WHERE OrgRef = @OrgRef`);
      return res.status(200).json({ status: 200, response: result.recordset });
    } catch (err) {
      next(err);
    }
  },

  getFirstCategoryList: async (req, res, next) => {
    try {
      const { RequestType, OrgID } = req.body;

      if (!RequestType || !OrgID) {
        return res.status(400).json({ status: 400, message: "Missing required parameters: RequestType and OrgID" });
      }

      const pool   = await poolPromise;
      const result = await pool.request()
        .input("RequestType", sql.VarChar, RequestType)
        .input("OrgID",       sql.VarChar, OrgID)
        .query(`
          SELECT CategoryCodeRef, Categoryref
          FROM [dbo].fnGetCategoryFullPathForDesk(@RequestType, @OrgID, 1)
          WHERE Level = 1
          ORDER BY Categoryref
        `);

      return res.status(200).json({ status: 200, data: result.recordset });
    } catch (err) {
      next(err);
    }
  },

  getSecondCategoryList: async (req, res, next) => {
    try {
      const { OrgID, CategoryRef } = req.body;

      if (!OrgID || !CategoryRef) {
        return res.status(400).json({ status: 400, message: "Missing required parameters: OrgID and CategoryRef" });
      }

      const pool   = await poolPromise;
      const result = await pool.request()
        .input("OrgID",       sql.VarChar, OrgID)
        .input("CategoryRef", sql.VarChar, CategoryRef)
        .query(`
          SELECT Categoryref, categorycoderef
          FROM (
            SELECT
              a.Categoryref AS sdCategoryFK,
              b.Categoryref,
              b.categorycoderef
            FROM dbo.fnGetCategoryFullPathForPartition(1, @OrgID) a
            LEFT JOIN dbo.fnGetCategoryFullPathForPartition(1, @OrgID) b
              ON a.id = b.sdCategoryFK
          ) c
          WHERE c.sdCategoryFK = @CategoryRef AND c.Categoryref != ''
          ORDER BY categorycoderef
        `);

      return res.status(200).json({ status: 200, data: result.recordset });
    } catch (err) {
      next(err);
    }
  },

  getAllLocation: async (req, res, next) => {
    try {
      const pool   = await poolPromise;
      const result = await pool.request().query(`SELECT * FROM SD_Location`);
      return res.status(200).json({ response: result.recordset });
    } catch (err) {
      next(err);
    }
  },

  getAllDepartments: async (req, res, next) => {
    try {
      const pool   = await poolPromise;
      const result = await pool.request().query(`SELECT * FROM SD_Department`);
      return res.status(200).json({ status: 200, response: result.recordset });
    } catch (err) {
      next(err);
    }
  },

  updateTicket: async (req, res, next) => {
    return res.status(501).json({ message: "Not implemented" });
  },
};

export default dashLoginController;
