import '@testing-library/jest-dom';

delete process.env.KV_REST_API_URL;
delete process.env.KV_REST_API_TOKEN;

const originalError = console.error;
beforeAll(() => {
  console.error = (...args: unknown[]) => {
    if (typeof args[0] === 'string' && args[0].includes('Warning:')) return;
    originalError(...args);
  };
});
afterAll(() => { console.error = originalError; });