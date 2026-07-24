declare module "pdf-parse/lib/pdf-parse" {
  interface PdfParseResult {
    numpages: number;
    numrender: number;
    info: Record<string, unknown>;
    metadata: Record<string, unknown>;
    text: string;
    version: string;
  }

  function pdfParse(
    dataBuffer: Buffer,
    options?: { max?: number }
  ): Promise<PdfParseResult>;

  export default pdfParse;
}

declare module "pdf-parse" {
  export { default } from "pdf-parse/lib/pdf-parse";
}
