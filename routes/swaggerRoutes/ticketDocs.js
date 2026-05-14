/**
 * @swagger
 * tags:
 *   - name: Tickets
 *     description: Ticket create, list, detail and approval operations
 */

// ─────────────────────────────────────────────────────────────────────────────
// Reusable Schemas
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * components:
 *   schemas:
 *
 *     TicketSummary:
 *       type: object
 *       properties:
 *         TicketNumber:
 *           type: string
 *           example: INC0000123
 *         Summary:
 *           type: string
 *           example: Laptop not turning on
 *         Status:
 *           type: string
 *           example: Open
 *         Stage:
 *           type: string
 *           example: Open
 *         Priority:
 *           type: string
 *           example: High
 *         Severity:
 *           type: string
 *           example: S2
 *         Category:
 *           type: string
 *           example: Incident - Hardware
 *         SubmitterName:
 *           type: string
 *           example: John Doe
 *         SubmitterEmail:
 *           type: string
 *           example: john.doe@company.com
 *         Engineer:
 *           type: string
 *           example: Jane Smith
 *         Department:
 *           type: string
 *           example: IT
 *         Location:
 *           type: string
 *           example: Mumbai
 *         CreationDate:
 *           type: string
 *           format: date-time
 *         DueDate:
 *           type: string
 *           format: date-time
 *         ServiceDesk:
 *           type: string
 *           example: Incident
 *         slaColor:
 *           type: string
 *           enum: [green, yellow, red]
 *           example: green
 *         TicketDayWise:
 *           type: string
 *           example: Last24Hours
 *         OrgId:
 *           type: string
 *           example: "1279020940"
 *
 *     TicketNote:
 *       type: object
 *       properties:
 *         NoteDesc:
 *           type: string
 *         EngineerNote:
 *           type: string
 *         updatedBy:
 *           type: string
 *         updatedAt:
 *           type: string
 *           format: date-time
 *
 *     ApprovalStatus:
 *       type: object
 *       properties:
 *         Approval1Name:   { type: string }
 *         Approval1Email:  { type: string }
 *         Approval1Status: { type: string, enum: [Pending, Approved, Rejected] }
 *         Approval2Name:   { type: string }
 *         Approval2Email:  { type: string }
 *         Approval2Status: { type: string, enum: [Pending, Approved, Rejected] }
 *         UATAccept:       { type: string }
 *
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         message:
 *           type: string
 *           example: Validation failed.
 *         errors:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               field:   { type: string }
 *               message: { type: string }
 */

// ─────────────────────────────────────────────────────────────────────────────
// POST /tickets  — Create Ticket
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /tickets:
 *   post:
 *     summary: Create a new ticket
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - deskref
 *               - organizationFK
 *               - ticketSummary
 *               - submitterName
 *               - submitterEmail
 *               - sdPriorityFK
 *               - sdSeverityFK
 *               - sdCategoryRef
 *               - orgServDeskDefnFK
 *             properties:
 *               deskref:
 *                 type: string
 *                 example: Incident
 *               organizationFK:
 *                 type: integer
 *                 example: 1279020940
 *               orgServDeskDefnFK:
 *                 type: integer
 *                 example: 101
 *               ticketSummary:
 *                 type: string
 *                 example: Laptop screen flickering
 *               ticketDesc:
 *                 type: string
 *                 example: Screen has been flickering since morning
 *               submitterName:
 *                 type: string
 *                 example: John Doe
 *               submitterEmail:
 *                 type: string
 *                 format: email
 *                 example: john.doe@company.com
 *               submitterPhone:
 *                 type: string
 *                 example: "+919876543210"
 *               submitterId:
 *                 type: string
 *                 example: EMP001
 *               sdPriorityFK:
 *                 type: integer
 *                 example: 3
 *               sdSeverityFK:
 *                 type: integer
 *                 example: 2
 *               sdCategoryRef:
 *                 type: string
 *                 example: Incident - Hardware
 *               categoryFullText:
 *                 type: string
 *                 example: Incident - Hardware > Laptop
 *               location:
 *                 type: string
 *                 example: Mumbai
 *               department:
 *                 type: string
 *                 example: IT
 *               sourceType:
 *                 type: string
 *                 example: Mobile
 *               expectedDueDate:
 *                 type: string
 *                 format: date-time
 *                 example: "2026-04-08T18:00:00Z"
 *               orgName:
 *                 type: string
 *                 example: Hitachi Systems
 *     responses:
 *       201:
 *         description: Ticket created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Ticket created successfully.
 *                 ticketRef:
 *                   type: string
 *                   example: INC0000123
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *       409:
 *         description: Ticket already exists
 *       500:
 *         description: Internal server error
 */

// ─────────────────────────────────────────────────────────────────────────────
// GET /tickets  — List Tickets
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /tickets:
 *   get:
 *     summary: Get paginated list of tickets
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: orgId
 *         required: true
 *         schema:
 *           type: string
 *         example: "1279020940"
 *         description: Organisation ID (required)
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Open, WIP, Hold, Resolved, Closed]
 *         description: Filter by ticket status
 *       - in: query
 *         name: desk
 *         schema:
 *           type: string
 *         example: Incident
 *         description: Filter by service desk type
 *       - in: query
 *         name: submitterName
 *         schema:
 *           type: string
 *         description: Filter by submitter name (partial match)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 100
 *         description: Results per page
 *     responses:
 *       200:
 *         description: Ticket list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 page:
 *                   type: integer
 *                   example: 1
 *                 limit:
 *                   type: integer
 *                   example: 10
 *                 total:
 *                   type: integer
 *                   example: 54
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/TicketSummary'
 *       400:
 *         description: Missing orgId
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */

// ─────────────────────────────────────────────────────────────────────────────
// GET /tickets/:ticketRef  — Ticket Detail
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /tickets/{ticketRef}:
 *   get:
 *     summary: Get full detail of a single ticket
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: ticketRef
 *         required: true
 *         schema:
 *           type: string
 *         example: INC0000123
 *         description: Ticket reference number
 *       - in: query
 *         name: orgId
 *         required: true
 *         schema:
 *           type: string
 *         example: "1279020940"
 *         description: Organisation ID
 *     responses:
 *       200:
 *         description: Ticket detail with notes and approval status
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     ticket:
 *                       $ref: '#/components/schemas/TicketSummary'
 *                     notes:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/TicketNote'
 *                     approval:
 *                       $ref: '#/components/schemas/ApprovalStatus'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Ticket not found
 *       500:
 *         description: Internal server error
 */

// ─────────────────────────────────────────────────────────────────────────────
// POST /tickets/:ticketRef/approval  — Approve or Reject
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /tickets/{ticketRef}/approval:
 *   post:
 *     summary: Approve or reject a ticket
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: ticketRef
 *         required: true
 *         schema:
 *           type: string
 *         example: INC0000123
 *         description: Ticket reference number
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - orgId
 *               - approverLevel
 *               - action
 *             properties:
 *               orgId:
 *                 type: string
 *                 example: "1279020940"
 *               approverLevel:
 *                 type: string
 *                 enum: [L1, L2, L3, L4, L5]
 *                 example: L1
 *               action:
 *                 type: string
 *                 enum: [approve, reject]
 *                 example: approve
 *               remarks:
 *                 type: string
 *                 example: Looks good, approved.
 *     responses:
 *       200:
 *         description: Approval action recorded
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Ticket INC0000123 approved by L1.
 *                 data:
 *                   type: object
 *                   properties:
 *                     ticketRef:
 *                       type: string
 *                     approverLevel:
 *                       type: string
 *                     action:
 *                       type: string
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: No approval record found
 *       500:
 *         description: Internal server error
 */
