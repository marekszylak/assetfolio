import type { Config } from 'jest';

const config: Config = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // d3 ships ESM only from its package entry; the UMD bundle works in Jest without extra transforms
    '^d3$': '<rootDir>/node_modules/d3/dist/d3.min.js',
    '\.(jpg|jpeg|png|svg|gif|webp)$': '<rootDir>/test/fileMock.ts',
    '\.css$': '<rootDir>/test/fileMock.ts',
  },
  testPathIgnorePatterns: ['<rootDir>/node_modules/', '<rootDir>/.next/', '<rootDir>/.next-e2e/', '<rootDir>/cypress/'],
  transform: {
    '^.+\.(ts|tsx)$': ['ts-jest', { tsconfig: { jsx: 'react-jsx' } }],
  },
  transformIgnorePatterns: ['node_modules/(?!(@mui)/)'],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.stories.tsx', '!src/**/__tests__/**'],
};

export default config;
