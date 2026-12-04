import { describe, expect, it } from 'vitest';
import { hunksBetween, NO_NEWLINE } from '../src/diff/hunks-between';
import { lineEdits } from '../src/diff/line-edits';
import { unifiedDiff } from '../src/diff/unified-diff';

const numbered = (count: number): string[] => Array.from({ length: count }, (_, index) => `line ${index + 1}\n`);

describe('the line edits between two texts', () => {
  it('hold every line of both texts and no change when they are the same', () => {
    const text = 'one\ntwo\nthree\n';

    expect(lineEdits(text, text).map(({ kind }) => kind)).toEqual([' ', ' ', ' ']);
    expect(lineEdits('', '')).toEqual([]);
    expect(hunksBetween(text, text)).toEqual([]);
  });

  it('are the fewest: a line added, a line taken out, a line changed in the middle', () => {
    expect(lineEdits('a\nc\n', 'a\nb\nc\n')).toEqual([
      { kind: ' ', line: 'a\n' },
      { kind: '+', line: 'b\n' },
      { kind: ' ', line: 'c\n' },
    ]);

    expect(lineEdits('a\nb\nc\n', 'a\nc\n').map(({ kind, line }) => `${kind}${line}`)).toEqual([
      ' a\n',
      '-b\n',
      ' c\n',
    ]);

    expect(lineEdits('a\nb\nc\n', 'a\nB\nc\n').map(({ kind, line }) => `${kind}${line}`)).toEqual([
      ' a\n',
      '-b\n',
      '+B\n',
      ' c\n',
    ]);

    // The classic of the paper: ABCABBA to CBABAC takes five edits.
    const edits = lineEdits('A\nB\nC\nA\nB\nB\nA\n', 'C\nB\nA\nB\nA\nC\n');

    expect(edits.filter(({ kind }) => kind !== ' ')).toHaveLength(5);
  });

  it('give both texts back, whatever they are', () => {
    const cases: [string, string][] = [
      ['', 'a\nb\n'],
      ['a\nb\n', ''],
      ['a\nb\nc\nd\ne\n', 'e\nd\nc\nb\na\n'],
      ['x\na\nb\nc\ny\n', 'a\nb\nq\nc\n'],
      ['a\n\n\nb\n', '\na\nb\n\n'],
      ['a\nb', 'a\nb\n'],
      ['a\r\nb\r\n', 'a\nb\n'],
      [numbered(300).join(''), numbered(300).reverse().join('')],
    ];

    for (const [before, after] of cases) {
      expect(rebuilt(before, after)).toEqual({ before, after });
    }
  });

  it('leave a line end as it is: a CRLF line differs from the same line with LF, and keeps its CR in the diff', () => {
    expect(lineEdits('a\r\nb\r\n', 'a\r\nb\n').map(({ kind, line }) => `${kind}${line}`)).toEqual([
      ' a\r\n',
      '-b\r\n',
      '+b\n',
    ]);

    expect(hunksBetween('a\r\n', 'b\r\n')[0]?.lines).toEqual(['-a\r', '+b\r']);
  });

  it('stay fast on a large file, for a small change as for two texts with nothing in common', () => {
    const large = numbered(60_000);
    const edited = large.with(30_000, 'changed\n').toSpliced(45_000, 1);
    const started = performance.now();

    expect(lineEdits(large.join(''), edited.join('')).filter(({ kind }) => kind !== ' ')).toEqual([
      { kind: '-', line: 'line 30001\n' },
      { kind: '+', line: 'changed\n' },
      { kind: '-', line: 'line 45001\n' },
    ]);

    // Farther apart than the search goes: one text replaced by the other, still both texts whole.
    const other = large.map((line) => `other ${line}`).join('');

    expect(rebuilt(large.join(''), other)).toEqual({ before: large.join(''), after: other });
    expect(performance.now() - started).toBeLessThan(5000);
  });
});

describe('the hunks of a unified diff', () => {
  it('show three lines around a change, and two changes that share them in one hunk', () => {
    const before = numbered(30);
    const near = before.with(9, 'ten\n').with(15, 'sixteen\n').join('');
    const far = before.with(9, 'ten\n').with(17, 'eighteen\n').join('');

    expect(hunksBetween(before.join(''), near).map(({ lines, ...place }) => place)).toEqual([
      { oldStart: 7, oldCount: 13, newStart: 7, newCount: 13 },
    ]);

    expect(hunksBetween(before.join(''), far).map(({ lines, ...place }) => place)).toEqual([
      { oldStart: 7, oldCount: 7, newStart: 7, newCount: 7 },
      { oldStart: 15, oldCount: 7, newStart: 15, newCount: 7 },
    ]);

    expect(hunksBetween(before.join(''), far)[0]?.lines).toEqual([
      ' line 7',
      ' line 8',
      ' line 9',
      '-line 10',
      '+ten',
      ' line 11',
      ' line 12',
      ' line 13',
    ]);
  });

  it('count a side that holds no line from the line before it, and stop at the ends of the file', () => {
    expect(hunksBetween('', 'a\nb\n')).toEqual([
      { oldStart: 0, oldCount: 0, newStart: 1, newCount: 2, lines: ['+a', '+b'] },
    ]);

    expect(hunksBetween('a\nb\n', '')).toEqual([
      { oldStart: 1, oldCount: 2, newStart: 0, newCount: 0, lines: ['-a', '-b'] },
    ]);

    expect(hunksBetween('a\nb\n', 'a\nb\nc\n')).toEqual([
      { oldStart: 1, oldCount: 2, newStart: 1, newCount: 3, lines: [' a', ' b', '+c'] },
    ]);
  });

  it('say which side ends without a line end', () => {
    expect(hunksBetween('a\nb', 'a\nb\n')[0]?.lines).toEqual([' a', '-b', NO_NEWLINE, '+b']);
    expect(hunksBetween('a\nb\n', 'a\nb')[0]?.lines).toEqual([' a', '-b', '+b', NO_NEWLINE]);
    expect(hunksBetween('a\nb', 'a\nc')[0]?.lines).toEqual([' a', '-b', NO_NEWLINE, '+c', NO_NEWLINE]);
    expect(hunksBetween('a\nb', 'x\nb')[0]?.lines).toEqual(['-a', '+x', ' b', NO_NEWLINE]);
  });
});

describe('the unified diff of one file', () => {
  it('names the file under a/ and b/, as git does', () => {
    expect(unifiedDiff({ file: 'src/a.ts', before: 'one\ntwo\n', after: 'one\n2\n' })).toBe(
      [
        'diff --git a/src/a.ts b/src/a.ts',
        '--- a/src/a.ts',
        '+++ b/src/a.ts',
        '@@ -1,2 +1,2 @@',
        ' one',
        '-two',
        '+2',
      ].join('\n'),
    );
  });

  it('sets a file that is created or removed against /dev/null, and says so of one that holds no line', () => {
    expect(unifiedDiff({ file: 'new.ts', before: undefined, after: 'one\n' })).toBe(
      [
        'diff --git a/new.ts b/new.ts',
        'new file mode 100644',
        '--- /dev/null',
        '+++ b/new.ts',
        '@@ -0,0 +1,1 @@',
        '+one',
      ].join('\n'),
    );

    expect(unifiedDiff({ file: 'old.ts', before: 'one\n', after: undefined })).toBe(
      [
        'diff --git a/old.ts b/old.ts',
        'deleted file mode 100644',
        '--- a/old.ts',
        '+++ /dev/null',
        '@@ -1,1 +0,0 @@',
        '-one',
      ].join('\n'),
    );

    expect(unifiedDiff({ file: '.gitkeep', before: undefined, after: '' })).toBe(
      'diff --git a/.gitkeep b/.gitkeep\nnew file mode 100644',
    );
  });

  it('is empty when the file would hold what it holds', () => {
    expect(unifiedDiff({ file: 'a.ts', before: 'one\n', after: 'one\n' })).toBe('');
  });
});

/** What the edits read as: the first text from the lines kept and taken out, the second from those kept and added. */
function rebuilt(before: string, after: string): { before: string; after: string } {
  const edits = lineEdits(before, after);

  const side = (dropped: string): string =>
    edits
      .filter(({ kind }) => kind !== dropped)
      .map(({ line }) => line)
      .join('');

  return { before: side('+'), after: side('-') };
}
