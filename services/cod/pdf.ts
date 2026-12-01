import { execFile } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

import { CodExtractionError } from "./errors";

export const MAX_PAGES = 10;

const execFileAsync = promisify(execFile);

async function run(command: string, args: string[], message = "PDF could not be rendered"): Promise<string> {
  try {
    const { stdout } = await execFileAsync(command, args, { maxBuffer: 1024 * 1024 });
    return stdout;
  } catch (error) {
    const failure = error as NodeJS.ErrnoException & { stderr?: string };
    if (failure.code === "ENOENT") {
      throw new CodExtractionError("pdftoppm and pdfinfo are required; install poppler-utils", 503);
    }
    console.error(`${command} failed:`, failure.stderr ?? failure.message);
    throw new CodExtractionError(message);
  }
}

/**
 * Renders every page of a scanned PDF to a gray PNG at 300 DPI.
 * The scan has no text layer, so the pages are handed to a vision model as images.
 * 150 DPI misread single digits in the COD column (82939 read as 82339); 300 DPI
 * keeps the digits legible after the model downscales each page.
 */
export async function renderPdfPages(buffer: Buffer): Promise<Buffer[]> {
  if (buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw new CodExtractionError("File is not a PDF");
  }

  const dir = await mkdtemp(join(tmpdir(), "cod-pdf-"));
  try {
    const inputPath = join(dir, "input.pdf");
    await writeFile(inputPath, buffer);

    const info = await run("pdfinfo", [inputPath], "PDF is unreadable");
    const pages = Number(/^Pages:\s+(\d+)/m.exec(info)?.[1]);
    if (!Number.isInteger(pages) || pages < 1) {
      throw new CodExtractionError("PDF is unreadable");
    }
    if (pages > MAX_PAGES) {
      throw new CodExtractionError(`PDF has ${pages} pages; maximum is ${MAX_PAGES}`, 422);
    }

    await run("pdftoppm", ["-r", "300", "-gray", "-png", inputPath, join(dir, "page")]);

    const names = (await readdir(dir)).filter((name) => /^page-\d+\.png$/.test(name));
    if (names.length === 0) {
      throw new CodExtractionError("PDF could not be rendered");
    }
    return await Promise.all(
      names
        .map((name) => ({ name, page: Number(name.slice("page-".length, -".png".length)) }))
        .sort((a, b) => a.page - b.page)
        .map((entry) => readFile(join(dir, entry.name))),
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
