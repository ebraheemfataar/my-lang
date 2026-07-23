import type { Token } from "./token";

export type LiteralValue = number | string | boolean | null;

export type Expr =
  | { kind: "Binary"; left: Expr; operator: Token; right: Expr }
  | { kind: "Unary"; operator: Token; right: Expr }
  | { kind: "Logical"; left: Expr; operator: Token; right: Expr }
  | { kind: "Literal"; value: LiteralValue }
  | { kind: "Variable"; name: Token }
  | { kind: "Assign"; name: Token; value: Expr }
  | { kind: "Call"; callee: Expr; paren: Token; args: Expr[] };

export type Stmt =
  | { kind: "ExprStmt"; expression: Expr }
  | { kind: "PrintStmt"; expression: Expr }
  | { kind: "VarStmt"; name: Token; initializer: Expr | null }
  | { kind: "Block"; statements: Stmt[] }
  | { kind: "If"; condition: Expr; thenBranch: Stmt; elseBranch: Stmt | null }
  | { kind: "While"; condition: Expr; body: Stmt }
  | { kind: "FunctionStmt"; name: Token; params: Token[]; body: Stmt[] }
  | { kind: "ReturnStmt"; keyword: Token; value: Expr | null };
