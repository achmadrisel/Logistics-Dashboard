import Link from "next/link";

import type {
  BankAccount,
  CodRecord,
  EmergencyContact,
  EmployeeDetail,
  EmploymentRecord,
} from "@/types/api";

import { StatusLabel } from "@/components/status-label";
import { ValueList, type ValueEntry } from "@/components/value-list";
import { formatDate, formatRupiah, formatTimestamp } from "@/utils/format";

function identityEntries(detail: EmployeeDetail): ValueEntry[] {
  const { employee } = detail;
  return [
    ["Nama lengkap", employee.fullName],
    ["NIK KTP", employee.nikKtp],
    ["NIK Karyawan", employee.nikKaryawan],
    ["No. HP", employee.phoneNumber],
    ["Email", employee.email],
    ["Jenis kelamin", employee.gender],
    ["Tempat lahir", employee.birthPlace],
    ["Tanggal lahir", formatDate(employee.birthDate)],
    ["Agama", employee.religion],
    ["Status pernikahan", employee.maritalStatus],
    ["No. KK", employee.familyCardNumber],
    ["Alamat KTP", employee.ktpAddress],
    ["Alamat domisili", employee.domicileAddress],
    ["Pendidikan", employee.educationLevel],
    ["Nama sekolah", employee.schoolName],
    ["Jurusan", employee.major],
    ["HRIS ID", employee.hrisId],
    ["Dibuat", formatTimestamp(employee.createdAt)],
    ["Diperbarui", formatTimestamp(employee.updatedAt)],
  ];
}

function employmentEntries(record: EmploymentRecord): ValueEntry[] {
  return [
    ["PT", record.companyName],
    ["Kode karyawan", record.employeeCode],
    ["Jabatan", record.jobTitle],
    ["Status", record.employmentStatus],
    ["Tanggal masuk", formatDate(record.dateOfJoining)],
    ["Tanggal resign", formatDate(record.resignationDate)],
    ["Drop point", record.dropPoint],
    ["Kode penempatan", record.placementCode],
    ["No. KPJ BPJS", record.kpjNumber],
    ["Jenis SIM", record.simType],
    ["Masa aktif SIM", formatDate(record.simExpirationDate)],
    ["Ukuran seragam", record.uniformSize],
  ];
}

function bankEntries(account: BankAccount): ValueEntry[] {
  return [
    ["Bank", account.bankName],
    ["No. rekening", account.accountNumber],
    ["Nama pemilik", account.accountHolder],
    ["Kecamatan", account.bankBranchDistrict],
    ["Kota/kabupaten", account.bankBranchCity],
  ];
}

function contactEntries(contact: EmergencyContact): ValueEntry[] {
  return [
    ["Nama", contact.contactName],
    ["Hubungan", contact.relationship],
    ["No. telepon", contact.phoneNumber],
    ["Alamat", contact.fullAddress],
  ];
}

function GroupedList<T>({
  items,
  prefix,
  toEntries,
}: {
  items: T[];
  prefix: string;
  toEntries: (item: T) => ValueEntry[];
}) {
  const showPrefix = items.length > 1;
  return (
    <div className="flex flex-col gap-4">
      {items.map((item, index) => (
        <div key={index} className="flex flex-col gap-2">
          {showPrefix ? (
            <p className="text-xs font-semibold text-gray-700">{`${prefix} ${index + 1}`}</p>
          ) : null}
          <ValueList entries={toEntries(item)} />
        </div>
      ))}
    </div>
  );
}

function CodRow({ record }: { record: CodRecord }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-gray-100 px-3.5 py-2.5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">
        <span className="text-gray-700">{formatDate(record.recordDate) ?? "—"}</span>
        <span className="text-gray-500">
          COD <span className="font-semibold text-gray-900 tabular-nums">{formatRupiah(record.nominalCod)}</span>
        </span>
        <span className="text-gray-500">
          Sisa <span className="font-semibold text-danger tabular-nums">{formatRupiah(record.remainingAmount)}</span>
        </span>
        <StatusLabel status={record.status} />
      </div>
      <Link
        href={`/cod-records/${record.id}`}
        className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
      >
        Lihat catatan
      </Link>
    </li>
  );
}

const BLOCK_TITLE = "text-xs font-semibold tracking-[0.08em] text-gray-500 uppercase";

export function EmployeeDetailCard({ detail, title }: { detail: EmployeeDetail; title?: string }) {
  const { employmentRecords, bankAccounts, emergencyContacts, codRecords } = detail;

  return (
    <article className="card-quiet mt-4 flex flex-col gap-6 p-5">
      <h2 className="border-b border-gray-100 pb-3 text-xl leading-[1.3] font-semibold text-gray-900">
        {title ?? detail.employee.fullName ?? "Karyawan tanpa nama"}
      </h2>

      <section className="flex flex-col gap-2.5">
        <h3 className={BLOCK_TITLE}>Identitas</h3>
        <ValueList entries={identityEntries(detail)} />
      </section>

      <section className="flex flex-col gap-2.5">
        <h3 className={BLOCK_TITLE}>Kepegawaian</h3>
        {employmentRecords.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">Belum ada data kepegawaian.</p>
        ) : (
          <GroupedList items={employmentRecords} prefix="Data kepegawaian" toEntries={employmentEntries} />
        )}
      </section>

      <section className="flex flex-col gap-2.5">
        <h3 className={BLOCK_TITLE}>Rekening bank</h3>
        {bankAccounts.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">Belum ada data rekening bank.</p>
        ) : (
          <GroupedList items={bankAccounts} prefix="Rekening" toEntries={bankEntries} />
        )}
      </section>

      <section className="flex flex-col gap-2.5">
        <h3 className={BLOCK_TITLE}>Kontak darurat</h3>
        {emergencyContacts.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">Belum ada data kontak darurat.</p>
        ) : (
          <GroupedList items={emergencyContacts} prefix="Kontak" toEntries={contactEntries} />
        )}
      </section>

      <section className="flex flex-col gap-2.5">
        <h3 className={BLOCK_TITLE}>Catatan COD</h3>
        {codRecords.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">Belum ada catatan COD.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {codRecords.map((record) => (
              <CodRow key={record.id} record={record} />
            ))}
          </ul>
        )}
      </section>
    </article>
  );
}
