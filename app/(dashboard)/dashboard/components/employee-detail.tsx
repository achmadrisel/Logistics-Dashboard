import { Fragment } from "react";
import Link from "next/link";

import type {
  BankAccount,
  CodRecord,
  EmergencyContact,
  EmployeeDetail,
  EmploymentRecord,
} from "@/types/api";

import { formatDate, formatRupiah, formatTimestamp } from "@/utils/format";
import { Card } from "@/components/ui/card";

type Entry = readonly [label: string, value: string | null];

function identityEntries(detail: EmployeeDetail): Entry[] {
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

function employmentEntries(record: EmploymentRecord): Entry[] {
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

function bankEntries(account: BankAccount): Entry[] {
  return [
    ["Bank", account.bankName],
    ["No. rekening", account.accountNumber],
    ["Nama pemilik", account.accountHolder],
    ["Kecamatan", account.bankBranchDistrict],
    ["Kota/kabupaten", account.bankBranchCity],
  ];
}

function contactEntries(contact: EmergencyContact): Entry[] {
  return [
    ["Nama", contact.contactName],
    ["Hubungan", contact.relationship],
    ["No. telepon", contact.phoneNumber],
    ["Alamat", contact.fullAddress],
  ];
}

function codEntries(record: CodRecord): Entry[] {
  return [
    ["Tanggal", formatDate(record.recordDate)],
    ["Nominal COD", formatRupiah(record.nominalCod)],
    ["Dibayar", formatRupiah(record.paidAmount)],
    ["Sisa tagihan", formatRupiah(record.remainingAmount)],
    ["Status", record.status],
  ];
}

function ValueList({ entries }: { entries: Entry[] }) {
  return (
    <dl className="grid grid-cols-[minmax(110px,160px)_1fr] gap-x-4 gap-y-1.5 text-sm leading-relaxed sm:grid-cols-[minmax(140px,200px)_1fr]">
      {entries.map(([label, value]) => (
        <Fragment key={label}>
          <dt className="text-muted-foreground break-words">{label}</dt>
          <dd className="break-words">{value === null || value === "" ? "—" : value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

function GroupedList<T>({
  items,
  prefix,
  toEntries,
}: {
  items: T[];
  prefix: string;
  toEntries: (item: T) => Entry[];
}) {
  const showPrefix = items.length > 1;
  return (
    <>
      {items.map((item, index) => (
        <div key={index} className="flex flex-col gap-2">
          {showPrefix ? <p className="text-sm font-semibold">{`${prefix} ${index + 1}`}</p> : null}
          <ValueList entries={toEntries(item)} />
        </div>
      ))}
    </>
  );
}

export function EmployeeDetailCard({ detail, title }: { detail: EmployeeDetail; title?: string }) {
  const { employmentRecords, bankAccounts, emergencyContacts, codRecords } = detail;

  return (
    <Card className="mt-4 gap-5 p-5">
      <h3 className="font-heading text-lg leading-snug font-semibold">
        {title ?? detail.employee.fullName ?? "Karyawan tanpa nama"}
      </h3>

      <section className="flex flex-col gap-2.5">
        <h4 className="text-sm font-semibold">Identitas</h4>
        <ValueList entries={identityEntries(detail)} />
      </section>

      <section className="flex flex-col gap-2.5">
        <h4 className="text-sm font-semibold">Kepegawaian</h4>
        {employmentRecords.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada data kepegawaian.</p>
        ) : (
          <GroupedList items={employmentRecords} prefix="Data kepegawaian" toEntries={employmentEntries} />
        )}
      </section>

      <section className="flex flex-col gap-2.5">
        <h4 className="text-sm font-semibold">Rekening bank</h4>
        {bankAccounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada data rekening bank.</p>
        ) : (
          <GroupedList items={bankAccounts} prefix="Rekening" toEntries={bankEntries} />
        )}
      </section>

      <section className="flex flex-col gap-2.5">
        <h4 className="text-sm font-semibold">Kontak darurat</h4>
        {emergencyContacts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada data kontak darurat.</p>
        ) : (
          <GroupedList items={emergencyContacts} prefix="Kontak" toEntries={contactEntries} />
        )}
      </section>

      <section className="flex flex-col gap-2.5">
        <h4 className="text-sm font-semibold">Catatan COD</h4>
        {codRecords.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada catatan COD.</p>
        ) : (
          codRecords.map((record) => (
            <div key={record.id} className="flex flex-col gap-2">
              <ValueList entries={codEntries(record)} />
              <Link className="text-sm underline underline-offset-4" href={`/cod-records/${record.id}`}>
                Lihat catatan COD
              </Link>
            </div>
          ))
        )}
      </section>
    </Card>
  );
}
