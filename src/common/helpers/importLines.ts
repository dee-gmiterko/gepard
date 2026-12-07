const IMPORT_PATTERNS: readonly RegExp[] = [
  /^import\b/,
  /^from\s+\S+\s+import\b/,
  /^export\s+(?:type\s+)?(?:\*|\{[^}]*\})(?:\s+as\s+\w+)?\s+from\b/,
  /^(?:(?:const|let|var)\s+[\w${}\s,:]+=\s*)?(?:await\s+)?require\s*\(/,
  /^require(?:_relative)?\s+['"]/,
  /^#\s*(?:include|import)\b/,
  /^using\s+(?:static\s+)?(?:namespace\s+)?[\w.:\s=]+;$/,
  /^(?:pub(?:\([\w\s:]+\))?\s+)?use\s+[\w\\:{},\s*]+;$/,
  /^extern\s+crate\b/,
  /^@import\b/,
];

export function isImportLine(text: string): boolean {
  const trimmed = text.trim();
  return IMPORT_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export function onlyImportLines(rows: readonly { kind: string; text: string }[]): boolean {
  const changed = rows.filter(
    (r) => (r.kind === 'add' || r.kind === 'delete') && r.text.trim() !== '',
  );
  return changed.length > 0 && changed.every((r) => isImportLine(r.text));
}
