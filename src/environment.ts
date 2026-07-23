import { RuntimeError } from "./errors";
import type { Token } from "./token";
import type { LangValue } from "./values";

export class Environment {
  readonly enclosing: Environment | null;
  private readonly values = new Map<string, LangValue>();

  constructor(enclosing: Environment | null = null) {
    this.enclosing = enclosing;
  }

  define(name: string, value: LangValue): void {
    this.values.set(name, value);
  }

  get(name: Token): LangValue {
    if (this.values.has(name.lexeme)) {
      return this.values.get(name.lexeme)!;
    }
    if (this.enclosing) return this.enclosing.get(name);
    throw new RuntimeError(`Undefined variable '${name.lexeme}' at line ${name.line}.`);
  }

  assign(name: Token, value: LangValue): void {
    if (this.values.has(name.lexeme)) {
      this.values.set(name.lexeme, value);
      return;
    }
    if (this.enclosing) {
      this.enclosing.assign(name, value);
      return;
    }
    throw new RuntimeError(`Undefined variable '${name.lexeme}' at line ${name.line}.`);
  }
}
