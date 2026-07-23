export enum TokenType {
  NUMBER, STRING, IDENTIFIER,
  PLUS, MINUS, STAR, SLASH, PERCENT,
  LEFT_PAREN, RIGHT_PAREN, LEFT_BRACE, RIGHT_BRACE,
  SEMICOLON, COMMA,
  EQUAL, EQUAL_EQUAL, BANG, BANG_EQUAL,
  GREATER, GREATER_EQUAL, LESS, LESS_EQUAL,
  VAR, PRINT, IF, ELSE, WHILE, TRUE, FALSE, AND, OR,
  FUN, RETURN,
  EOF,
}

export const KEYWORDS: Record<string, TokenType> = {
  var: TokenType.VAR,
  print: TokenType.PRINT,
  if: TokenType.IF,
  else: TokenType.ELSE,
  while: TokenType.WHILE,
  true: TokenType.TRUE,
  false: TokenType.FALSE,
  and: TokenType.AND,
  or: TokenType.OR,
  fun: TokenType.FUN,
  return: TokenType.RETURN,
};

export interface Token {
  type: TokenType;
  lexeme: string;
  literal: number | string | null;
  line: number;
}
