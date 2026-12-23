import assert from "node:assert/strict";
import { verifyPdfRedactionHygiene } from "./cli.mjs";

const cleanPdf = Buffer.from("%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n", "latin1");
const r1 = verifyPdfRedactionHygiene(cleanPdf);
assert.equal(r1.ok, true);
assert.equal(r1.eofCount, 1);

const riskyPdf = Buffer.from(
  "%PDF-1.7\n1 0 obj << /Subtype /Redact >> endobj\n2 0 obj << /Type /Metadata >> endobj\n" +
  "trailer << /Root 1 0 R /Info 3 0 R >>\n%%EOF\n(123-45-6789)\n%%EOF\n",
  "latin1"
);
const r2 = verifyPdfRedactionHygiene(riskyPdf);
assert.equal(r2.ok, false);
assert.equal(r2.eofCount, 2);
assert.equal(r2.unappliedRedactAnnots, 1);
assert.equal(r2.ssnMatches, 1);
assert.equal(r2.hasInfoDict, true);
assert.equal(r2.hasXmpMetadata, true);

const notPdf = Buffer.from("<html>not a pdf</html>", "latin1");
const r3 = verifyPdfRedactionHygiene(notPdf);
assert.equal(r3.ok, false);
assert.equal(r3.validHeader, false);

console.log("pdf-redaction-verify tests: 3/3 passed");
