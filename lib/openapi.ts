export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Logistics Dashboard API",
    version: "1.0.0",
  },
  servers: [{ url: "/" }],
  tags: [{ name: "Employees" }, { name: "COD" }],
  paths: {
    "/api/employees/sync": {
      post: {
        tags: ["Employees"],
        summary: "Synchronize employees from the master API",
        description:
          "Fetches the master employee/site snapshot from EMPLOYEE_SYNC_URL and upserts companies by kodeDp and employees by NIK KTP. Fields owned by the API (name, NIK Karyawan, phone, KTP address, employment data, bank account, emergency contact phone/relationship) are overwritten, including with null. Rows absent from the payload are left untouched and nothing is deleted; columns the API does not expose are preserved.",
        responses: {
          "200": {
            description: "Sync finished; counts and warnings are returned in the summary.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { ok: { type: "boolean" }, summary: { $ref: "#/components/schemas/MasterSyncSummary" } },
                },
              },
            },
          },
          "502": {
            description: "The master API failed, timed out, or returned an invalid payload; nothing was written.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "503": {
            description: "EMPLOYEE_SYNC_URL is unset or invalid.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "504": {
            description: "The master API request timed out.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "500": {
            description: "Sync failed; the transaction was rolled back.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
        },
      },
    },
    "/api/cod-records": {
      get: {
        tags: ["COD"],
        summary: "List COD records with their employee",
        parameters: [
          {
            name: "q",
            in: "query",
            required: false,
            description: "Case-insensitive substring matched against full name, NIK Karyawan, and NIK KTP.",
            schema: { type: "string" },
          },
          {
            name: "status",
            in: "query",
            required: false,
            description: "Exact status match: process, lost, or close. Omit to include every status.",
            schema: { type: "string" },
          },
          {
            name: "region",
            in: "query",
            required: false,
            description:
              'Region slug (for example "kota-surabaya"), "unknown" for rows without a mapped region, or omit for all.',
            schema: { type: "string" },
          },
          {
            name: "page",
            in: "query",
            required: false,
            description: "1-based page number. Page size is fixed at 25.",
            schema: { type: "integer", minimum: 1, default: 1 },
          },
        ],
        responses: {
          "200": {
            description:
              "One page of COD records, the filtered totals, and the region facets with their record counts.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/CodRecordList" } } },
          },
          "400": {
            description: "Unknown region slug.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
        },
      },
      post: {
        tags: ["COD"],
        summary: "Extract one COD case from a scanned BERITA ACARA PDF",
        description:
          'Accepts one scanned .pdf (max 10 pages). Pages are rendered at 300 DPI and read by the configured vision model. Inserts exactly one cod_records row from the case checklist: nominal_cod is row "Jumlah Kasus", paid_amount is row "Bayar", remaining_amount is row "Kekurangan Case", and status is derived (close when remaining_amount is 0, process otherwise). Bayar plus Kekurangan Case must equal Jumlah Kasus; a mismatch triggers one corrective re-read before the request is rejected. record_date is the incident date printed in the BA. The employee is resolved by the NIK Karyawan printed in the document, never by NIK KTP. The PDF is also saved to public/cod/<uuid>.pdf and the record is POSTed to COD_SCRIPT_URL before the row is inserted; a rejected script POST returns 502 and leaves no row and no file.',
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["file"],
                properties: {
                  file: { type: "string", format: "binary" },
                  nikKaryawan: {
                    type: "string",
                    description:
                      "Optional fallback employee number used only when the PDF NIK Karyawan matches no employee.",
                  },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description:
              "One cod_records row was inserted for the employee named in the PDF, its PDF saved, and the record accepted by the script endpoint.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/CodImportResult" } } },
          },
          "400": {
            description: "Missing file, not a PDF, unreadable PDF, or PDF could not be rendered.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "409": {
            description: "A COD record for this employee, date and nominal already exists.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "413": {
            description: "PDF is larger than 20 MB.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "422": {
            description:
              "PDF exceeds the 10-page limit, NIK Karyawan could not be read or matched, or the waybill rows do not sum to the printed total.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "502": {
            description:
              "The vision model call failed or returned unusable output, or COD_SCRIPT_URL rejected/failed the record POST.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "503": {
            description:
              "COD_VISION_* environment variables are unset, poppler-utils is missing, or COD_SCRIPT_URL/COD_SCRIPT_API_KEY is unset.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "504": {
            description: "The vision model call or the script POST timed out.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
        },
      },
    },
    "/api/cod-records/summary": {
      get: {
        tags: ["COD"],
        summary: "Summarize COD records per Kota/Kabupaten",
        parameters: [
          {
            name: "q",
            in: "query",
            required: false,
            description: "Case-insensitive substring matched against full name, NIK Karyawan, and NIK KTP.",
            schema: { type: "string" },
          },
          {
            name: "status",
            in: "query",
            required: false,
            description: "Exact status match: process, lost, or close. Omit to include every status.",
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description:
              "Per-region metrics for the filtered rows plus the same metrics across every filtered row. Rows whose drop point has no mapped region are grouped under key \"unknown\".",
            content: { "application/json": { schema: { $ref: "#/components/schemas/CodRegionSummary" } } },
          },
        },
      },
    },
    "/api/cod-records/sync": {
      post: {
        tags: ["COD"],
        summary: "Sync COD records from the Apps Script sheet",
        description:
          "Fetches the current sheet (or ?year=YYYY), matches rows to employees by NIK Karyawan then NIK KTP, and updates nominal_cod, paid_amount, remaining_amount, and status on each employee's latest record in the sheet year; when no record exists for that year it creates one with record_date taken from the row's tanggal (falling back to the first day of the sheet month, then 1 January when only the year is known); on existing records the date is overwritten from tanggal when it is present and inside the sheet year. ?dryRun=1 computes the changes without writing.",
        parameters: [
          {
            name: "year",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 2000, maximum: 2100 },
          },
          {
            name: "dryRun",
            in: "query",
            required: false,
            schema: { type: "string", enum: ["1"] },
          },
        ],
        responses: {
          "200": {
            description: "Sync finished; counts, changed rows, and skipped-row issues.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean" },
                    summary: { $ref: "#/components/schemas/CodSyncSummary" },
                  },
                  required: ["ok", "summary"],
                },
              },
            },
          },
          "400": {
            description: "The year parameter is not an integer between 2000 and 2100.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "409": {
            description: "Another COD sync is already running.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "502": {
            description: "The Apps Script GET failed or returned an unusable payload.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "503": {
            description: "COD_SCRIPT_URL or COD_SCRIPT_API_KEY is unset.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "504": {
            description: "The Apps Script GET timed out.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
        },
      },
    },
    "/api/cod-records/{id}": {
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      get: {
        tags: ["COD"],
        summary: "Read one COD record with its employee",
        responses: {
          "200": {
            description: "The COD record and its employee.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/CodRecordDetail" } } },
          },
          "404": {
            description: "No COD record matches the id.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
        },
      },
      patch: {
        tags: ["COD"],
        summary: "Update what is still owed on one COD record",
        description:
          "Sets remaining_amount and the optional process/lost status: close when remaining_amount is 0, otherwise the requested status (process by default).",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/CodUpdateRequest" } },
          },
        },
        responses: {
          "200": {
            description: "The updated COD record.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { codRecord: { $ref: "#/components/schemas/CodRecord" } },
                  required: ["codRecord"],
                },
              },
            },
          },
          "400": {
            description:
              "Body is not JSON, lacks remainingAmount, remainingAmount is out of range, or status is not process or lost.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
          },
          "404": {
            description: "No COD record matches the id.",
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
          companyId: { type: "string", format: "uuid", nullable: true },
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
          codRecords: { type: "array", items: { $ref: "#/components/schemas/CodRecord" } },
        },
      },
      CodRecord: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          employeeId: { type: "string", format: "uuid" },
          recordDate: { type: "string", format: "date", nullable: true },
          nominalCod: { type: "string", nullable: true },
          paidAmount: { type: "string", nullable: true },
          remainingAmount: { type: "string", nullable: true },
          status: { type: "string", enum: ["process", "lost", "close"] },
          fileName: {
            type: "string",
            nullable: true,
            description: "Stored PDF file name under public/cod; null for rows without a saved PDF.",
          },
          dropPointCode: { type: "string", nullable: true, maxLength: 50 },
        },
      },
      CodRecordEmployee: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          nikKaryawan: { type: "string", nullable: true, maxLength: 50 },
          nikKtp: { type: "string", nullable: true, maxLength: 16 },
          fullName: { type: "string", nullable: true, maxLength: 255 },
          phoneNumber: { type: "string", nullable: true, maxLength: 30 },
        },
        required: ["id"],
      },
      CodRecordWithEmployee: {
        allOf: [
          { $ref: "#/components/schemas/CodRecord" },
          {
            type: "object",
            properties: {
              employee: { $ref: "#/components/schemas/CodRecordEmployee" },
              region: { type: "object", nullable: true, allOf: [{ $ref: "#/components/schemas/CodRegionRef" }] },
            },
            required: ["employee", "region"],
          },
        ],
      },
      CodRecordList: {
        type: "object",
        properties: {
          records: { type: "array", items: { $ref: "#/components/schemas/CodRecordWithEmployee" } },
          page: { type: "integer" },
          pageSize: { type: "integer" },
          total: { type: "integer" },
          pageCount: { type: "integer" },
          nominalTotal: { type: "number", description: "Sum of nominal_cod over the filtered rows." },
          regions: {
            type: "array",
            items: { $ref: "#/components/schemas/CodRegionFacet" },
            description:
              "Every region with its record count under the non-region filters; the Tanpa kota bucket comes last.",
          },
          statuses: {
            type: "array",
            items: { $ref: "#/components/schemas/CodStatusFacet" },
            description: "Every status with its record count under the non-status filters.",
          },
        },
        required: [
          "records",
          "page",
          "pageSize",
          "total",
          "pageCount",
          "nominalTotal",
          "regions",
          "statuses",
        ],
      },
      CodRecordDetail: {
        type: "object",
        properties: {
          codRecord: { $ref: "#/components/schemas/CodRecord" },
          employee: { $ref: "#/components/schemas/CodRecordEmployee" },
          region: { type: "object", nullable: true, allOf: [{ $ref: "#/components/schemas/CodRegionRef" }] },
        },
        required: ["codRecord", "employee", "region"],
      },
      CodRegionRef: {
        type: "object",
        description:
          'Region of the record drop point. key is the region slug, or "unknown" for rows without a mapped region.',
        properties: {
          key: { type: "string" },
          label: { type: "string" },
        },
        required: ["key", "label"],
      },
      CodRegionFacet: {
        allOf: [
          { $ref: "#/components/schemas/CodRegionRef" },
          {
            type: "object",
            properties: { recordCount: { type: "integer" } },
            required: ["recordCount"],
          },
        ],
      },
      CodStatusFacet: {
        type: "object",
        properties: {
          key: { type: "string", enum: ["process", "lost", "close"] },
          recordCount: { type: "integer" },
        },
        required: ["key", "recordCount"],
      },
      CodRegionMetrics: {
        type: "object",
        properties: {
          recordCount: { type: "integer" },
          nominalTotal: { type: "number" },
          paidTotal: { type: "number" },
          remainingTotal: { type: "number" },
          statusCounts: {
            type: "object",
            properties: {
              process: { type: "integer" },
              lost: { type: "integer" },
              close: { type: "integer" },
            },
            required: ["process", "lost", "close"],
          },
        },
        required: ["recordCount", "nominalTotal", "paidTotal", "remainingTotal", "statusCounts"],
      },
      CodRegionGroup: {
        allOf: [
          { $ref: "#/components/schemas/CodRegionRef" },
          { $ref: "#/components/schemas/CodRegionMetrics" },
        ],
      },
      CodRegionSummary: {
        type: "object",
        properties: {
          groups: { type: "array", items: { $ref: "#/components/schemas/CodRegionGroup" } },
          totals: { $ref: "#/components/schemas/CodRegionMetrics" },
        },
        required: ["groups", "totals"],
      },
      CodSyncSummary: {
        type: "object",
        properties: {
          sheet: { type: "string", nullable: true },
          year: { type: "integer", nullable: true },
          fetched: { type: "integer" },
          matched: { type: "integer" },
          created: { type: "integer" },
          updated: { type: "integer" },
          unchanged: { type: "integer" },
          skipped: { type: "integer" },
          missingRecords: { type: "integer" },
          ambiguous: { type: "integer" },
          dryRun: { type: "boolean" },
          durationMs: { type: "integer" },
          changes: {
            type: "array",
            items: { type: "object", additionalProperties: true },
          },
          issues: {
            type: "array",
            items: { type: "object", additionalProperties: true },
          },
          issuesTruncated: { type: "boolean" },
        },
        required: [
          "sheet",
          "year",
          "fetched",
          "matched",
          "updated",
          "unchanged",
          "skipped",
          "missingRecords",
          "ambiguous",
          "dryRun",
          "durationMs",
          "changes",
          "issues",
          "issuesTruncated",
        ],
      },
      CodUpdateRequest: {
        type: "object",
        properties: {
          remainingAmount: {
            type: "integer",
            minimum: 0,
            maximum: 1000000000,
            description:
              "Rupiah still owed. The server derives status from it: close when 0, process otherwise.",
          },
          status: {
            type: "string",
            enum: ["process", "lost"],
            description:
              "Optional non-zero status. Ignored when remainingAmount is 0, which always derives close.",
          },
        },
        required: ["remainingAmount"],
        additionalProperties: false,
      },
      CodImportResult: {
        type: "object",
        properties: {
          codRecord: { $ref: "#/components/schemas/CodRecord" },
          employee: {
            type: "object",
            properties: {
              id: { type: "string", format: "uuid" },
              nikKaryawan: { type: "string", nullable: true, maxLength: 50 },
              fullName: { type: "string", nullable: true, maxLength: 255 },
            },
          },
          extracted: {
            type: "object",
            properties: {
              totalCase: { type: "integer" },
              paidAmount: { type: "integer" },
              remainingAmount: { type: "integer" },
              documentDate: { type: "string", format: "date" },
              dropPoint: { type: "string", nullable: true },
            },
          },
        },
      },
      MasterSyncSummary: {
        type: "object",
        properties: {
          fetched: {
            type: "object",
            properties: { master: { type: "integer" }, site: { type: "integer" } },
          },
          companies: { type: "integer" },
          created: { type: "integer" },
          updated: { type: "integer" },
          employmentInserted: { type: "integer" },
          employmentUpdated: { type: "integer" },
          bankInserted: { type: "integer" },
          bankUpdated: { type: "integer" },
          contactsInserted: { type: "integer" },
          contactsUpdated: { type: "integer" },
          invalidNik: { type: "integer" },
          duplicateNik: { type: "integer" },
          nikKaryawanConflicts: { type: "integer" },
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
