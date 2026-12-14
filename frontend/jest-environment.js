const JSDOMEnvironment = require('jest-environment-jsdom');
const { TextEncoder, TextDecoder } = require('util');

class SecureShopJSDOMEnvironment extends JSDOMEnvironment {
  async setup() {
    await super.setup();
    if (typeof this.global.TextEncoder === 'undefined') {
      this.global.TextEncoder = TextEncoder;
      this.global.TextDecoder = TextDecoder;
    }
  }
}

module.exports = SecureShopJSDOMEnvironment;
