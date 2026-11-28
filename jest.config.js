/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  collectCoverageFrom: [
    'src/domain/**/*.ts',
    '!src/domain/**/index.ts',
    '!src/domain/ports/**/*.ts',
    '!src/domain/entities/**/*.ts'
  ],
  coverageThreshold: {
    global: {
      lines: 80,
      statements: 80
    }
  }
};
