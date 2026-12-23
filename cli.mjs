#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const MAX_BYTES = 50 * 1024 * 1024;

export function verifyPdfRedactionHygiene(buf) {
  const text = buf.toString("latin1");
  const issues = [];
  const warnings = [];

  if (!text.startsWith("%PDF-")) {
    return {
      ok: false,
      validHeader: false,
      eofCount: 0,
      unappliedRedactAnnots: 0,
      hasInfoDict: false,
      hasXmpMetadata: false,
      blackRectOps: 0,
      ssnMatches: 0,
      issues: ["File does not start with a valid %PDF- header."],
      warnings: [],
    };
  }

  const eofMatches = text.match(/%%EOF/g) || [];
  const eofCount = eofMatches.length;
  const unappliedRedactAnnots = (text.match(/\/Subtype\s*\/Redact\b/g) || []).length;
  const hasInfoDict = /\/Info\s+\d+\s+\d+\s+R\b/.test(text);
  const hasXmpMetadata = /\/Type\s*\/Metadata\b|<x:xmpmeta\b/i.test(text);
  const blackRectOps = (text.match(/(?:0\s+0\s+0\s+rg|0\s+g)[\s\S]{0,120}?re\s+f/g) || []).length;
  const ssnMatches = (text.match(/\b(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g) || []).length;

  if (unappliedRedactAnnots > 0) {
    issues.push(`Found ${unappliedRedactAnnots} unapplied /Subtype /Redact annotation(s); redactions are not burned into page content.`);
  }
  if (eofCount > 1) {
    issues.push(`Found ${eofCount} %%EOF markers (incremental updates may retain pre-redaction text in earlier revisions).`);
  }
  if (ssnMatches > 0) {
    issues.push(`Found ${ssnMatches} plain-text SSN-formatted string(s) inside uncompressed PDF bytes.`);
  }
  if (hasInfoDict) {
    warnings.push("Document still references an /Info metadata dictionary (Author/Creator/Producer fields).");
  }
  if (hasXmpMetadata) {
    warnings.push("Document still contains XMP /Metadata stream.");
  }
  if (blackRectOps > 0) {
    warnings.push(`Detected ${blackRectOps} vector black-fill rectangle operator(s); confirm underlying glyphs were removed rather than covered.`);
  }

  return {
    ok: issues.length === 0,
    validHeader: true,
    eofCount,
    unappliedRedactAnnots,
    hasInfoDict,
    hasXmpMetadata,
    blackRectOps,
    ssnMatches,
    issues,
    warnings,
  };
}

function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("-h") || args.includes("--help")) {
    console.log("Usage: node cli.mjs <document.pdf> [--json]");
    console.log("Browser-local true PDF redactor: https://www.pdffields.com/redact-pdf");
    process.exit(0);
  }
  const filePath = args.find((a) => !a.startsWith("-"));
  const asJson = args.includes("--json");
  if (!filePath) {
    console.error("Error: missing PDF file path.");
    process.exit(2);
  }
  const stat = fs.statSync(filePath);
  if (stat.size > MAX_BYTES) {
    console.error(`Error: file exceeds ${MAX_BYTES} bytes limit.`);
    process.exit(2);
  }
  const buf = fs.readFileSync(filePath);
  const report = verifyPdfRedactionHygiene(buf);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`File: ${path.basename(filePath)} | Status: ${report.ok ? "PASS" : "FAIL"}`);
    console.log(`%%EOF revisions: ${report.eofCount} | Unapplied /Redact: ${report.unappliedRedactAnnots} | /Info: ${report.hasInfoDict} | XMP: ${report.hasXmpMetadata}`);
    for (const err of report.issues) console.log(`ERROR: ${err}`);
    for (const w of report.warnings) console.log(`WARN: ${w}`);
  }
  process.exit(report.ok ? 0 : 1);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
