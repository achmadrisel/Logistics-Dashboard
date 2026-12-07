export class CodExtractionError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "CodExtractionError";
  }
}

export class CodSyncError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "CodSyncError";
  }
}

export class CodSyncBusyError extends CodSyncError {
  constructor() {
    super("Sinkronisasi COD sedang berjalan. Coba lagi sebentar.", 409);
    this.name = "CodSyncBusyError";
  }
}
