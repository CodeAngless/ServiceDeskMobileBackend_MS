/**
 * @swagger
 * /getRequestType:
 *   post:
 *     summary: Retrieve request types based on organization reference
 *     tags:
 *       - Get Request Type
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               OrgRef:
 *                 type: string
 *                 description: Organization reference ID
 *                 example: "523843837"
 *     responses:
 *       200:
 *         description: Request types retrieved successfully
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
 *                       RequestTypeID:
 *                         type: integer
 *                       RequestTypeName:
 *                         type: string
 *                       RequestTypeDescription:
 *                         type: string
 *                       OrgRef:
 *                         type: string
 *       400:
 *         description: Authorization Token Required
 *       401:
 *         description: Unauthorized - Invalid or expired token
 *       500:
 *         description: Internal server error
 */
