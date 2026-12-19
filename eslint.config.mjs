import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // An effect's return value is its cleanup function. `useEffect(() => fn(), [])` or
    // `useEffect(() => (ref.current = x), [])` returns a non-function, which crashes
    // production builds with "i is not a function" on cleanup. Use a block body.
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.name=/^use(Layout)?Effect$/] > ArrowFunctionExpression:first-child[body.type=/^(CallExpression|AssignmentExpression|AwaitExpression|LogicalExpression|ConditionalExpression)$/]",
          message:
            "An effect must not return a value except a cleanup function. Use a block body: useEffect(() => { ... }, [deps]).",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
