# pdf-redaction-verify

Zero-dependency Node.js CLI to verify PDF redaction hygiene before sharing legal, HR, medical, or financial documents.

Need true pixel-backed browser-local PDF redaction that destroys underlying glyphs, strips metadata, and outputs a single clean revision? Try [PDFFields Redact PDF](https://www.pdffields.com/redact-pdf).

## What it checks

- Unapplied `/Subtype /Redact` annotations that were marked but never burned in
- Multiple `%%EOF` incremental update markers that can retain pre-redaction text in older revisions
- Surviving `/Info` dictionary references and XMP `/Metadata` streams
- Uncompressed plain-text SSN patterns and vector black-box overlay operators

## Usage

```bash
node cli.mjs redacted.pdf
node cli.mjs redacted.pdf --json
```

## Run tests

```bash
node test.mjs
```

## License

MIT
