import type { LangValue } from "./values";

// Thrown by a "return" statement and caught by the enclosing function call —
// this is the one place control flow is legitimately modeled as an exception.
export class ReturnSignal {
  constructor(public readonly value: LangValue) {}
}

export class ParseErrors extends Error {
  constructor(public readonly errors: string[]) {
    super(errors.join("\n"));
  }
}

export class RuntimeError extends Error {}
