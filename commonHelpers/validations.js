import { check } from "express-validator";

export const dashLogin = [
  check("UserName", "Username is required").not().isEmpty(),
  check("pass", "Password is required").isLength({ min: 6 }),
];

export const createUser = [
  check("UserID", "Username is required").not().isEmpty(),
  check("EmpID", "Employee is required").not().isEmpty(),
  check("EmailID", "Email is required").not().isEmpty(),
  check("LoginName", "LoginName is required").not().isEmpty(),
  check("UserName", "Username is required").not().isEmpty(),
  check("Pass", "Password is required").isLength({ min: 6 }),
  check("UserScope", "USerScope is required").not().isEmpty(),
  check("UserRole", "UserRole is required").not().isEmpty(),
  check("LocCode", "LocCode is required").not().isEmpty(),
  check("DepCode", "DepCode is required").not().isEmpty(),
  check("Manager_UserID", "Manager_UserID is required").not().isEmpty(),
  check("Designation", "Designation is required").not().isEmpty(),
  check("ContactNo", "ContactNo is required").not().isEmpty(),
  check("UserRemarks", "UserRemarks is required").not().isEmpty(),
  check("Org_ID", "Org_ID is required").not().isEmpty(),
  check("FileType", "FileType is required").not().isEmpty(),
  check("FileData", "FileData is required").not().isEmpty(),
  check("ISMfa", "ISMfa is required").not().isEmpty(),
  check("UserType", "UserType is required").not().isEmpty(),
  check("SDRole", "SDRole is required").not().isEmpty(),
];

export const findTicketById = [
  check("Ticketref", "Ticketref is required").not().isEmpty(),
  check("organizationFK", "organizationFK is required").not().isEmpty(),
]


// ** UserID,
//   EmpID,
//   EmailID,
//   LoginName,
//   UserName,
//   Pass,
//   UserScope,
//   UserRole,
//   LocCode,
//   DepCode,
//   Manager_UserID,
//   Designation,
//   ContactNo,
//   UserRemarks,
//   Org_ID,
//   FileType,
//   FileData,
//   ISMfa,
//   UserType,
//   SDRole;
 /*/** */