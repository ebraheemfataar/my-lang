import type { Expr, Stmt } from "./ast";
import { Environment } from "./environment";
import { ReturnSignal, RuntimeError } from "./errors";
import { LangFunction } from "./lang-function";
import { TokenType } from "./token";
import type { LangCallable, LangValue } from "./values";

type BinaryExpr = Extract<Expr, { kind: "Binary" }>;
type CallExpr = Extract<Expr, { kind: "Call" }>;

export class Interpreter {
  private environment = new Environment();

  interpret(statements: Stmt[]): void {
    for (const statement of statements) {
      this.execute(statement);
    }
  }

  execute(stmt: Stmt): void {
    switch (stmt.kind) {
      case "ExprStmt":
        this.evaluate(stmt.expression);
        return;
      case "PrintStmt":
        console.log(this.stringify(this.evaluate(stmt.expression)));
        return;
      case "VarStmt": {
        const value = stmt.initializer ? this.evaluate(stmt.initializer) : null;
        this.environment.define(stmt.name.lexeme, value);
        return;
      }
      case "Block":
        this.executeBlock(stmt.statements, new Environment(this.environment));
        return;
      case "If":
        if (this.isTruthy(this.evaluate(stmt.condition))) {
          this.execute(stmt.thenBranch);
        } else if (stmt.elseBranch) {
          this.execute(stmt.elseBranch);
        }
        return;
      case "While":
        while (this.isTruthy(this.evaluate(stmt.condition))) {
          this.execute(stmt.body);
        }
        return;
      case "FunctionStmt": {
        const fn = new LangFunction(stmt, this.environment);
        this.environment.define(stmt.name.lexeme, fn);
        return;
      }
      case "ReturnStmt":
        throw new ReturnSignal(stmt.value ? this.evaluate(stmt.value) : null);
    }
  }

  executeBlock(statements: Stmt[], environment: Environment): void {
    const previous = this.environment;
    try {
      this.environment = environment;
      for (const statement of statements) {
        this.execute(statement);
      }
    } finally {
      this.environment = previous;
    }
  }

  evaluate(expr: Expr): LangValue {
    switch (expr.kind) {
      case "Literal":
        return expr.value;
      case "Variable":
        return this.environment.get(expr.name);
      case "Assign": {
        const value = this.evaluate(expr.value);
        this.environment.assign(expr.name, value);
        return value;
      }
      case "Unary": {
        const right = this.evaluate(expr.right);
        if (expr.operator.type === TokenType.MINUS) {
          return -this.expectNumber(right, expr.operator.line);
        }
        return !this.isTruthy(right);
      }
      case "Logical": {
        const left = this.evaluate(expr.left);
        if (expr.operator.type === TokenType.OR) {
          return this.isTruthy(left) ? left : this.evaluate(expr.right);
        }
        return this.isTruthy(left) ? this.evaluate(expr.right) : left;
      }
      case "Binary":
        return this.evaluateBinary(expr);
      case "Call":
        return this.evaluateCall(expr);
    }
  }

  private evaluateBinary(expr: BinaryExpr): LangValue {
    const left = this.evaluate(expr.left);
    const right = this.evaluate(expr.right);
    const line = expr.operator.line;

    switch (expr.operator.type) {
      case TokenType.PLUS:
        if (typeof left === "number" && typeof right === "number") return left + right;
        if (typeof left === "string" && typeof right === "string") return left + right;
        throw new RuntimeError(`Operands must be two numbers or two strings (line ${line}).`);
      case TokenType.MINUS:
        return this.expectNumber(left, line) - this.expectNumber(right, line);
      case TokenType.STAR:
        return this.expectNumber(left, line) * this.expectNumber(right, line);
      case TokenType.SLASH:
        return this.expectNumber(left, line) / this.expectNumber(right, line);
      case TokenType.PERCENT:
        return this.expectNumber(left, line) % this.expectNumber(right, line);
      case TokenType.GREATER:
        return this.expectNumber(left, line) > this.expectNumber(right, line);
      case TokenType.GREATER_EQUAL:
        return this.expectNumber(left, line) >= this.expectNumber(right, line);
      case TokenType.LESS:
        return this.expectNumber(left, line) < this.expectNumber(right, line);
      case TokenType.LESS_EQUAL:
        return this.expectNumber(left, line) <= this.expectNumber(right, line);
      case TokenType.EQUAL_EQUAL:
        return this.isEqual(left, right);
      case TokenType.BANG_EQUAL:
        return !this.isEqual(left, right);
      default:
        throw new RuntimeError(`Unknown binary operator '${expr.operator.lexeme}' (line ${line}).`);
    }
  }

  private evaluateCall(expr: CallExpr): LangValue {
    const callee = this.evaluate(expr.callee);
    const args = expr.args.map((arg) => this.evaluate(arg));

    if (!this.isCallable(callee)) {
      throw new RuntimeError(`Can only call functions (line ${expr.paren.line}).`);
    }
    if (args.length !== callee.arity) {
      throw new RuntimeError(
        `Expected ${callee.arity} arguments but got ${args.length} (line ${expr.paren.line}).`,
      );
    }
    return callee.call(this, args);
  }

  private isCallable(value: LangValue): value is LangCallable {
    return typeof value === "object" && value !== null && typeof (value as LangCallable).call === "function";
  }

  private expectNumber(value: LangValue, line: number): number {
    if (typeof value === "number") return value;
    throw new RuntimeError(`Operand must be a number (line ${line}).`);
  }

  private isTruthy(value: LangValue): boolean {
    if (value === null) return false;
    if (typeof value === "boolean") return value;
    return true;
  }

  private isEqual(a: LangValue, b: LangValue): boolean {
    return a === b;
  }

  private stringify(value: LangValue): string {
    if (value === null) return "nil";
    if (this.isCallable(value)) return value.toString();
    return String(value);
  }
}
