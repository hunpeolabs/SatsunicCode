export default {
  test: {
    include: ["tests/integration/dsa-execution-api.test.ts"],
    testTimeout: 60000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
};
