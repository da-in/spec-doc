export class SpecbookError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SpecbookError";
  }
}
