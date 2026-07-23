import type { Interpreter } from "./interpreter";

export type LangValue = number | string | boolean | null | LangCallable;

export interface LangCallable {
  arity: number;
  call(interpreter: Interpreter, args: LangValue[]): LangValue;
  toString(): string;
}
