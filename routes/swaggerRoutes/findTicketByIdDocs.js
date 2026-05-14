/**
 * @swagger
 * /findTicketById:
 *   post:
 *     summary: Retrieve ticket details by Ticket Reference ID
 *     tags:
 *       - Find Ticket By ID
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               Ticketref:
 *                 type: string
 *                 description: "Unique reference ID of the ticket"
 *               organizationFK:
 *                 type: integer
 *                 description: "Organization foreign key"
 *     responses:
 *       200:
 *         description: Ticket details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: integer
 *                 response:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       Ticketref:
 *                         type: string
 *                       partitionid:
 *                         type: integer
 *                       orgServDeskDefnFK:
 *                         type: integer
 *                       sdStageFK:
 *                         type: integer
 *                       sdStatusFK:
 *                         type: integer
 *                       sdPriorityFK:
 *                         type: integer
 *                       sdSeverityFK:
 *                         type: integer
 *                       sdCategoryFK:
 *                         type: integer
 *                       creationDateTime:
 *                         type: string
 *                         format: date-time
 *                       TicketSummary:
 *                         type: string
 *                       TicketDesc:
 *                         type: string
 *                       submitterType:
 *                         type: string
 *                       submitterName:
 *                         type: string
 *                       submitterEmailAddr:
 *                         type: string
 *                         format: email
 *                       submitterPhone:
 *                         type: string
 *                       assigneeType:
 *                         type: string
 *                       organizationFK:
 *                         type: integer
 *                       sourceType:
 *                         type: string
 *                       expectedDueDate:
 *                         type: string
 *                         format: date-time
 *                       categoryFullText:
 *                         type: string
 *                       SubmitterID:
 *                         type: string
 *                       location:
 *                         type: string
 *                       Department:
 *                         type: string
 *       400:
 *         description: Authorization Token Required
 *       401:
 *         description: Unauthorized - Invalid or expired token
 *       500:
 *         description: Internal server error
 */
