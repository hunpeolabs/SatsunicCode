export default {
  test: {
    include: ["tests/integration/dsa-budget.test.ts"],
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
};
