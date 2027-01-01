import { describe, expect, it } from 'vitest';
import { isImportLine, onlyImportLines } from '../../helpers/importLines';

function row(kind: string, text: string): { kind: string; text: string } {
  return { kind, text };
}

describe('isImportLine', () => {
  it.each([
    "import { a } from './a';",
    "import React from 'react'",
    "export * from './x';",
    "export { a, b } from './x';",
    "const fs = require('fs');",
    "require('dotenv').config()",
    'import os',
    'from os import path',
    'import java.util.List;',
    'import static org.junit.Assert.*;',
    'import "fmt"',
    '#include <stdio.h>',
    '#import "Foo.h"',
    'using System.Linq;',
    'using static System.Math;',
    'using Alias = Foo.Bar;',
    'use App\\Models\\User;',
    'use std::collections::HashMap;',
    'pub use crate::a::{b, c};',
    'extern crate serde;',
    "require_relative 'helper'",
    "@import 'base';",
    '  import Foundation  ',
  ])('recognises %s', (line) => {
    expect(isImportLine(line)).toBe(true);
  });

  it.each([
    'const a = 1;',
    'important()',
    'using (var x = y) {',
    'export const a = 1;',
    'return require;',
    '',
    '// import foo',
  ])('rejects %s', (line) => {
    expect(isImportLine(line)).toBe(false);
  });
});

describe('onlyImportLines', () => {
  it('accepts added and removed import lines', () => {
    expect(
      onlyImportLines([row('delete', "import a from 'a';"), row('add', "import b from 'b';")]),
    ).toBe(true);
  });

  it('ignores blank changed lines and context rows', () => {
    expect(
      onlyImportLines([
        row('context', 'const a = 1;'),
        row('add', "import b from 'b';"),
        row('add', ''),
        row('delete', '   '),
      ]),
    ).toBe(true);
  });

  it('rejects when any changed line is not an import', () => {
    expect(onlyImportLines([row('add', "import b from 'b';"), row('add', 'b();')])).toBe(false);
  });

  it('rejects when nothing but blank lines changed', () => {
    expect(onlyImportLines([row('add', '')])).toBe(false);
    expect(onlyImportLines([])).toBe(false);
  });
});
