export type MasterSyncSummary = {
  fetched: { master: number; site: number };
  companies: number;
  created: number;
  updated: number;
  employmentInserted: number;
  employmentUpdated: number;
  bankInserted: number;
  bankUpdated: number;
  contactsInserted: number;
  contactsUpdated: number;
  invalidNik: number;
  duplicateNik: number;
  nikKaryawanConflicts: number;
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
  companyId: string | null;
  /** Derived from `companies` on read. */
  companyName: string | null;
  employeeCode: string | null;
  jobTitle: string | null;
  employmentStatus: string | null;
  dateOfJoining: string | null;
  resignationDate: string | null;
  /** Derived from `companies.companyCode` on read. */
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

export type CodStatus = "process" | "lost" | "close";

/** Facet key used for COD rows whose drop point has no mapped region. */
export const UNKNOWN_REGION_KEY = "unknown";
export const UNKNOWN_REGION_LABEL = "Tanpa kota";

export type CodRecord = {
  id: string;
  employeeId: string;
  recordDate: string | null;
  nominalCod: string | null;
  paidAmount: string | null;
  remainingAmount: string | null;
  status: CodStatus;
  fileName: string | null;
  /** Snapshot of the case's `Kode DP`; null when the sheet and master had none. */
  dropPointCode: string | null;
};

export type EmployeeDetail = {
  employee: Employee;
  employmentRecords: EmploymentRecord[];
  bankAccounts: BankAccount[];
  emergencyContacts: EmergencyContact[];
  codRecords: CodRecord[];
};

export type CodImportResult = {
  codRecord: CodRecord;
  employee: { id: string; nikKaryawan: string | null; fullName: string | null };
  extracted: {
    totalCase: number;
    paidAmount: number;
    remainingAmount: number;
    documentDate: string;
    dropPoint: string | null;
  };
};

export type CodRecordEmployee = {
  id: string;
  nikKaryawan: string | null;
  nikKtp: string | null;
  fullName: string | null;
  phoneNumber: string | null;
};

export type CodRegionRef = { key: string; label: string };

export type CodRegionFacet = CodRegionRef & { recordCount: number };

export type CodStatusFacet = { key: CodStatus; recordCount: number };

export type CodRegionMetrics = {
  recordCount: number;
  nominalTotal: number;
  paidTotal: number;
  remainingTotal: number;
  statusCounts: Record<CodStatus, number>;
};

export type CodRegionGroup = CodRegionRef & CodRegionMetrics;

export type CodRegionSummary = { groups: CodRegionGroup[]; totals: CodRegionMetrics };

export type CodRecordWithEmployee = CodRecord & {
  employee: CodRecordEmployee;
  region: CodRegionRef | null;
};

export type CodRecordList = {
  records: CodRecordWithEmployee[];
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
  /** Sum of nominal_cod over the filtered rows, in rupiah. */
  nominalTotal: number;
  /** Every region with its row count under the non-region filters, `Tanpa kota` last. */
  regions: CodRegionFacet[];
  /** Every status with its row count under the non-status filters. */
  statuses: CodStatusFacet[];
};

export type CodRecordDetail = {
  codRecord: CodRecord;
  employee: CodRecordEmployee;
  region: CodRegionRef | null;
};

export type CodSummary = {
  remainingTotal: number;
  paidTotal: number;
  lostCount: number;
  processCount: number;
};

export type CodSyncIssue = {
  row: number | null;
  nik: string;
  reason: string;
  severity: "skip" | "warning";
};

export type CodSyncChange = {
  codRecordId: string;
  employeeId: string;
  nik: string;
  before: {
    nominalCod: string | null;
    paidAmount: string | null;
    remainingAmount: string | null;
    status: CodStatus;
  };
  after: {
    nominalCod: string;
    paidAmount: string;
    remainingAmount: string;
    status: CodStatus;
  };
};

export type CodSyncSummary = {
  sheet: string | null;
  year: number | null;
  fetched: number;
  matched: number;
  created: number;
  updated: number;
  unchanged: number;
  skipped: number;
  missingRecords: number;
  ambiguous: number;
  dryRun: boolean;
  durationMs: number;
  changes: CodSyncChange[];
  issues: CodSyncIssue[];
  issuesTruncated: boolean;
};
