import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { CodExtractionError } from "./errors";

export const COD_PDF_DIR = join(process.cwd(), "public", "cod");

export async function saveCodPdf(buffer: Buffer): Promise<string> {
  const fileName = `${randomUUID()}.pdf`;
  try {
    await mkdir(COD_PDF_DIR, { recursive: true });
    await writeFile(join(COD_PDF_DIR, fileName), buffer);
    return fileName;
  } catch (error) {
    console.error("COD PDF could not be saved:", error);
    throw new CodExtractionError("PDF could not be saved", 500);
  }
}

export async function removeCodPdf(fileName: string): Promise<void> {
  try {
    await rm(join(COD_PDF_DIR, fileName), { force: true });
  } catch (error) {
    console.error(`COD PDF ${fileName} could not be removed:`, error);
  }
}
