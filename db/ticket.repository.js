import sql from "mssql";
import { poolPromise } from "../config/dbConnections.js";

// ─── Role constants (used for scope filtering across multiple repos) ──────────
const APPROVER_ROLES   = ['Master', 'Manager', 'Admin', 'Supervisor', 'HOD', 'MobileAdmin'];
const TECHNICIAN_ROLES = ['Technician'];

// ─── Ticket Reference Generation ──────────────────────────────────────────────

export const reserveTicketNumber = async (deskref, orgRef) => {
  const pool = await poolPromise;
  const result = await pool.request()
    .input("Deskref", sql.VarChar, deskref)
    .input("OrgRef",  sql.VarChar, String(orgRef))
    .query(`
      SELECT LastUpdatedID, ReqPrefix
      FROM SD_TicketIncrementRef
      WHERE ReqRef = @Deskref AND OrgRef = @OrgRef
    `);

  if (!result.recordset.length) {
    throw new Error(`No desk ref "${deskref}" found in SD_TicketIncrementRef.`);
  }

  const { LastUpdatedID, ReqPrefix } = result.recordset[0];
  const newID     = parseInt(LastUpdatedID, 10) + 1;
  const ticketRef = `${ReqPrefix}${newID.toString().padStart(7, "0")}`;
  return { ticketRef, newID };
};

export const confirmTicketNumber = async (deskref, orgRef, newID) => {
  const pool = await poolPromise;
  await pool.request()
    .input("NewID",   sql.Int,     newID)
    .input("Deskref", sql.VarChar, deskref)
    .input("OrgRef",  sql.VarChar, String(orgRef))
    .query(`
      UPDATE SD_TicketIncrementRef
      SET LastUpdatedID = @NewID
      WHERE ReqRef = @Deskref AND OrgRef = @OrgRef
    `);
};

// ─── Create Ticket ─────────────────────────────────────────────────────────────
// Calls: SD_spSDIncident (Option='AddTicket') — matches all 60 actual SP params

export const createTicketRepo = async (body, ticketRef) => {
  const pool     = await poolPromise;
  const randomId = Math.floor(10000000 + Math.random() * 90000000);

  const result = await pool.request()
    // ── Identity / desk
    .input("id",                  sql.Numeric(26, 0), randomId)
    .input("DeskRef",             sql.VarChar,        body.deskref)
    .input("TicketNumber",        sql.VarChar,        ticketRef)
    .input("partitionid",         sql.Numeric(26, 0), body.partitionid       ?? 1)
    .input("orgServDeskDefnFK",   sql.Numeric(26, 0), body.orgServDeskDefnFK ?? 0)
    .input("OrgName",             sql.VarChar,        body.orgName           ?? "")
    .input("EmpID",               sql.VarChar,        body.empId             ?? "")
    // ── Stage / Status / Category / Priority / Severity
    .input("sdStageFK",           sql.Numeric(26, 0), body.sdStageFK         ?? null)
    .input("sdStatusFK",          sql.Numeric(26, 0), body.sdStatusFK        ?? null)
    .input("sdPriorityFK",        sql.Numeric(26, 0), body.sdPriorityFK  ? Number(body.sdPriorityFK)  : null)
    .input("sdSeverityFK",        sql.Numeric(26, 0), body.sdSeverityFK  ? Number(body.sdSeverityFK)  : null)
    .input("sdCategoryFK",        sql.Numeric(26, 0), body.sdCategoryFK      ?? null)
    .input("sdCategoryRef",       sql.VarChar,        body.sdCategoryRef     ?? "")
    .input("categoryFullText",    sql.VarChar,        body.categoryFullText  ?? "")
    .input("sdSolutionTypeFK",    sql.Numeric(26, 0), body.sdSolutionTypeFK  ?? null)
    // ── Ticket content
    .input("TicketSummary",       sql.VarChar,        body.ticketSummary)
    .input("TicketDesc",          sql.VarChar,        body.ticketDesc        ?? "")
    .input("TickNotes",           sql.NVarChar,       body.tickNotes         ?? "")
    .input("Note",                sql.NVarChar,       body.note              ?? "")
    .input("solutionNote",        sql.VarChar,        body.solutionNote      ?? "")
    // ── Submitter
    .input("submitterType",       sql.VarChar,        body.submitterType     ?? "User")
    .input("submitterName",       sql.VarChar,        body.submitterName)
    .input("submitterEmailAddr",  sql.VarChar,        body.submitterEmail)
    .input("submitterPhone",      sql.VarChar,        body.submitterPhone    ?? "")
    .input("SubmitterID",         sql.VarChar,        body.submitterId       ?? "")
    // ── Assignee
    .input("assigneeType",        sql.VarChar,        body.assigneeType      ?? "Engineer")
    .input("assigneePoolFK",      sql.Numeric(26, 0), body.assigneePoolFK    ?? null)
    .input("assigneeParticipantFK", sql.Numeric(26, 0), body.assigneeParticipantFK ?? null)
    .input("AssigneName",         sql.VarChar,        body.assigneeName      ?? "")
    .input("TechID",              sql.Numeric(26, 0), body.techId            ?? null)
    // ── Dates
    .input("creationDateTime",    sql.DateTime,       new Date())
    .input("closedDateTime",      sql.DateTime,       null)
    .input("actualCompletedDate", sql.DateTime,       null)
    .input("actualResolutionDate",sql.DateTime,       null)
    .input("expectedDueDate",     sql.DateTime,       body.expectedDueDate ? new Date(body.expectedDueDate) : null)
    // ── Org / location / dept
    .input("organizationFK",      sql.Numeric(26, 0), body.organizationFK)
    .input("orgStaffFK",          sql.Numeric(26, 0), body.orgStaffFK        ?? body.organizationFK)
    .input("location",            sql.NVarChar,       body.location          ?? "")
    .input("Department",          sql.NVarChar,       body.department        ?? "")
    .input("Branch",              sql.VarChar,        body.branch            ?? "")
    .input("SubDepartment",       sql.VarChar,        body.subDepartment     ?? "")
    // ── Misc
    .input("sourceType",          sql.VarChar,        body.sourceType        ?? "Mobile")
    .input("previousStageFK",     sql.Numeric(26, 0), null)
    .input("sdErrorMessage",      sql.VarChar,        "")
    .input("UserName",            sql.NVarChar,       body.userName          ?? body.submitterName)
    .input("UserID",              sql.Numeric(26, 0), body.userId            ?? null)
    .input("UserIDForAppro",      sql.Numeric(26, 0), body.userIdForAppro    ?? null)
    .input("ticketout",           sql.VarChar,        "")
    .input("InsertBy",            sql.Int,            body.insertBy          ?? null)
    .input("InsertDt",            sql.DateTime,       null)
    .input("UpdateBy",            sql.Int,            null)
    .input("UpdateDt",            sql.DateTime,       null)
    .input("Status",              sql.NVarChar,       body.status            ?? "")
    .input("TicketAttachMent",    sql.NVarChar,       body.ticketAttachment  ?? "")
    .input("Filename",            sql.NVarChar,       body.filename          ?? "")
    .input("SDRole",              sql.NVarChar,       body.sdRole            ?? "")
    .input("HODApproval",         sql.VarChar,        body.hodApproval       ?? "")
    // ── Outputs
    .output("Ticketref",          sql.VarChar(50))
    .output("Error",              sql.VarChar(50))
    .input("Option",              sql.VarChar,        "AddTicket")
    .execute("SD_spSDIncident");

  return result.output;
};

// ─── Get Ticket List ───────────────────────────────────────────────────────────
// Queries vSD_Tickets — column names verified against actual DB view

export const getTicketListRepo = async ({ orgId, status, desk, submitterName, page, limit }) => {
  const pool   = await poolPromise;
  const offset = (page - 1) * limit;

  const result = await pool.request()
    .input("orgId",         sql.NVarChar, String(orgId))
    .input("desk",          sql.NVarChar, desk          ?? null)
    .input("status",        sql.NVarChar, status        ?? null)
    .input("submitterName", sql.NVarChar, submitterName ?? null)
    .input("limit",         sql.Int,      limit)
    .input("offset",        sql.Int,      offset)
    .query(`
      SELECT
        TicketNumber,
        Summary,
        Status,
        Stage,
        Priority,
        Severity,
        Category,
        SubmitterName,
        SubmitterEmail,
        SubmitterPhone,
        SubmitterID,
        Engineer,
        TechLoginName,
        Department,
        location          AS Location,
        CreationDate,
        DueDate,
        ResolutionDate,
        ClosedDate,
        ServiceDesk,
        color             AS slaColor,
        TicketDayWise,
        StatusColorCode,
        OrgId,
        IsExpedite,
        solutionNote,
        Resolution,
        orgServDeskDefnFK
      FROM vSD_Tickets
      WHERE OrgId = @orgId
        AND (DATEDIFF(day, ClosedDate, GETDATE()) <= autoArchiveTime OR ClosedDate IS NULL)
        AND (@desk          IS NULL OR ServiceDesk   = @desk)
        AND (@status        IS NULL OR Status        = @status)
        AND (@submitterName IS NULL OR SubmitterName LIKE '%' + @submitterName + '%')
      ORDER BY CreationDate DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
    `);

  const countResult = await pool.request()
    .input("orgId",         sql.NVarChar, String(orgId))
    .input("desk",          sql.NVarChar, desk          ?? null)
    .input("status",        sql.NVarChar, status        ?? null)
    .input("submitterName", sql.NVarChar, submitterName ?? null)
    .query(`
      SELECT COUNT(1) AS total
      FROM vSD_Tickets
      WHERE OrgId = @orgId
        AND (DATEDIFF(day, ClosedDate, GETDATE()) <= autoArchiveTime OR ClosedDate IS NULL)
        AND (@desk          IS NULL OR ServiceDesk   = @desk)
        AND (@status        IS NULL OR Status        = @status)
        AND (@submitterName IS NULL OR SubmitterName LIKE '%' + @submitterName + '%')
    `);

  return {
    data:  result.recordset,
    total: countResult.recordset[0].total,
  };
};

// ─── Get Ticket Detail ─────────────────────────────────────────────────────────
// Ticket from vSD_Tickets + notes from SD_TicketNotes + approval from SD_SRApprovalStatus

export const getTicketDetailRepo = async ({ ticketRef, orgId }) => {
  const pool = await poolPromise;

  const [ticketResult, notesResult, approvalResult] = await Promise.all([
    pool.request()
      .input("ticketRef", sql.VarChar,  ticketRef)
      .input("orgId",     sql.NVarChar, String(orgId))
      .query(`
        SELECT
          ID,
          TicketNumber,
          Summary,
          Description,
          Status,
          Stage,
          Priority,
          Severity,
          Category,
          Resolution,
          SubmitterName,
          SubmitterEmail,
          SubmitterPhone,
          SubmitterType,
          SubmitterID,
          Engineer,
          TechLoginName,
          assigneeParticipantFK,
          Department,
          location        AS Location,
          CreationDate,
          DueDate,
          ResolutionDate,
          ClosedDate,
          ServiceDesk,
          SourceType,
          solutionNote,
          color           AS slaColor,
          TicketDayWise,
          StatusColorCode,
          ResponseTime,
          ResolutionTime,
          OrgId,
          IsExpedite,
          sdStatusFK,
          sdStageFK,
          sdPriorityFK,
          sdSeverityFK,
          orgServDeskDefnFK
        FROM vSD_Tickets
        WHERE TicketNumber = @ticketRef
          AND OrgId = @orgId
      `),

    pool.request()
      .input("ticketRef", sql.VarChar,  ticketRef)
      .input("orgId",     sql.NVarChar, String(orgId))
      .query(`
        SELECT
          NoteDesc,
          EngineerNote,
          EdityBy       AS updatedBy,
          EditedDt      AS updatedAt
        FROM SD_TicketNotes
        WHERE Ticketref      = @ticketRef
          AND organizationFK = @orgId
        ORDER BY EditedDt DESC
      `),

    pool.request()
      .input("ticketRef", sql.VarChar, ticketRef)
      .query(`
        SELECT
          Approval1Name, Approval1Email, Approval1Status, Approval1Remarks,
          Approval2Name, Approval2Email, Approval2Status, Approval2Remarks,
          Approval3Name, Approval3Email, Approval3Status, Approval3Remarks,
          Approval4Name, Approval4Email, Approval4Status, Approval4Remarks,
          Approval5Name, Approval5Email, Approval5Status, Approval5Remarks,
          UATAccept
        FROM SD_SRApprovalStatus
        WHERE TicketRef = @ticketRef
      `),
  ]);

  if (!ticketResult.recordset.length) return null;

  return {
    ticket:   ticketResult.recordset[0],
    notes:    notesResult.recordset,
    approval: approvalResult.recordset[0] ?? null,
  };
};

// ─── Approve / Reject Ticket ───────────────────────────────────────────────────

export const approveRejectTicketRepo = async ({
  ticketRef, orgId, approverLevel, action, remarks, approverName,
}) => {
  const pool = await poolPromise;

  const levelColMap = {
    L1: { status: "Approval1Status", remarks: "Approval1Remarks" },
    L2: { status: "Approval2Status", remarks: "Approval2Remarks" },
    L3: { status: "Approval3Status", remarks: "Approval3Remarks" },
    L4: { status: "Approval4Status", remarks: "Approval4Remarks" },
    L5: { status: "Approval5Status", remarks: "Approval5Remarks" },
  };

  const cols = levelColMap[approverLevel];

  const check = await pool.request()
    .input("ticketRef", sql.VarChar, ticketRef)
    .query(`SELECT COUNT(1) AS cnt FROM SD_SRApprovalStatus WHERE TicketRef = @ticketRef`);

  if (!check.recordset[0].cnt) {
    throw new Error("No approval record found for this ticket.");
  }

  const newStatus = action === "approve" ? "Approved" : "Rejected";

  await pool.request()
    .input("status",    sql.VarChar,  newStatus)
    .input("remarks",   sql.NVarChar, remarks ?? "")
    .input("ticketRef", sql.VarChar,  ticketRef)
    .query(`
      UPDATE SD_SRApprovalStatus
      SET ${cols.status}  = @status,
          ${cols.remarks} = @remarks
      WHERE TicketRef = @ticketRef
    `);

  // Audit note via SD_spAddTicketNotes
  await pool.request()
    .input("Ticketref",      sql.VarChar,  ticketRef)
    .input("organizationFK", sql.NVarChar, String(orgId))
    .input("NoteDesc",       sql.NVarChar, `${approverName} ${newStatus} the ticket at ${approverLevel}. Remarks: ${remarks ?? ""}`)
    .input("EdityBy",        sql.VarChar,  approverName)
    .input("Option",         sql.VarChar,  "AddNotes")
    .execute("SD_spAddTicketNotes");

  return { ticketRef, approverLevel, action: newStatus };
};

// ─── Dashboard Stats ──────────────────────────────────────────────────────────
// Role-aware: end users see only their own tickets, technicians see assigned,
// approvers/managers see full org view.

export const getDashboardStatsRepo = async ({ orgId, user }) => {
  const pool = await poolPromise;

  const role      = user?.role     ?? '';
  const userEmail = user?.email    ?? '';
  const username  = user?.username ?? '';

  const isApprover   = APPROVER_ROLES.includes(role);
  const isTechnician = TECHNICIAN_ROLES.includes(role);

  const filterBySubmitter  = (!isApprover && !isTechnician) ? 1 : 0;
  const filterByTechnician = isTechnician ? 1 : 0;

  // Reusable SQL fragment — values come from bound params, no injection risk
  const userScope = `
    AND (@filterBySubmitter  = 0 OR SubmitterEmail = @userEmail)
    AND (@filterByTechnician = 0 OR TechLoginName  = @username)
  `;

  // Helper to bind role filter params onto any request
  const bindScope = (req) => req
    .input("userEmail",          sql.NVarChar, userEmail)
    .input("username",           sql.NVarChar, username)
    .input("filterBySubmitter",  sql.Int,      filterBySubmitter)
    .input("filterByTechnician", sql.Int,      filterByTechnician);

  const [statsRes, priorityRes, trendRes, recentRes] = await Promise.all([
    bindScope(pool.request())
      .input("orgId", sql.NVarChar, String(orgId))
      .query(`
        SELECT
          COUNT(*)                                                                           AS total,
          SUM(CASE WHEN SubmitterEmail = @userEmail THEN 1 ELSE 0 END)                      AS myTickets,
          SUM(CASE WHEN Status LIKE '%Awaiting%' OR Status LIKE '%Pending%' THEN 1 ELSE 0 END) AS pending,
          SUM(CASE WHEN Status = 'WIP' OR Status LIKE '%In Progress%' THEN 1 ELSE 0 END)   AS wip,
          SUM(CASE WHEN Status = 'Resolved' THEN 1 ELSE 0 END)                              AS resolved,
          SUM(CASE WHEN Status = 'Closed'   THEN 1 ELSE 0 END)                              AS closed,
          SUM(CASE WHEN DueDate IS NOT NULL AND DueDate < GETDATE()
                   AND Status NOT IN ('Resolved','Closed') THEN 1 ELSE 0 END)               AS overdue
        FROM vSD_Tickets
        WHERE OrgId = @orgId
          AND (DATEDIFF(day, ClosedDate, GETDATE()) <= autoArchiveTime OR ClosedDate IS NULL)
          ${userScope}
      `),

    bindScope(pool.request())
      .input("orgId", sql.NVarChar, String(orgId))
      .query(`
        SELECT Priority, COUNT(*) AS cnt
        FROM vSD_Tickets
        WHERE OrgId = @orgId
          AND (DATEDIFF(day, ClosedDate, GETDATE()) <= autoArchiveTime OR ClosedDate IS NULL)
          ${userScope}
        GROUP BY Priority
      `),

    bindScope(pool.request())
      .input("orgId", sql.NVarChar, String(orgId))
      .query(`
        SELECT FORMAT(CreationDate,'ddd') AS dayName,
               CAST(CreationDate AS DATE) AS theDate,
               COUNT(*) AS cnt
        FROM vSD_Tickets
        WHERE OrgId = @orgId
          AND CreationDate >= DATEADD(day, -6, CAST(GETDATE() AS DATE))
          ${userScope}
        GROUP BY FORMAT(CreationDate,'ddd'), CAST(CreationDate AS DATE)
        ORDER BY theDate
      `),

    bindScope(pool.request())
      .input("orgId", sql.NVarChar, String(orgId))
      .query(`
        SELECT TOP 5
          TicketNumber, Summary, Status, Priority, CreationDate
        FROM vSD_Tickets
        WHERE OrgId = @orgId
          AND (DATEDIFF(day, ClosedDate, GETDATE()) <= autoArchiveTime OR ClosedDate IS NULL)
          ${userScope}
        ORDER BY CreationDate DESC
      `),
  ]);

  const stats = statsRes.recordset[0];

  // Status distribution for pie chart
  const statusDistribution = [
    { name: 'Pending',  count: stats.pending  || 0, color: '#F59E0B' },
    { name: 'WIP',      count: stats.wip       || 0, color: '#3B82F6' },
    { name: 'Resolved', count: stats.resolved  || 0, color: '#10B981' },
    { name: 'Closed',   count: stats.closed    || 0, color: '#6B7280' },
  ].filter(s => s.count > 0);

  // Priority bar chart
  const priorityOrder = ['Critical', 'High', 'Medium', 'Low'];
  const priorityMap   = {};
  for (const row of priorityRes.recordset) {
    if (row.Priority) priorityMap[row.Priority] = row.cnt;
  }
  const priorityData = {
    labels:   priorityOrder.filter(p => priorityMap[p] !== undefined),
    datasets: [{ data: priorityOrder.filter(p => priorityMap[p] !== undefined).map(p => priorityMap[p]) }],
  };

  // 7-day trend line chart
  const trendData = {
    labels:   trendRes.recordset.map(r => r.dayName),
    datasets: [{ data: trendRes.recordset.map(r => r.cnt) }],
  };

  return {
    stats: {
      total:     stats.total     || 0,
      myTickets: stats.myTickets || 0,
      pending:   stats.pending   || 0,
      wip:       stats.wip       || 0,
      resolved:  stats.resolved  || 0,
      overdue:   stats.overdue   || 0,
    },
    statusDistribution,
    priorityData,
    trendData,
    recentTickets: recentRes.recordset.map(t => ({
      id:      t.TicketNumber,
      TicketNo: t.TicketNumber,
      subject: t.Summary,
      Status:  t.Status,
      status:  t.Status,
      Priority: t.Priority,
      date:    t.CreationDate,
    })),
  };
};

// ─── Get My Tickets ────────────────────────────────────────────────────────────
// Role-aware ticket list:
//   enduser  (User, Reliance, Innovate, …) → own submitted tickets (SubmitterEmail)
//   technician                             → tickets assigned to them (TechLoginName)
//   approver  (Manager, Admin, HOD, …)    → all org tickets (no user filter)

export const getMyTicketsRepo = async ({ orgId, user, page, limit, status, search, mine = false }) => {
  const pool   = await poolPromise;
  const offset = (page - 1) * limit;

  const role      = user?.role ?? '';
  const userEmail = user?.email    ?? '';
  const username  = user?.username ?? '';

  // Determine filter mode
  const isApprover   = APPROVER_ROLES.includes(role);
  const isTechnician = TECHNICIAN_ROLES.includes(role);

  // mine=true overrides approver view → force submitter filter (MY_TICKETS chip)
  // filterBySubmitter=1 → AND SubmitterEmail = @userEmail
  // filterByTechnician=1 → AND TechLoginName = @username
  // both=0 → no user-scope filter (approver sees all org tickets)
  const filterBySubmitter   = (!isApprover && !isTechnician) || (isApprover && mine) ? 1 : 0;
  const filterByTechnician  = (isTechnician && !mine) ? 1 : 0;

  const baseWhere = `
    WHERE OrgId = @orgId
      AND (DATEDIFF(day, ClosedDate, GETDATE()) <= autoArchiveTime OR ClosedDate IS NULL)
      AND (@filterBySubmitter  = 0 OR SubmitterEmail = @userEmail)
      AND (@filterByTechnician = 0 OR TechLoginName  = @username)
      AND (@status IS NULL OR Status = @status)
      AND (@search IS NULL OR Summary LIKE '%' + @search + '%')
  `;

  const bindParams = (req) => req
    .input("orgId",              sql.NVarChar, String(orgId))
    .input("userEmail",          sql.NVarChar, userEmail)
    .input("username",           sql.NVarChar, username)
    .input("filterBySubmitter",  sql.Int,      filterBySubmitter)
    .input("filterByTechnician", sql.Int,      filterByTechnician)
    .input("status",             sql.NVarChar, status ?? null)
    .input("search",             sql.NVarChar, search ?? null);

  const [rows, countRow] = await Promise.all([
    bindParams(pool.request())
      .input("limit",  sql.Int, limit)
      .input("offset", sql.Int, offset)
      .query(`
        SELECT
          TicketNumber, Summary, Status, Priority, Severity, Category,
          SubmitterName, SubmitterEmail, Engineer, TechLoginName, Department,
          location AS Location, CreationDate, DueDate, ServiceDesk,
          color AS slaColor, StatusColorCode, OrgId
        FROM vSD_Tickets
        ${baseWhere}
        ORDER BY CreationDate DESC
        OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
      `),
    bindParams(pool.request())
      .query(`
        SELECT COUNT(1) AS total
        FROM vSD_Tickets
        ${baseWhere}
      `),
  ]);

  return { data: rows.recordset, total: countRow.recordset[0].total };
};

// ─── Get Pending Approvals ─────────────────────────────────────────────────────
// Tickets where it is the logged-in user's turn to approve

export const getPendingApprovalsRepo = async ({ userEmail, orgId, limit }) => {
  const pool = await poolPromise;
  const top  = limit ? `TOP ${parseInt(limit)}` : '';

  const result = await pool.request()
    .input("userEmail", sql.NVarChar, userEmail ?? "")
    .input("orgId",     sql.NVarChar, String(orgId))
    .query(`
      SELECT ${top}
        a.ID, a.TicketRef, t.TicketNumber AS TicketNo, t.Summary AS Subject,
        t.Priority, t.CreationDate AS CreatedDate, t.DueDate,
        t.SubmitterName AS RequesterName, t.SubmitterEmail AS RequesterEmail,
        t.Department, t.Category AS CategoryName, t.Status AS OverallStatus,
        CASE
          WHEN a.Approval1Email = @userEmail AND a.Approval1Status = 'Pending'                                                                            THEN 1
          WHEN a.Approval1Status = 'Approved' AND a.Approval2Email = @userEmail AND a.Approval2Status = 'Pending'                                         THEN 2
          WHEN a.Approval1Status = 'Approved' AND a.Approval2Status = 'Approved' AND a.Approval3Email = @userEmail AND a.Approval3Status = 'Pending'       THEN 3
          WHEN a.Approval1Status = 'Approved' AND a.Approval2Status = 'Approved' AND a.Approval3Status = 'Approved' AND a.Approval4Email = @userEmail AND a.Approval4Status = 'Pending' THEN 4
          WHEN a.Approval1Status = 'Approved' AND a.Approval2Status = 'Approved' AND a.Approval3Status = 'Approved' AND a.Approval4Status = 'Approved' AND a.Approval5Email = @userEmail AND a.Approval5Status = 'Pending' THEN 5
        END AS MyApproverLevel
      FROM SD_SRApprovalStatus a
      INNER JOIN vSD_Tickets t ON t.TicketNumber = a.TicketRef
      WHERE CAST(a.OrgID AS NVARCHAR) = @orgId
        AND (
          (a.Approval1Email = @userEmail AND a.Approval1Status = 'Pending') OR
          (a.Approval1Status = 'Approved' AND a.Approval2Email = @userEmail AND a.Approval2Status = 'Pending') OR
          (a.Approval1Status = 'Approved' AND a.Approval2Status = 'Approved' AND a.Approval3Email = @userEmail AND a.Approval3Status = 'Pending') OR
          (a.Approval1Status = 'Approved' AND a.Approval2Status = 'Approved' AND a.Approval3Status = 'Approved' AND a.Approval4Email = @userEmail AND a.Approval4Status = 'Pending') OR
          (a.Approval1Status = 'Approved' AND a.Approval2Status = 'Approved' AND a.Approval3Status = 'Approved' AND a.Approval4Status = 'Approved' AND a.Approval5Email = @userEmail AND a.Approval5Status = 'Pending')
        )
      ORDER BY t.CreationDate DESC
    `);

  return { data: result.recordset, total: result.recordset.length };
};

// ─── Auto Approve/Reject (derives level from user email) ───────────────────────

export const autoApproveTicketRepo = async ({ ticketRef, orgId, userEmail, action, remarks, approverName }) => {
  const pool = await poolPromise;

  // Find the current user's approval level for this ticket
  const levelCheck = await pool.request()
    .input("ticketRef",  sql.VarChar,  ticketRef)
    .input("userEmail",  sql.NVarChar, userEmail ?? "")
    .query(`
      SELECT
        CASE
          WHEN Approval1Email = @userEmail AND Approval1Status = 'Pending'                                                                                    THEN 1
          WHEN Approval1Status = 'Approved' AND Approval2Email = @userEmail AND Approval2Status = 'Pending'                                                   THEN 2
          WHEN Approval1Status = 'Approved' AND Approval2Status = 'Approved' AND Approval3Email = @userEmail AND Approval3Status = 'Pending'                   THEN 3
          WHEN Approval1Status = 'Approved' AND Approval2Status = 'Approved' AND Approval3Status = 'Approved' AND Approval4Email = @userEmail AND Approval4Status = 'Pending' THEN 4
          WHEN Approval1Status = 'Approved' AND Approval2Status = 'Approved' AND Approval3Status = 'Approved' AND Approval4Status = 'Approved' AND Approval5Email = @userEmail AND Approval5Status = 'Pending' THEN 5
        END AS MyLevel
      FROM SD_SRApprovalStatus
      WHERE TicketRef = @ticketRef
    `);

  const myLevel = levelCheck.recordset[0]?.MyLevel;
  if (!myLevel) throw new Error("No pending approval found for this user on this ticket.");

  const approverLevel = `L${myLevel}`;
  const levelColMap = {
    L1: { status: "Approval1Status", remarks: "Approval1Remarks" },
    L2: { status: "Approval2Status", remarks: "Approval2Remarks" },
    L3: { status: "Approval3Status", remarks: "Approval3Remarks" },
    L4: { status: "Approval4Status", remarks: "Approval4Remarks" },
    L5: { status: "Approval5Status", remarks: "Approval5Remarks" },
  };
  const cols = levelColMap[approverLevel];
  const newStatus = action === "approve" ? "Approved" : "Rejected";

  await pool.request()
    .input("status",    sql.VarChar,  newStatus)
    .input("remarks",   sql.NVarChar, remarks ?? "")
    .input("ticketRef", sql.VarChar,  ticketRef)
    .query(`
      UPDATE SD_SRApprovalStatus
      SET ${cols.status}  = @status,
          ${cols.remarks} = @remarks
      WHERE TicketRef = @ticketRef
    `);

  // Audit note
  await pool.request()
    .input("Ticketref",      sql.VarChar,  ticketRef)
    .input("organizationFK", sql.NVarChar, String(orgId))
    .input("NoteDesc",       sql.NVarChar, `${approverName} ${newStatus} the ticket at ${approverLevel}. Remarks: ${remarks ?? ""}`)
    .input("EdityBy",        sql.VarChar,  approverName)
    .input("Option",         sql.VarChar,  "AddNotes")
    .execute("SD_spAddTicketNotes");

  return { ticketRef, approverLevel, action: newStatus };
};

// ─── Technician-wise (existing) ────────────────────────────────────────────────

export const getTicketsByTechnicianRepo = async ({ technician, page, limit }) => {
  const pool   = await poolPromise;
  const offset = (page - 1) * limit;

  const result = await pool.request()
    .input("technician", sql.VarChar, technician)
    .input("limit",      sql.Int,     limit)
    .input("offset",     sql.Int,     offset)
    .query(`
      SELECT
        TicketNumber, Summary, Status, Stage, Priority, Severity,
        Category, SubmitterName, Engineer, TechLoginName,
        Department, location AS Location,
        CreationDate, DueDate, ResolutionDate, ClosedDate,
        ServiceDesk, color AS slaColor, TicketDayWise, OrgId
      FROM vSD_Tickets
      WHERE SubmitterName = @technician
        AND (DATEDIFF(day, ClosedDate, GETDATE()) <= autoArchiveTime OR ClosedDate IS NULL)
      ORDER BY CreationDate DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
    `);

  const countResult = await pool.request()
    .input("technician", sql.VarChar, technician)
    .query(`
      SELECT COUNT(1) AS total
      FROM vSD_Tickets
      WHERE SubmitterName = @technician
        AND (DATEDIFF(day, ClosedDate, GETDATE()) <= autoArchiveTime OR ClosedDate IS NULL)
    `);

  return { data: result.recordset, total: countResult.recordset[0].total };
};

// ─── Dynamic Fields (existing) ─────────────────────────────────────────────────

export const getDynamicFields = async () => {
  const pool   = await poolPromise;
  const result = await pool.request()
    .query(`SELECT * FROM DynamicCreateTicketFormSchema WHERE OrgId = '1111'`);
  return { data: result.recordset, message: "Success" };
};

// ─── Ticket Form Fields ────────────────────────────────────────────────────────
// Returns:
//   customTextFields  — text / datetime / varchar(500) custom fields for this desk
//   customDdlFields   — dropdown custom fields for this desk
//   priorities        — from SD_spAddPriority
//   severities        — from SD_spAddSeverity
//
// Mirrors the .NET ShowCustomFields() method which calls SD_spSDCustomField_View
// four times (ShowOddTxtCustomFld, ShowEvenTxtCustomFld, ShowOddDdlCustomFld,
// ShowEvenDdlCustomFld) then renders them via Repeater controls.

export const getTicketFormFieldsRepo = async ({ deskRef, orgId }) => {
  const pool    = await poolPromise;
  const orgStr  = String(orgId);
  const deskStr = deskRef || "Incident";

  // Helper: pick first truthy key from a row object
  const pick = (row, ...keys) => {
    for (const k of keys) if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== "") return String(row[k]);
    return String(Object.values(row)[0] ?? "");
  };

  const callView = (option) =>
    pool.request()
      .input("DeskRef", sql.VarChar, deskStr)
      .input("OrgId",   sql.VarChar, orgStr)
      .input("Option",  sql.VarChar, option)
      .execute("SD_spSDCustomField_View")
      .catch(() => ({ recordset: [] }));

  const [
    oddTxt, evenTxt, oddDdl, evenDdl,
    priorityRes, severityRes,
    locationRes, departmentRes, requestTypeRes, categoryRes,
  ] = await Promise.all([
    callView("ShowOddTxtCustomFld"),
    callView("ShowEvenTxtCustomFld"),
    callView("ShowOddDdlCustomFld"),
    callView("ShowEvenDdlCustomFld"),

    // Priority list — SD_spAddPriority CustomerWise
    pool.request()
      .input("OrgDeskRef", sql.VarChar, orgStr)
      .input("Option",     sql.VarChar, "CustomerWise")
      .execute("SD_spAddPriority")
      .catch(() => ({ recordset: [] })),

    // Severity list — SD_spAddSeverity CustomerWise
    pool.request()
      .input("OrgID",   sql.VarChar, orgStr)
      .input("DeskRef", sql.VarChar, deskStr)
      .input("Option",  sql.VarChar, "CustomerWise")
      .execute("SD_spAddSeverity")
      .catch(() => ({ recordset: [] })),

    // Locations — SD_Location (LocCode / LocName)
    pool.request()
      .query(`SELECT LocCode, LocName FROM SD_Location ORDER BY LocName`)
      .catch(() => ({ recordset: [] })),

    // Departments — SD_Department (DepartmentCode / DepartmentName)
    pool.request()
      .query(`SELECT DepartmentCode, DepartmentName FROM SD_Department ORDER BY DepartmentName`)
      .catch(() => ({ recordset: [] })),

    // Request Types — SD_RequestType
    pool.request()
      .input("OrgRef", sql.VarChar, orgStr)
      .query(`SELECT ReqTypeRef FROM SD_RequestType WHERE OrgRef = @OrgRef ORDER BY ReqTypeRef`)
      .catch(() => ({ recordset: [] })),

    // Category Level 1 — fnGetCategoryFullPathForDesk
    pool.request()
      .input("DeskRef", sql.VarChar, deskStr)
      .input("OrgId",   sql.VarChar, orgStr)
      .query(`
        SELECT CategoryCodeRef, Categoryref
        FROM dbo.fnGetCategoryFullPathForDesk(@DeskRef, @OrgId, 1)
        WHERE Level = 1
        ORDER BY Categoryref
      `)
      .catch(() => ({ recordset: [] })),
  ]);

  // ── Normalise dropdown options ──────────────────────────────────────────────
  const toOptions = (rows, labelKey, valueKey) =>
    rows.map(r => ({ label: pick(r, labelKey), value: pick(r, valueKey) })).filter(o => o.value);

  // Column names from SD_spAddPriority / SD_spAddSeverity (confirmed from .NET bindings)
  // Priority: PriorityCodeRef = display name, id = FK stored in SDIncident.sdPriorityFK
  // Severity: Serveritycoderef = display name (typo in DB schema), id = FK
  const priorities = priorityRes.recordset
    .map(r => ({ label: pick(r, "PriorityCodeRef"), value: pick(r, "id", "ID") }))
    .filter(o => o.label && o.value && o.value !== "0");

  const severities = severityRes.recordset
    .map(r => ({ label: pick(r, "Serveritycoderef", "Severitycoderef", "SeverityName"), value: pick(r, "id", "ID") }))
    .filter(o => o.label && o.value && o.value !== "0");
  const locations    = toOptions(locationRes.recordset,    "LocName",       "LocCode");
  const departments  = toOptions(departmentRes.recordset,  "DepartmentName","DepartmentCode");
  const requestTypes = requestTypeRes.recordset.map(r => ({ label: pick(r, "ReqTypeRef"), value: pick(r, "ReqTypeRef") }));
  const categories   = toOptions(categoryRes.recordset,    "Categoryref", "CategoryCodeRef");

  // ── Merge & deduplicate custom fields (odd + even) ─────────────────────────
  const textSeen = new Set();
  const ddlSeen  = new Set();
  const txtFields = [];
  const ddlFields = [];

  for (const row of [...oddTxt.recordset, ...evenTxt.recordset]) {
    const k = row.FieldValue ?? row.FieldName;
    if (!textSeen.has(k)) { textSeen.add(k); txtFields.push(row); }
  }
  for (const row of [...oddDdl.recordset, ...evenDdl.recordset]) {
    const k = row.FieldValue ?? row.FieldName;
    if (!ddlSeen.has(k)) { ddlSeen.add(k); ddlFields.push(row); }
  }

  const normaliseTextFld = (row) => ({
    id:         `custom_${(row.FieldValue ?? row.FieldName).replace(/\s+/g, "_")}`,
    label:      row.FieldName,
    storageKey: row.FieldValue ?? row.FieldName,
    type:       row.FieldMode === "DateTime" ? "text" : "text",
    placeholder: row.FieldMode === "DateTime" ? "YYYY-MM-DD HH:MM" : `Enter ${row.FieldName}`,
    required:   false,
    col:        1,
    isCustom:   true,
  });

  const normaliseDdlFld = (row) => ({
    id:         `custom_${(row.FieldValue ?? row.FieldName).replace(/\s+/g, "_")}`,
    label:      row.FieldName,
    storageKey: row.FieldValue ?? row.FieldName,
    type:       "dropdown",
    placeholder: `Select ${row.FieldName}`,
    required:   false,
    col:        1,
    isCustom:   true,
    options:    row.FieldMode && row.FieldMode !== "dropdown"
                  ? row.FieldMode.split(",").map(v => ({ label: v.trim(), value: v.trim() }))
                  : [],
  });

  return {
    // Dropdown options for standard fields
    priorities,
    severities,
    locations,
    departments,
    requestTypes,
    categories,
    // Custom dynamic fields
    customTextFields: txtFields.map(normaliseTextFld),
    customDdlFields:  ddlFields.map(normaliseDdlFld),
  };
};

// ─── Save Custom Fields After Ticket Creation ──────────────────────────────────
// Mirrors UpdateCreatedCustomField() — calls SD_spAddSDCustomTicketField once
// per custom field with @Option='UpdateCustomField'.
// customFields: [{ fieldName: string, fieldValue: string }]

export const saveCustomFieldsRepo = async ({ ticketNo, orgId, customFields }) => {
  if (!customFields?.length) return;
  const pool = await poolPromise;

  await Promise.all(
    customFields
      .filter(f => f.fieldName && f.fieldValue !== undefined && f.fieldValue !== "")
      .map(f =>
        pool.request()
          .input("TicketNo",  sql.VarChar,  String(ticketNo))
          .input("OrgId",     sql.VarChar,  String(orgId))
          .input("FieldName", sql.VarChar,  String(f.fieldName))
          .input("FieldValue",sql.NVarChar, String(f.fieldValue))
          .input("Option",    sql.VarChar,  "UpdateCustomField")
          .execute("SD_spAddSDCustomTicketField")
          .catch(() => null) // non-fatal per field
      )
  );
};

// ─── Available Tickets (Technician) ───────────────────────────────────────────
// All unassigned tickets in the org — includes SR approval flag so the UI
// can show "Pending Approval" on SRs that are not yet cleared for pickup.

export const getAvailableTicketsRepo = async ({ orgId, page, limit, search }) => {
  const pool   = await poolPromise;
  const offset = (page - 1) * limit;

  const query = `
    SELECT
      v.TicketNumber, v.Summary, v.Status, v.Priority, v.Category,
      v.ServiceDesk, v.CreationDate, v.DueDate, v.SubmitterName, v.Department,
      v.location AS Location, v.StatusColorCode,
      -- SR approval check: 1 = approved/not-needed, 0 = pending approval
      CASE
        WHEN v.ServiceDesk NOT LIKE '%Service Request%' THEN 1
        WHEN a.Approval1Status = 'Approved'             THEN 1
        ELSE 0
      END AS IsPickable
    FROM vSD_Tickets v
    LEFT JOIN SD_SRApprovalStatus a ON a.TicketRef = v.TicketNumber
    WHERE v.OrgId = @orgId
      AND (v.Engineer IS NULL OR LTRIM(RTRIM(v.Engineer)) = '')
      AND v.Status NOT IN ('Resolved', 'Closed', 'WIP')
      AND (DATEDIFF(day, v.ClosedDate, GETDATE()) <= v.autoArchiveTime OR v.ClosedDate IS NULL)
      AND (@search IS NULL OR v.Summary LIKE '%' + @search + '%')
    ORDER BY v.CreationDate DESC
    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
  `;

  const countQuery = `
    SELECT COUNT(1) AS total
    FROM vSD_Tickets v
    WHERE v.OrgId = @orgId
      AND (v.Engineer IS NULL OR LTRIM(RTRIM(v.Engineer)) = '')
      AND v.Status NOT IN ('Resolved', 'Closed', 'WIP')
      AND (DATEDIFF(day, v.ClosedDate, GETDATE()) <= v.autoArchiveTime OR v.ClosedDate IS NULL)
      AND (@search IS NULL OR v.Summary LIKE '%' + @search + '%')
  `;

  const [rows, countRow] = await Promise.all([
    pool.request()
      .input('orgId',  sql.NVarChar, String(orgId))
      .input('search', sql.NVarChar, search ?? null)
      .input('limit',  sql.Int,      limit)
      .input('offset', sql.Int,      offset)
      .query(query),
    pool.request()
      .input('orgId',  sql.NVarChar, String(orgId))
      .input('search', sql.NVarChar, search ?? null)
      .query(countQuery),
  ]);

  return { data: rows.recordset, total: countRow.recordset[0].total };
};

// ─── Pick Ticket (Technician assigns ticket to self) ──────────────────────────
// 1. Validates ticket is available (unassigned, not resolved/closed)
// 2. Validates SR approval if applicable
// 3. Assigns technician + sets status to WIP
// 4. Inserts audit note

export const pickTicketRepo = async ({ ticketRef, userId, orgId }) => {
  const pool = await poolPromise;

  // Get technician details
  const techRes = await pool.request()
    .input('userId', sql.Numeric, userId)
    .query(`
      SELECT TOP 1 t.TechID, u.UserName, u.EmailID
      FROM SD_Technician t
      JOIN SD_User_Master u ON u.UserID = t.RefUserID
      WHERE t.RefUserID = @userId AND t.IsActive = 1
    `);

  if (!techRes.recordset.length) {
    throw new Error('Technician record not found for this user.');
  }
  const { TechID, UserName, EmailID } = techRes.recordset[0];

  // Validate ticket is available + check SR approval
  const checkRes = await pool.request()
    .input('ticketRef', sql.NVarChar, ticketRef)
    .input('orgId',     sql.NVarChar, String(orgId))
    .query(`
      SELECT
        v.TicketNumber, v.Status, v.ServiceDesk, v.Engineer,
        CASE
          WHEN v.ServiceDesk NOT LIKE '%Service Request%' THEN 1
          WHEN a.Approval1Status = 'Approved'             THEN 1
          ELSE 0
        END AS IsPickable
      FROM vSD_Tickets v
      LEFT JOIN SD_SRApprovalStatus a ON a.TicketRef = v.TicketNumber
      WHERE v.TicketNumber = @ticketRef AND v.OrgId = @orgId
    `);

  if (!checkRes.recordset.length) throw new Error('Ticket not found.');

  const t = checkRes.recordset[0];
  if (t.Engineer && t.Engineer.trim() !== '') throw new Error('Ticket is already assigned.');
  if (['Resolved', 'Closed'].includes(t.Status)) throw new Error('Ticket is already closed.');
  if (!t.IsPickable) throw new Error('Service Request is pending approval. Cannot pick yet.');

  // Look up WIP status FK for this ticket's desk
  const statusRes = await pool.request()
    .input('ticketRef', sql.NVarChar, ticketRef)
    .query(`
      SELECT TOP 1 s.ID AS wipStatusId
      FROM SD_Status s
      JOIN SDIncident i ON i.orgServDeskDefnFK IN (
        SELECT d.ID FROM SD_ServDeskDefn d WHERE d.ID = i.orgServDeskDefnFK
      )
      WHERE i.Ticketref = @ticketRef
        AND s.StatusCodeRef = 'WIP'
        AND s.OrgDeskRef = i.orgServDeskDefnFK
    `);

  // Fallback: find any WIP status if the desk-specific lookup fails
  const wipFallback = await pool.request().query(`
    SELECT TOP 1 ID AS wipStatusId FROM SD_Status WHERE StatusCodeRef = 'WIP'
  `);

  const wipStatusId = statusRes.recordset[0]?.wipStatusId
    ?? wipFallback.recordset[0]?.wipStatusId;

  // Assign the technician + update status
  await pool.request()
    .input('techId',     sql.Numeric,  TechID)
    .input('techName',   sql.NVarChar, UserName)
    .input('wipStatus',  sql.Numeric,  wipStatusId ?? null)
    .input('ticketRef',  sql.NVarChar, ticketRef)
    .input('orgId',      sql.NVarChar, String(orgId))
    .query(`
      UPDATE SDIncident
      SET assigneeParticipantFK = @techId,
          AssigneName            = @techName
          ${wipStatusId ? ', sdStatusFK = @wipStatus' : ''}
      WHERE Ticketref        = @ticketRef
        AND organizationFK   = @orgId
        AND (assigneeParticipantFK IS NULL OR assigneeParticipantFK = 0)
    `);

  // Audit note
  await pool.request()
    .input('ticketRef', sql.NVarChar, ticketRef)
    .input('techName',  sql.NVarChar, UserName)
    .input('orgId',     sql.Numeric,  orgId)
    .query(`
      INSERT INTO SD_TicketNotes (Ticketref, NoteDesc, EdityBy, EditedDt, organizationFK)
      VALUES (@ticketRef, 'Ticket picked by ' + @techName + '.', @techName, GETDATE(), @orgId)
    `);

  return { ticketRef, assignedTo: UserName };
};
