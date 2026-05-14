/**
 * @swagger
 * /createUser:
 *   post:
 *     summary: Create a new user
 *     tags:
 *       - Create User
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               LoginName:
 *                 type: string
 *               EmpID:
 *                 type: string
 *               FirstName:
 *                 type: string
 *               LastName:
 *                 type: string
 *               Pass:
 *                 type: string
 *               EmailID:
 *                 type: string
 *               ContactNo:
 *                 type: string
 *               Org_ID:
 *                 type: string
 *               LocCode:
 *                 type: string
 *               DepCode:
 *                 type: string
 *               Designation:
 *                 type: string
 *               UserRole:
 *                 type: string
 *               UserScope:
 *                 type: string
 *               SDRole:
 *                 type: string
 *               Status:
 *                 type: string
 *               DomainType:
 *                 type: string
 *               UserID:
 *                 type: string
 *               UserName:
 *                 type: string
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: Authorization Token Required
 *       401:
 *         description: Unauthorized - Invalid or expired token
 */