// program     → declaration* EOF ;
// declaration → funDecl | varDecl | statement ;
// funDecl     → "fun" IDENTIFIER "(" ( IDENTIFIER ( "," IDENTIFIER )* )? ")" block ;
// varDecl     → "var" IDENTIFIER ( "=" expression )? ";" ;
// statement   → exprStmt | printStmt | ifStmt | whileStmt | returnStmt | block ;
// exprStmt    → expression ";" ;
// printStmt   → "print" expression ";" ;
// ifStmt      → "if" "(" expression ")" statement ( "else" statement )? ;
// whileStmt   → "while" "(" expression ")" statement ;
// returnStmt  → "return" expression? ";" ;
// block       → "{" declaration* "}" ;
//
// expression  → assignment ;
// assignment  → IDENTIFIER "=" assignment | logic_or ;
// logic_or    → logic_and ( "or" logic_and )* ;
// logic_and   → equality ( "and" equality )* ;
// equality    → comparison ( ( "==" | "!=" ) comparison )* ;
// comparison  → term ( ( ">" | ">=" | "<" | "<=" ) term )* ;
// term        → factor ( ( "+" | "-" ) factor )* ;
// factor      → unary ( ( "*" | "/" | "%" ) unary )* ;
// unary       → ( "-" | "!" ) unary | call ;
// call        → primary ( "(" ( expression ( "," expression )* )? ")" )* ;
// primary     → NUMBER | STRING | "true" | "false" | IDENTIFIER | "(" expression ")" ;

import type { Expr, Stmt } from "./ast";
import { Token, TokenType } from "./token";
import { ParseErrors } from "./errors";

export class Parser {
  private readonly tokens: Token[];
  private current = 0;
  private readonly errors: string[] = [];

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  parseProgram(): Stmt[] {
    const statements: Stmt[] = [];
    while (!this.isAtEnd()) {
      try {
        statements.push(this.declaration());
      } catch (error) {
        this.errors.push(error instanceof Error ? error.message : String(error));
        this.synchronize();
      }
    }
    if (this.errors.length > 0) {
      throw new ParseErrors(this.errors);
    }
    return statements;
  }

  // --- statements ---

  private declaration(): Stmt {
    if (this.match(TokenType.FUN)) return this.functionDeclaration("function");
    if (this.match(TokenType.VAR)) return this.varDeclaration();
    return this.statement();
  }

  private functionDeclaration(kind: string): Stmt {
    const name = this.consume(TokenType.IDENTIFIER, `Expect ${kind} name.`);
    this.consume(TokenType.LEFT_PAREN, `Expect '(' after ${kind} name.`);
    const params: Token[] = [];
    if (!this.check(TokenType.RIGHT_PAREN)) {
      do {
        params.push(this.consume(TokenType.IDENTIFIER, "Expect parameter name."));
      } while (this.match(TokenType.COMMA));
    }
    this.consume(TokenType.RIGHT_PAREN, "Expect ')' after parameters.");
    this.consume(TokenType.LEFT_BRACE, `Expect '{' before ${kind} body.`);
    const body = this.block();
    return { kind: "FunctionStmt", name, params, body };
  }

  private varDeclaration(): Stmt {
    const name = this.consume(TokenType.IDENTIFIER, "Expect variable name.");
    let initializer: Expr | null = null;
    if (this.match(TokenType.EQUAL)) {
      initializer = this.expression();
    }
    this.consume(TokenType.SEMICOLON, "Expect ';' after variable declaration.");
    return { kind: "VarStmt", name, initializer };
  }

  private statement(): Stmt {
    if (this.match(TokenType.IF)) return this.ifStatement();
    if (this.match(TokenType.WHILE)) return this.whileStatement();
    if (this.match(TokenType.PRINT)) return this.printStatement();
    if (this.match(TokenType.RETURN)) return this.returnStatement();
    if (this.match(TokenType.LEFT_BRACE)) return { kind: "Block", statements: this.block() };
    return this.expressionStatement();
  }

  private block(): Stmt[] {
    const statements: Stmt[] = [];
    while (!this.check(TokenType.RIGHT_BRACE) && !this.isAtEnd()) {
      statements.push(this.declaration());
    }
    this.consume(TokenType.RIGHT_BRACE, "Expect '}' after block.");
    return statements;
  }

  private ifStatement(): Stmt {
    this.consume(TokenType.LEFT_PAREN, "Expect '(' after 'if'.");
    const condition = this.expression();
    this.consume(TokenType.RIGHT_PAREN, "Expect ')' after if condition.");
    const thenBranch = this.statement();
    let elseBranch: Stmt | null = null;
    if (this.match(TokenType.ELSE)) {
      elseBranch = this.statement();
    }
    return { kind: "If", condition, thenBranch, elseBranch };
  }

  private whileStatement(): Stmt {
    this.consume(TokenType.LEFT_PAREN, "Expect '(' after 'while'.");
    const condition = this.expression();
    this.consume(TokenType.RIGHT_PAREN, "Expect ')' after condition.");
    const body = this.statement();
    return { kind: "While", condition, body };
  }

  private printStatement(): Stmt {
    const value = this.expression();
    this.consume(TokenType.SEMICOLON, "Expect ';' after value.");
    return { kind: "PrintStmt", expression: value };
  }

  private returnStatement(): Stmt {
    const keyword = this.previous();
    let value: Expr | null = null;
    if (!this.check(TokenType.SEMICOLON)) {
      value = this.expression();
    }
    this.consume(TokenType.SEMICOLON, "Expect ';' after return value.");
    return { kind: "ReturnStmt", keyword, value };
  }

  private expressionStatement(): Stmt {
    const expr = this.expression();
    this.consume(TokenType.SEMICOLON, "Expect ';' after expression.");
    return { kind: "ExprStmt", expression: expr };
  }

  // --- expressions ---

  private expression(): Expr {
    return this.assignment();
  }

  private assignment(): Expr {
    const expr = this.or();
    if (this.match(TokenType.EQUAL)) {
      const equals = this.previous();
      const value = this.assignment();
      if (expr.kind === "Variable") {
        return { kind: "Assign", name: expr.name, value };
      }
      throw this.error(equals, "Invalid assignment target.");
    }
    return expr;
  }

  private or(): Expr {
    let expr = this.and();
    while (this.match(TokenType.OR)) {
      const operator = this.previous();
      const right = this.and();
      expr = { kind: "Logical", left: expr, operator, right };
    }
    return expr;
  }

  private and(): Expr {
    let expr = this.equality();
    while (this.match(TokenType.AND)) {
      const operator = this.previous();
      const right = this.equality();
      expr = { kind: "Logical", left: expr, operator, right };
    }
    return expr;
  }

  private equality(): Expr {
    let expr = this.comparison();
    while (this.match(TokenType.EQUAL_EQUAL, TokenType.BANG_EQUAL)) {
      const operator = this.previous();
      const right = this.comparison();
      expr = { kind: "Binary", left: expr, operator, right };
    }
    return expr;
  }

  private comparison(): Expr {
    let expr = this.term();
    while (
      this.match(TokenType.GREATER, TokenType.GREATER_EQUAL, TokenType.LESS, TokenType.LESS_EQUAL)
    ) {
      const operator = this.previous();
      const right = this.term();
      expr = { kind: "Binary", left: expr, operator, right };
    }
    return expr;
  }

  private term(): Expr {
    let expr = this.factor();
    while (this.match(TokenType.PLUS, TokenType.MINUS)) {
      const operator = this.previous();
      const right = this.factor();
      expr = { kind: "Binary", left: expr, operator, right };
    }
    return expr;
  }

  private factor(): Expr {
    let expr = this.unary();
    while (this.match(TokenType.STAR, TokenType.SLASH, TokenType.PERCENT)) {
      const operator = this.previous();
      const right = this.unary();
      expr = { kind: "Binary", left: expr, operator, right };
    }
    return expr;
  }

  private unary(): Expr {
    if (this.match(TokenType.MINUS, TokenType.BANG)) {
      const operator = this.previous();
      const right = this.unary();
      return { kind: "Unary", operator, right };
    }
    return this.call();
  }

  private call(): Expr {
    let expr = this.primary();
    while (this.match(TokenType.LEFT_PAREN)) {
      expr = this.finishCall(expr);
    }
    return expr;
  }

  private finishCall(callee: Expr): Expr {
    const args: Expr[] = [];
    if (!this.check(TokenType.RIGHT_PAREN)) {
      do {
        args.push(this.expression());
      } while (this.match(TokenType.COMMA));
    }
    const paren = this.consume(TokenType.RIGHT_PAREN, "Expect ')' after arguments.");
    return { kind: "Call", callee, paren, args };
  }

  private primary(): Expr {
    if (this.match(TokenType.NUMBER, TokenType.STRING)) {
      return { kind: "Literal", value: this.previous().literal as number | string };
    }
    if (this.match(TokenType.TRUE)) return { kind: "Literal", value: true };
    if (this.match(TokenType.FALSE)) return { kind: "Literal", value: false };
    if (this.match(TokenType.IDENTIFIER)) {
      return { kind: "Variable", name: this.previous() };
    }
    if (this.match(TokenType.LEFT_PAREN)) {
      const expr = this.expression();
      this.consume(TokenType.RIGHT_PAREN, "Expect ')' after expression.");
      return expr;
    }
    throw this.error(this.peek(), "Expect expression.");
  }

  // --- helpers ---

  private consume(type: TokenType, message: string): Token {
    if (this.check(type)) return this.advance();
    throw this.error(this.peek(), message);
  }

  private error(token: Token, message: string): Error {
    const where = token.type === TokenType.EOF ? "at end" : `at '${token.lexeme}'`;
    return new Error(`${message} (${where}, line ${token.line})`);
  }

  private synchronize(): void {
    this.advance();
    while (!this.isAtEnd()) {
      if (this.previous().type === TokenType.SEMICOLON) return;
      switch (this.peek().type) {
        case TokenType.FUN:
        case TokenType.VAR:
        case TokenType.IF:
        case TokenType.WHILE:
        case TokenType.PRINT:
        case TokenType.RETURN:
          return;
      }
      this.advance();
    }
  }

  private match(...types: TokenType[]): boolean {
    for (const type of types) {
      if (this.check(type)) {
        this.advance();
        return true;
      }
    }
    return false;
  }

  private check(type: TokenType): boolean {
    if (this.isAtEnd()) return false;
    return this.peek().type === type;
  }

  private advance(): Token {
    if (!this.isAtEnd()) this.current++;
    return this.previous();
  }

  private isAtEnd(): boolean {
    return this.peek().type === TokenType.EOF;
  }

  private peek(): Token {
    return this.tokens[this.current];
  }

  private previous(): Token {
    return this.tokens[this.current - 1];
  }
}
