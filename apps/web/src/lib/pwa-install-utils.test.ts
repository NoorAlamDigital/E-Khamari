import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectIosUserAgent,
  resolveInstallEnvironment,
  shouldRenderInstallButton,
} from './pwa-install-utils';

test('detectIosUserAgent identifies iPhone, iPad, and iPod accurately', () => {
  assert.equal(detectIosUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)'), true);
  assert.equal(detectIosUserAgent('Mozilla/5.0 (iPad; CPU OS 17_0)'), true);
  assert.equal(detectIosUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8)'), false);
});

test('resolveInstallEnvironment prioritizes standalone, then native prompt, then guide', () => {
  assert.deepEqual(
    resolveInstallEnvironment({
      isStandalone: true,
      hasDeferredPrompt: true,
      isEmbeddedIframe: false,
      userAgent: 'Chrome/130.0',
    }),
    {
      mode: 'installed',
      isIOS: false,
      shouldShowStandaloneTabAction: false,
    }
  );

  assert.deepEqual(
    resolveInstallEnvironment({
      isStandalone: false,
      hasDeferredPrompt: true,
      isEmbeddedIframe: false,
      userAgent: 'Chrome/130.0',
    }),
    {
      mode: 'native',
      isIOS: false,
      shouldShowStandaloneTabAction: false,
    }
  );

  assert.deepEqual(
    resolveInstallEnvironment({
      isStandalone: false,
      hasDeferredPrompt: false,
      isEmbeddedIframe: true,
      userAgent: 'Chrome/130.0',
    }),
    {
      mode: 'guide',
      isIOS: false,
      shouldShowStandaloneTabAction: true,
    }
  );
});

test('shouldRenderInstallButton hides when already installed unless justInstalled', () => {
  assert.equal(shouldRenderInstallButton(false, false), true);
  assert.equal(shouldRenderInstallButton(true, false), false);
  assert.equal(shouldRenderInstallButton(true, true), true);
});
