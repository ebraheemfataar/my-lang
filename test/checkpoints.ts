import { Lexer } from "../src/lexer";
import { Parser } from "../src/parser";
import { Interpreter } from "../src/interpreter";

interface Case {
  name: string;
  source: string;
  expected: string[];
}

const cases: Case[] = [
  // Stage 1 — calculator (expressions, wrapped in print since bare expression
  // statements produce no output once statements exist).
  { name: "precedence", source: "print 3 + 4 * 2;", expected: ["11"] },
  { name: "parens", source: "print (3 + 4) * 2;", expected: ["14"] },
  { name: "unary minus", source: "print -5 + 3;", expected: ["-2"] },
  { name: "left-associativity", source: "print 10 / 2 / 5;", expected: ["1"] },

  // Stage 2 — variables, assignment, print, strings
  { name: "var + print", source: "var x = 5; print x + 1;", expected: ["6"] },
  { name: "assignment", source: "var x = 5; x = x + 1; print x;", expected: ["6"] },
  { name: "string literal", source: 'print "hello";', expected: ["hello"] },
  { name: "modulo", source: "print 17 % 5;", expected: ["2"] },
  {
    name: "line comments",
    source: '// leading comment\nvar x = 1; // trailing comment\nprint x;',
    expected: ["1"],
  },

  // Stage 3 — control flow, blocks, comparisons
  {
    name: "while loop",
    source: "var i = 0; while (i < 5) { print i; i = i + 1; }",
    expected: ["0", "1", "2", "3", "4"],
  },
  {
    name: "if/else",
    source: 'var x = 1; if (x == 1) { print "one"; } else { print "other"; }',
    expected: ["one"],
  },
  {
    name: "block scoping / shadowing",
    source: "var x = 10; { var x = 20; print x; } print x;",
    expected: ["20", "10"],
  },

  // Logical operators — and/or/not
  { name: "and", source: "print true and false;", expected: ["false"] },
  { name: "or", source: "print true or false;", expected: ["true"] },
  { name: "not", source: "print !true;", expected: ["false"] },
  {
    name: "and short-circuits",
    source: `
      fun sideEffect() { print "called"; return true; }
      print false and sideEffect();
    `,
    expected: ["false"],
  },
  {
    name: "or short-circuits",
    source: `
      fun sideEffect() { print "called"; return false; }
      print true or sideEffect();
    `,
    expected: ["true"],
  },

  // Stage 4 — functions, recursion, closures
  {
    name: "recursion",
    source: "fun fib(n) { if (n <= 1) return n; return fib(n-1) + fib(n-2); } print fib(10);",
    expected: ["55"],
  },
  {
    name: "closures capture by reference",
    source: `
      fun makeCounter() {
        var count = 0;
        fun increment() { count = count + 1; return count; }
        return increment;
      }
      var counter = makeCounter();
      print counter();
      print counter();
    `,
    expected: ["1", "2"],
  },
  {
    name: "fresh environment per call",
    source: `
      fun identity(x) { return x; }
      print identity(5);
      print identity(10);
    `,
    expected: ["5", "10"],
  },
];

function runSource(source: string): string[] {
  const lines: string[] = [];
  const originalLog = console.log;
  console.log = (...args: unknown[]) => {
    lines.push(args.map(String).join(" "));
  };
  try {
    const tokens = new Lexer(source).scanTokens();
    const statements = new Parser(tokens).parseProgram();
    new Interpreter().interpret(statements);
  } finally {
    console.log = originalLog;
  }
  return lines;
}

let failures = 0;
for (const { name, source, expected } of cases) {
  let actual: string[];
  try {
    actual = runSource(source);
  } catch (error) {
    console.log(`FAIL ${name}: threw ${error instanceof Error ? error.message : String(error)}`);
    failures++;
    continue;
  }
  const ok = actual.length === expected.length && actual.every((line, i) => line === expected[i]);
  if (ok) {
    console.log(`PASS ${name}`);
  } else {
    console.log(`FAIL ${name}: expected [${expected.join(", ")}] got [${actual.join(", ")}]`);
    failures++;
  }
}

console.log(failures > 0 ? `\n${failures} test(s) failed.` : `\nAll ${cases.length} tests passed.`);
process.exitCode = failures > 0 ? 1 : 0;
