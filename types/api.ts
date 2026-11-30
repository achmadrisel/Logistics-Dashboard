export type ImportSummary = {
  source: "master" | "form" | "karyawan";
  sheet: string;
  rowsRead: number;
  created: number;
  employmentRecords: number;
  bankAccounts: number;
  matched: number;
  updated: number;
  emergencyContacts: number;
  bankAccountsUpdated: number;
  skippedExisting: number;
  skippedUnmatched: number;
  duplicateInFile: number;
  invalidNik: number;
  warnings: string[];
};

export type Employee = {
  id: string;
  nikKtp: string | null;
  nikKaryawan: string | null;
  fullName: string | null;
  phoneNumber: string | null;
  email: string | null;
  gender: string | null;
  birthPlace: string | null;
  birthDate: string | null;
  religion: string | null;
  maritalStatus: string | null;
  familyCardNumber: string | null;
  ktpAddress: string | null;
  domicileAddress: string | null;
  educationLevel: string | null;
  schoolName: string | null;
  major: string | null;
  hrisId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type EmploymentRecord = {
  id: string;
  employeeId: string;
  companyName: string | null;
  employeeCode: string | null;
  jobTitle: string | null;
  employmentStatus: string | null;
  dateOfJoining: string | null;
  resignationDate: string | null;
  dropPoint: string | null;
  placementCode: string | null;
  kpjNumber: string | null;
  simType: string | null;
  simExpirationDate: string | null;
  uniformSize: string | null;
};

export type BankAccount = {
  id: string;
  employeeId: string;
  bankName: string | null;
  accountNumber: string | null;
  accountHolder: string | null;
  bankBranchDistrict: string | null;
  bankBranchCity: string | null;
};

export type EmergencyContact = {
  id: string;
  employeeId: string;
  contactName: string | null;
  relationship: string | null;
  phoneNumber: string | null;
  fullAddress: string | null;
};

export type EmployeeDetail = {
  employee: Employee;
  employmentRecords: EmploymentRecord[];
  bankAccounts: BankAccount[];
  emergencyContacts: EmergencyContact[];
};
