'use strict';

const assert = require('assert');
const { escapeHtml, formatLogLine, appendLogLine } = require('./../../web/js/logFormat');

// Same values as CONSTANTS in src/web/js/app.js
const constants = {
  DATE_REGEX: new RegExp('\\d{2}/\\d{2}[ _]', 'g'),
  MILLISEC_REGEX: new RegExp(',\\d{3} \\|', 'g'),
  LOG_LEVEL_REGEX: new RegExp('\\| [a-zA-Z]+ *\\|', 'g'),
  FILE_REGEX: new RegExp('\\| *[a-zA-Z]+.?(j|js|J|JS)?:\\d+ \\|', 'g'),
  IP_REGEX: new RegExp('\\[((?=.*\\d)(?=.*\\.)(?=.*\\:).*)_', 'g'),
  GEOLOCATION_REGEX: new RegExp('lat:(\\d+\\.\\d+)\\|lon:(\\d+\\.\\d+)\\]', 'g'),
  IP_LOCATION_SERVICE_URL: 'https://www.ip-tracker.org/lookup.php?ip='
};

describe('LogFormat', function () {
  describe('escapeHtml', function () {
    it('escapes & < > " and apostrophe', function () {
      assert.strictEqual(escapeHtml('<a href="x" onclick=\'y\'>&</a>'), '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
    });
  });

  describe('formatLogLine', function () {
    it('does not let a <script> tag through', function () {
      const out = formatLogLine('msg <script>alert(1)</script>', true, constants);
      assert.ok(!out.includes('<script'));
      assert.ok(out.includes('&lt;script&gt;'));
    });

    it('does not let an <img onerror> tag through', function () {
      const out = formatLogLine('msg <img src=x onerror=alert(1)>', true, constants);
      assert.ok(!out.includes('<img'));
    });

    it('keeps the existing shortening of a normal log line', function () {
      const out = formatLogLine('12/19 10:00:00,123 | info | Core.js:12 | hello', false, constants);
      assert.ok(out.includes('hello'));
      assert.ok(!out.includes('12/19'));
      assert.ok(!out.includes('info'));
    });

    it('keeps a normal full log line unchanged', function () {
      const line = '12/19 10:00:00,123 | info | Core.js:12 | hello';
      assert.strictEqual(formatLogLine(line, true, constants), line);
    });

    it('builds a link on an IP address', function () {
      const out = formatLogLine('[1.2.3.4:80_ hello', true, constants);
      assert.ok(out.includes('<a href="https://www.ip-tracker.org/lookup.php?ip=1.2.3.4%3A80"'));
      assert.ok(out.includes('>1.2.3.4:80</a>'));
    });

    it('neutralizes a malicious IP value', function () {
      const out = formatLogLine('[1.2.3:4"onmouseover="x_', true, constants);
      assert.ok(!out.includes('"onmouseover="'));
    });

    it('builds a link on a geolocation', function () {
      const out = formatLogLine('[lat:1.5|lon:2.5]', true, constants);
      assert.ok(out.includes('https://www.google.com/maps/?q=1.5,2.5'));
    });
  });
  describe('appendLogLine', function () {
    it('appends a line while under the limit', function () {
      const lines = ['a', 'b'];
      appendLogLine(lines, 'c', 5);
      assert.deepStrictEqual(lines, ['a', 'b', 'c']);
    });

    it('drops the oldest lines when the limit is exceeded', function () {
      const lines = ['a', 'b', 'c'];
      appendLogLine(lines, 'd', 3);
      assert.deepStrictEqual(lines, ['b', 'c', 'd']);
    });

    it('never grows past the limit over many appends', function () {
      const lines = [];
      for (let i = 0; i < 10000; i++) appendLogLine(lines, 'line ' + i, 1000);
      assert.strictEqual(lines.length, 1000);
      assert.strictEqual(lines[999], 'line 9999');
    });

    it('trims an already oversized array', function () {
      const lines = ['a', 'b', 'c', 'd', 'e'];
      appendLogLine(lines, 'f', 2);
      assert.deepStrictEqual(lines, ['e', 'f']);
    });

    it('lets the array grow up to maxLines + margin without trimming', function () {
      const lines = [];
      for (const l of ['a', 'b', 'c', 'd', 'e']) appendLogLine(lines, l, 3, 2);
      assert.deepStrictEqual(lines, ['a', 'b', 'c', 'd', 'e']);
    });

    it('trims down to maxLines once maxLines + margin is exceeded', function () {
      const lines = ['a', 'b', 'c', 'd', 'e'];
      appendLogLine(lines, 'f', 3, 2);
      assert.deepStrictEqual(lines, ['d', 'e', 'f']);
    });

    it('trims only once per margin (batch trimming) and stays within the bounds', function () {
      const lines = [];
      let trims = 0;
      let previousLength = 0;
      for (let i = 0; i < 1000; i++) {
        appendLogLine(lines, 'line ' + i, 100, 20);
        if (lines.length < previousLength) trims++;
        previousLength = lines.length;
        assert.ok(lines.length <= 120);
      }
      assert.ok(lines.length >= 100);
      assert.strictEqual(lines[lines.length - 1], 'line 999');
      assert.strictEqual(trims, 42); // first trim at the 121st line, then one every 21 appends: floor((999 - 120) / 21) + 1
    });

    it('mutates and returns the same array (bound to the UI)', function () {
      const lines = ['a'];
      assert.strictEqual(appendLogLine(lines, 'b', 5), lines);
    });
  });
});
