import * as fs from "node:fs";
import * as readline from "node:readline";
import { Lexer } from "./lexer";
import { Parser } from "./parser";
import { Interpreter } from "./interpreter";
import { ParseErrors } from "./errors";

function run(source: string, interpreter: Interpreter): void {
  const tokens = new Lexer(source).scanTokens();
  const statements = new Parser(tokens).parseProgram();
  interpreter.interpret(statements);
}

function reportError(error: unknown): void {
  if (error instanceof ParseErrors) {
    for (const message of error.errors) console.error(message);
  } else if (error instanceof Error) {
    console.error(error.message);
  } else {
    throw error;
  }
}

function runFile(arg: string): void {
  const source = fs.existsSync(arg) && fs.statSync(arg).isFile() ? fs.readFileSync(arg, "utf-8") : arg;
  try {
    run(source, new Interpreter());
  } catch (error) {
    reportError(error);
    process.exitCode = 1;
  }
}

function runRepl(): void {
  const interpreter = new Interpreter();
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: "> " });
  rl.prompt();
  rl.on("line", (line) => {
    try {
      run(line, interpreter);
    } catch (error) {
      reportError(error);
    }
    rl.prompt();
  });
}

const source = process.argv[2];
if (source === undefined) {
  runRepl();
} else {
  runFile(source);
}
