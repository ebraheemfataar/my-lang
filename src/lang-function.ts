import type { Stmt } from "./ast";
import { Environment } from "./environment";
import { ReturnSignal } from "./errors";
import type { Interpreter } from "./interpreter";
import type { LangCallable, LangValue } from "./values";

type FunctionStmt = Extract<Stmt, { kind: "FunctionStmt" }>;

export class LangFunction implements LangCallable {
  private readonly declaration: FunctionStmt;
  private readonly closure: Environment;

  constructor(declaration: FunctionStmt, closure: Environment) {
    this.declaration = declaration;
    this.closure = closure;
  }

  get arity(): number {
    return this.declaration.params.length;
  }

  call(interpreter: Interpreter, args: LangValue[]): LangValue {
    // A fresh environment per call, but chained to the closure (not the
    // caller's environment) — this is what makes closures capture correctly.
    const environment = new Environment(this.closure);
    this.declaration.params.forEach((param, i) => {
      environment.define(param.lexeme, args[i]);
    });
    try {
      interpreter.executeBlock(this.declaration.body, environment);
    } catch (signal) {
      if (signal instanceof ReturnSignal) return signal.value;
      throw signal;
    }
    return null;
  }

  toString(): string {
    return `<fn ${this.declaration.name.lexeme}>`;
  }
}
