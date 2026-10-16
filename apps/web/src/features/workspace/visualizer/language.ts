import { parseJavascript, type Ast } from "./javascript";
import { analyzeComplexity } from "./complexity";
import type { Estimate } from "./trace";
export interface LanguageAnalysis {
  readonly id: string;
  parse(source: string): Ast;
  estimate(ast: Ast, entry: string): Estimate;
}
export const javascriptAnalysis: LanguageAnalysis = {
  id: "javascript",
  parse: parseJavascript,
  estimate: analyzeComplexity,
};
