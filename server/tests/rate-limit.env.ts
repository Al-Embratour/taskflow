// Must be imported before ./helpers.js so the app starts with a tiny login limit.
process.env.RATE_LIMIT_AUTH_MAX = "3";
process.env.RATE_LIMIT_TEST_MODE = "true";