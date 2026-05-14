/**
 * @swagger
 * /creatTicket:
 *   post:
 *     summary: Create a new support ticket
 *     tags:
 *       - Create Ticket
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               id:
 *                 type: integer
 *               Ticketref:
 *                 type: integer
 *               partitionid:
 *                 type: integer
 *               orgServDeskDefnFK:
 *                 type: integer
 *               sdStageFK:
 *                 type: integer
 *               sdStatusFK:
 *                 type: integer
 *               sdPriorityFK:
 *                 type: integer
 *               sdSeverityFK:
 *                 type: integer
 *               sdCategoryFK:
 *                 type: integer
 *               creationDateTime:
 *                 type: string
 *                 format: date-time
 *               TicketSummary:
 *                 type: string
 *               TicketDesc:
 *                 type: string
 *               submitterType:
 *                 type: string
 *               submitterName:
 *                 type: string
 *               submitterEmailAddr:
 *                 type: string
 *                 format: email
 *               submitterPhone:
 *                 type: string
 *               assigneeType:
 *                 type: string
 *               organizationFK:
 *                 type: integer
 *               sourceType:
 *                 type: string
 *               expectedDueDate:
 *                 type: string
 *                 format: date-time
 *               categoryFullText:
 *                 type: string
 *               SubmitterID:
 *                 type: string
 *               location:
 *                 type: string
 *               Department:
 *                 type: string
 *     responses:
 *       201:
 *         description: Ticket created successfully
 *       400:
 *         description: Authorization Token Required
 *       401:
 *         description: Unauthorized - Invalid or expired token
 *       500:
 *         description: Internal server error
 */
