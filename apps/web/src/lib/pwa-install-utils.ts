export type InstallActionMode = 'installed' | 'native' | 'guide';

export interface InstallEnvironmentInput {
  isStandalone: boolean;
  hasDeferredPrompt: boolean;
  isEmbeddedIframe: boolean;
  userAgent: string;
}

export interface InstallModeResult {
  mode: InstallActionMode;
  isIOS: boolean;
  shouldShowStandaloneTabAction: boolean;
}

export function detectIosUserAgent(userAgent: string): boolean {
  return /iphone|ipad|ipod/i.test(userAgent);
}

export function resolveInstallEnvironment(
  input: InstallEnvironmentInput
): InstallModeResult {
  const isIOS = detectIosUserAgent(input.userAgent);
  if (input.isStandalone) {
    return {
      mode: 'installed',
      isIOS,
      shouldShowStandaloneTabAction: false,
    };
  }
  if (input.hasDeferredPrompt) {
    return {
      mode: 'native',
      isIOS,
      shouldShowStandaloneTabAction: false,
    };
  }
  return {
    mode: 'guide',
    isIOS,
    shouldShowStandaloneTabAction: input.isEmbeddedIframe,
  };
}

export function shouldRenderInstallButton(
  isInstalled: boolean,
  justInstalled: boolean
): boolean {
  if (justInstalled) return true;
  return !isInstalled;
}
