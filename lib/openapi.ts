export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Logistics Dashboard API",
    version: "1.0.0",
  },
  servers: [{ url: "/" }],
  tags: [{ name: "Employees" }],
  paths: {
    "/api/employees/import": {
      post: {
        tags: ["Employees"],
        summary: "Import employees from an XLSX workbook",
        description:
          "Accepts one .xlsx upload. The master workbook creates employees with one employment record and one bank account each; the form and karyawan workbooks only fill still-null columns of employees whose NIK KTP already exists, and only insert an emergency contact when the employee has none.",
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["file"],
                properties: {
                  file: { type: "string", format: "binary" },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Import finished; skipped rows are reported in the counts.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/ImportSummary" } } },
          },
          "400": {
            description: "Missing file, unreadable workbook, or unsupported sheet.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "500": {
            description: "Import failed; the transaction was rolled back.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
        },
      },
    },
    "/api/employees": {
      get: {
        tags: ["Employees"],
        summary: "Look up one employee with all child records",
        parameters: [
          {
            name: "nikKtp",
            in: "query",
            required: false,
            description: "16-digit NIK KTP. Provide exactly one of the two parameters.",
            schema: { type: "string" },
          },
          {
            name: "nikKaryawan",
            in: "query",
            required: false,
            description: "Company employee number. Provide exactly one of the two parameters.",
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Employee and its child rows.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/EmployeeDetail" } } },
          },
          "400": {
            description: "Neither or both parameters were supplied.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "404": {
            description: "No employee matches the identifier.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      Employee: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          nikKtp: { type: "string", nullable: true, maxLength: 16 },
          nikKaryawan: { type: "string", nullable: true, maxLength: 50 },
          fullName: { type: "string", nullable: true, maxLength: 255 },
          phoneNumber: { type: "string", nullable: true, maxLength: 30 },
          email: { type: "string", nullable: true, maxLength: 255 },
          gender: { type: "string", nullable: true, maxLength: 20 },
          birthPlace: { type: "string", nullable: true, maxLength: 100 },
          birthDate: { type: "string", format: "date", nullable: true },
          religion: { type: "string", nullable: true, maxLength: 50 },
          maritalStatus: { type: "string", nullable: true, maxLength: 50 },
          familyCardNumber: { type: "string", nullable: true, maxLength: 30 },
          ktpAddress: { type: "string", nullable: true },
          domicileAddress: { type: "string", nullable: true },
          educationLevel: { type: "string", nullable: true, maxLength: 100 },
          schoolName: { type: "string", nullable: true, maxLength: 255 },
          major: { type: "string", nullable: true, maxLength: 255 },
          hrisId: { type: "string", nullable: true, maxLength: 100 },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      EmploymentRecord: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          employeeId: { type: "string", format: "uuid" },
          companyName: { type: "string", nullable: true, maxLength: 255 },
          employeeCode: { type: "string", nullable: true, maxLength: 100 },
          jobTitle: { type: "string", nullable: true, maxLength: 150 },
          employmentStatus: { type: "string", nullable: true, maxLength: 50 },
          dateOfJoining: { type: "string", format: "date", nullable: true },
          resignationDate: { type: "string", format: "date", nullable: true },
          dropPoint: { type: "string", nullable: true, maxLength: 100 },
          placementCode: { type: "string", nullable: true, maxLength: 100 },
          kpjNumber: { type: "string", nullable: true, maxLength: 50 },
          simType: { type: "string", nullable: true, maxLength: 50 },
          simExpirationDate: { type: "string", format: "date", nullable: true },
          uniformSize: { type: "string", nullable: true, maxLength: 20 },
        },
      },
      BankAccount: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          employeeId: { type: "string", format: "uuid" },
          bankName: { type: "string", nullable: true, maxLength: 100 },
          accountNumber: { type: "string", nullable: true, maxLength: 100 },
          accountHolder: { type: "string", nullable: true, maxLength: 255 },
          bankBranchDistrict: { type: "string", nullable: true, maxLength: 150 },
          bankBranchCity: { type: "string", nullable: true, maxLength: 150 },
        },
      },
      EmergencyContact: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          employeeId: { type: "string", format: "uuid" },
          contactName: { type: "string", nullable: true, maxLength: 255 },
          relationship: { type: "string", nullable: true, maxLength: 100 },
          phoneNumber: { type: "string", nullable: true, maxLength: 30 },
          fullAddress: { type: "string", nullable: true },
        },
      },
      EmployeeDetail: {
        type: "object",
        properties: {
          employee: { $ref: "#/components/schemas/Employee" },
          employmentRecords: { type: "array", items: { $ref: "#/components/schemas/EmploymentRecord" } },
          bankAccounts: { type: "array", items: { $ref: "#/components/schemas/BankAccount" } },
          emergencyContacts: { type: "array", items: { $ref: "#/components/schemas/EmergencyContact" } },
        },
      },
      ImportSummary: {
        type: "object",
        properties: {
          source: { type: "string", enum: ["master", "form", "karyawan"] },
          sheet: { type: "string" },
          rowsRead: { type: "integer" },
          created: { type: "integer" },
          employmentRecords: { type: "integer" },
          bankAccounts: { type: "integer" },
          matched: { type: "integer" },
          updated: { type: "integer" },
          emergencyContacts: { type: "integer" },
          bankAccountsUpdated: { type: "integer" },
          skippedExisting: { type: "integer" },
          skippedUnmatched: { type: "integer" },
          duplicateInFile: { type: "integer" },
          invalidNik: { type: "integer" },
          warnings: { type: "array", items: { type: "string" } },
        },
      },
      Error: {
        type: "object",
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      },
    },
  },
} as const;
