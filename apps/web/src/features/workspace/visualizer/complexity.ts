import { children, type Ast } from "./javascript";
import { unknownEstimate, type Estimate } from "./trace";
/** Small proof rules, not loop-depth heuristics. Unsupported control flow stays unknown. */
export function analyzeComplexity(ast: Ast, entry: string): Estimate {
  const functions = ast.body.map((n) =>
    n.type === "ExportNamedDeclaration" ? n.declaration : n,
  );
  const fn = functions.find(
    (n) => n.type === "FunctionDeclaration" && n.id.name === entry,
  );
  if (
    !fn ||
    fn.params.length !== 1 ||
    functions.some(
      (n) =>
        n !== fn &&
        n.type !== "FunctionDeclaration" &&
        n.type !== "EmptyStatement",
    )
  )
    return unknownEstimate(
      "The entry point or top-level work is outside the supported rules.",
    );
  const input = fn.params[0]!.name;
  let linear = false,
    unknown = "",
    allocation = false;
  const lines: number[] = [],
    variables = new Set<string>();
  function walk(n: Ast, inLoop = false) {
    if (n.type === "VariableDeclarator" && n.id.name === input)
      unknown = "A local declaration shadows the input binding.";
    if (n.type === "Literal" && typeof n.value === "string")
      unknown =
        "String operations require a separate length variable and cost model.";
    if (n.type === "UpdateExpression" && n.argument.type === "MemberExpression")
      unknown =
        "Collection mutation prevents a reliable bound in the supported rules.";
    if (n.type === "FunctionDeclaration") {
      unknown =
        "Nested functions and recursion require analysis beyond the supported rules.";
      return;
    }
    if (
      n.type === "WhileStatement" ||
      n.type === "CallExpression" ||
      n.type === "NewExpression"
    ) {
      unknown =
        "Data-dependent loops, calls and recursion require a bound that this analyzer cannot prove.";
      return;
    }
    if (
      ["ArrayExpression", "ObjectExpression", "BinaryExpression"].includes(
        n.type,
      ) &&
      (n.type !== "BinaryExpression" || n.operator === "+")
    )
      allocation = true;
    if (n.type === "AssignmentExpression" && n.left.type === "MemberExpression")
      unknown =
        "Input or collection mutation prevents a reliable bound in the supported rules.";
    if (n.type === "ForStatement") {
      const d =
        n.init?.type === "VariableDeclaration" &&
        n.init.declarations.length === 1
          ? n.init.declarations[0]
          : undefined;
      const index = d?.id.name,
        test = n.test,
        bound = test?.right;
      const safeBound =
        bound?.type === "MemberExpression" &&
        !bound.computed &&
        bound.property.name === "length" &&
        ((bound.object.type === "Identifier" && bound.object.name === input) ||
          (bound.object.type === "MemberExpression" &&
            !bound.object.computed &&
            bound.object.object.type === "Identifier" &&
            bound.object.object.name === input));
      const writesIndex = (node: Ast): boolean =>
        (node.type === "AssignmentExpression" &&
          node.left.type === "Identifier" &&
          node.left.name === index) ||
        (node.type === "UpdateExpression" &&
          node.argument.type === "Identifier" &&
          node.argument.name === index) ||
        children(node).some(writesIndex);
      if (
        inLoop ||
        !index ||
        index === input ||
        d?.init?.type !== "Literal" ||
        d.init.value !== 0 ||
        test?.operator !== "<" ||
        test.left.type !== "Identifier" ||
        test.left.name !== index ||
        !safeBound ||
        n.update?.type !== "UpdateExpression" ||
        n.update.operator !== "++" ||
        n.update.argument.name !== index ||
        writesIndex(n.body)
      ) {
        unknown =
          "This loop bound or progression is outside the proven monotone-scan rule; nesting alone is insufficient.";
        return;
      }
      linear = true;
      lines.push(n.loc.start.line);
      variables.add(
        bound.object.type === "Identifier"
          ? `${input}.length`
          : `${input}.${bound.object.property.name}.length`,
      );
      walk(n.body, true);
      return;
    }
    // Rebinding input or an alias can change loop bounds: conservatively decline.
    if (
      n.type === "AssignmentExpression" &&
      n.left.type === "Identifier" &&
      n.left.name === input
    )
      unknown = "The input binding changes during execution.";
    for (const child of children(n)) walk(child, inLoop);
  }
  walk(fn.body);
  if (unknown) return unknownEstimate(unknown);
  return {
    time: linear ? "O(n)" : "O(1)",
    space: allocation ? null : "O(1)",
    case: "worst-case upper bound",
    lines: lines.length ? lines : [fn.loc.start.line],
    variables: [...variables],
    reason: linear
      ? "n is the largest listed array length. Assumes these bounds refer to arrays. Proven increasing scans; sequential costs add. Early returns can reduce work. Assumes fixed-size scalar operations and no external mutation."
      : "Straight-line scalar/index operations under a fixed-size scalar cost model. Input storage is excluded; collection/string allocation makes auxiliary space unknown.",
  };
}
