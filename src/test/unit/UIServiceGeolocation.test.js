'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SERVICES_FILE = path.join(__dirname, '..', '..', 'web', 'js', 'services.js');

/** Load the UIService factory of src/web/js/services.js with a fake browser (no AngularJS needed) **/
function loadUIService() {
  const rootScope = {};
  const geoCalls = { watch: null, getCurrent: null };
  const timeouts = [];
  const factories = {};
  const geolocation = {
    watchPosition: (success, error) => (geoCalls.watch = { success, error }),
    getCurrentPosition: (success, error) => (geoCalls.getCurrent = { success, error })
  };
  const context = {
    app: { service: (name, definition) => (factories[name] = definition) },
    navigator: { geolocation },
    setTimeout: fn => timeouts.push(fn),
    console: { log: () => {}, error: () => {} },
    window: {}
  };
  vm.runInNewContext(fs.readFileSync(SERVICES_FILE, 'utf8'), context);
  const definition = factories.UIService;
  const factory = definition[definition.length - 1];
  factory.call({}, rootScope, () => {}, {}, {}, {});
  return { rootScope, geoCalls, timeouts, error: { code: 1, PERMISSION_DENIED: 1 } };
}

describe('UIService geolocation', function () {
  it('stores the position when the watch succeeds', function () {
    const { rootScope, geoCalls } = loadUIService();
    geoCalls.watch.success({ coords: { latitude: 1.5, longitude: 2.5 } });
    assert.strictEqual(rootScope.position, JSON.stringify({ latitude: 1.5, longitude: 2.5 }));
  });

  it('retries after a permission denied without throwing a ReferenceError', function () {
    const { geoCalls, timeouts, error } = loadUIService();
    geoCalls.watch.error(error);
    assert.strictEqual(timeouts.length, 1);
    assert.doesNotThrow(() => timeouts[0]());
    assert.strictEqual(typeof geoCalls.getCurrent.success, 'function');
  });

  it('stores the position when the retry succeeds', function () {
    const { rootScope, geoCalls, timeouts, error } = loadUIService();
    geoCalls.watch.error(error);
    timeouts[0]();
    geoCalls.getCurrent.success({ coords: { latitude: 3.5, longitude: 4.5 } });
    assert.strictEqual(rootScope.position, JSON.stringify({ latitude: 3.5, longitude: 4.5 }));
  });

  it('does not retry on another geolocation error', function () {
    const { geoCalls, timeouts } = loadUIService();
    geoCalls.watch.error({ code: 2, PERMISSION_DENIED: 1 });
    assert.strictEqual(timeouts.length, 0);
  });
});
