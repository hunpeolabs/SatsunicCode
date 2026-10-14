export default {
  test: {
    include: ["tests/integration/dsa-execution-coordinator.test.ts"],
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
};
