/**
 * Header candidates (lowercased) per schema field. `findColumn` resolves each
 * candidate by exact match first, then by prefix.
 */

export const MASTER_EMPLOYEE = {
  nikKtp: ["nik ktp"],
  nikKaryawan: ["nik karyawan"],
  fullName: ["nama"],
  phoneNumber: ["no hp"],
  hrisId: ["hris"],
} as const;

export const MASTER_EMPLOYMENT = {
  employeeCode: ["nik karyawan"],
  jobTitle: ["jabatan"],
  employmentStatus: ["data karyawan aktif"],
  dateOfJoining: ["doj"],
  resignationDate: ["resign"],
  placementCode: ["kode"],
  kpjNumber: ["no kpj bpjs"],
  simType: ["jenis sim"],
  simExpirationDate: ["masa aktif"],
  uniformSize: ["ukuran"],
} as const;

export const MASTER_COMPANY = {
  companyName: ["pt terkait"],
  companyCode: ["dp"],
} as const;

export const MASTER_BANK = {
  bankName: ["bank"],
  accountNumber: ["rekening"],
  accountHolder: ["nama pemilik"],
} as const;

export const FORM_EMPLOYEE = {
  familyCardNumber: ["no kk"],
  birthPlace: ["tempat lahir"],
  birthDate: ["tanggal lahir"],
  ktpAddress: ["alamat sesuai ktp (lengkap)"],
  domicileAddress: ["alamat sesuai domisili (lengkap)"],
  religion: ["agama"],
  educationLevel: ["lulusan"],
  schoolName: ["nama sekolah"],
  major: ["jurusan sekolah (jika tidak ada diisikan umum)"],
  maritalStatus: ["status pernikahan"],
  email: ["email aktif"],
  gender: ["jenis kelamin"],
} as const;

export const FORM_BANK = {
  bankBranchDistrict: ["lokasi pembuatan bank (kecamatan mana?)"],
  bankBranchCity: ["lokasi pembuatan bank (kota/kabupaten mana?)"],
} as const;

export const FORM_CONTACT = {
  contactName: ["nama kontak darurat"],
  relationship: ["hubungan dengan kontak darurat"],
  phoneNumber: ["no telp kontak darurat"],
  fullAddress: ["alamat lengkap kontak darurat"],
} as const;

export const KARYAWAN_EMPLOYEE = {
  gender: ["jenis kelamin"],
  birthPlace: ["tempat kota lahir"],
  birthDate: ["tanggal lahir"],
  religion: ["agama"],
  maritalStatus: ["staus perkawinan"],
  ktpAddress: ["alamat lengkap sesuai ktp"],
  domicileAddress: ["alamat domisili (tempat tinggal)"],
  schoolName: ["nama sekolah terakhir"],
  major: ["jurusan sekolah terakhir"],
  email: ["email aktif"],
} as const;

export const KARYAWAN_CONTACT = {
  contactName: ["nama pemilik kontak darurat"],
  relationship: ["hubungan kontak darurat"],
  phoneNumber: ["no hp (whatsapp aktif) kontak darurat"],
  fullAddress: ["alamat lengkap kontak darurat"],
} as const;

/** `varchar` lengths declared in `db/schema.ts`; `clip` truncates to these. */
export const EMPLOYEE_LIMITS = {
  nikKtp: 16,
  nikKaryawan: 50,
  fullName: 255,
  phoneNumber: 30,
  email: 255,
  gender: 20,
  birthPlace: 100,
  religion: 50,
  maritalStatus: 50,
  familyCardNumber: 30,
  educationLevel: 100,
  schoolName: 255,
  major: 255,
  hrisId: 100,
} as const;

export const EMPLOYMENT_LIMITS = {
  employeeCode: 100,
  jobTitle: 150,
  employmentStatus: 50,
  placementCode: 100,
  kpjNumber: 50,
  simType: 50,
  uniformSize: 20,
} as const;

export const COMPANY_LIMITS = {
  companyName: 255,
  companyCode: 100,
} as const;

export const BANK_LIMITS = {
  bankName: 100,
  accountNumber: 100,
  accountHolder: 255,
  bankBranchDistrict: 150,
  bankBranchCity: 150,
} as const;

export const CONTACT_LIMITS = {
  contactName: 255,
  relationship: 100,
  phoneNumber: 30,
} as const;
