import { Token, TokenType, KEYWORDS } from "./token";

export class Lexer {
  private readonly source: string;
  private readonly tokens: Token[] = [];
  private start = 0;
  private current = 0;
  private line = 1;

  constructor(source: string) {
    this.source = source;
  }

  scanTokens(): Token[] {
    while (!this.isAtEnd()) {
      this.start = this.current;
      this.scanToken();
    }
    this.tokens.push({ type: TokenType.EOF, lexeme: "", literal: null, line: this.line });
    return this.tokens;
  }

  private scanToken(): void {
    const c = this.advance();
    switch (c) {
      case " ":
      case "\t":
      case "\r":
        break;
      case "\n":
        this.line++;
        break;
      case "+":
        this.addToken(TokenType.PLUS);
        break;
      case "-":
        this.addToken(TokenType.MINUS);
        break;
      case "*":
        this.addToken(TokenType.STAR);
        break;
      case "/":
        if (this.matchNext("/")) {
          while (this.peek() !== "\n" && !this.isAtEnd()) this.advance();
        } else {
          this.addToken(TokenType.SLASH);
        }
        break;
      case "%":
        this.addToken(TokenType.PERCENT);
        break;
      case "(":
        this.addToken(TokenType.LEFT_PAREN);
        break;
      case ")":
        this.addToken(TokenType.RIGHT_PAREN);
        break;
      case "{":
        this.addToken(TokenType.LEFT_BRACE);
        break;
      case "}":
        this.addToken(TokenType.RIGHT_BRACE);
        break;
      case ";":
        this.addToken(TokenType.SEMICOLON);
        break;
      case ",":
        this.addToken(TokenType.COMMA);
        break;
      case "=":
        this.addToken(this.matchNext("=") ? TokenType.EQUAL_EQUAL : TokenType.EQUAL);
        break;
      case "!":
        this.addToken(this.matchNext("=") ? TokenType.BANG_EQUAL : TokenType.BANG);
        break;
      case ">":
        this.addToken(this.matchNext("=") ? TokenType.GREATER_EQUAL : TokenType.GREATER);
        break;
      case "<":
        this.addToken(this.matchNext("=") ? TokenType.LESS_EQUAL : TokenType.LESS);
        break;
      case '"':
        this.string();
        break;
      default:
        if (this.isDigit(c)) {
          this.number();
        } else if (this.isAlpha(c)) {
          this.identifier();
        } else {
          throw new Error(`Unexpected character '${c}' at line ${this.line}`);
        }
    }
  }

  private string(): void {
    while (this.peek() !== '"' && !this.isAtEnd()) {
      if (this.peek() === "\n") this.line++;
      this.advance();
    }
    if (this.isAtEnd()) {
      throw new Error(`Unterminated string at line ${this.line}`);
    }
    this.advance(); // closing quote
    const value = this.source.slice(this.start + 1, this.current - 1);
    this.addToken(TokenType.STRING, value);
  }

  private number(): void {
    while (this.isDigit(this.peek())) this.advance();

    if (this.peek() === "." && this.isDigit(this.peekNext())) {
      this.advance();
      while (this.isDigit(this.peek())) this.advance();
    }

    const text = this.source.slice(this.start, this.current);
    this.addToken(TokenType.NUMBER, Number(text));
  }

  private identifier(): void {
    while (this.isAlphaNumeric(this.peek())) this.advance();
    const text = this.source.slice(this.start, this.current);
    const type = KEYWORDS[text] ?? TokenType.IDENTIFIER;
    this.addToken(type);
  }

  private addToken(type: TokenType, literal: number | string | null = null): void {
    const lexeme = this.source.slice(this.start, this.current);
    this.tokens.push({ type, lexeme, literal, line: this.line });
  }

  private matchNext(expected: string): boolean {
    if (this.isAtEnd() || this.source[this.current] !== expected) return false;
    this.current++;
    return true;
  }

  private advance(): string {
    return this.source[this.current++];
  }

  private peek(): string {
    return this.isAtEnd() ? "\0" : this.source[this.current];
  }

  private peekNext(): string {
    return this.current + 1 >= this.source.length ? "\0" : this.source[this.current + 1];
  }

  private isDigit(c: string): boolean {
    return c >= "0" && c <= "9";
  }

  private isAlpha(c: string): boolean {
    return (c >= "a" && c <= "z") || (c >= "A" && c <= "Z") || c === "_";
  }

  private isAlphaNumeric(c: string): boolean {
    return this.isAlpha(c) || this.isDigit(c);
  }

  private isAtEnd(): boolean {
    return this.current >= this.source.length;
  }
}
