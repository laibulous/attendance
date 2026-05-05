/**
 * Web Bluetooth Service
 *
 * The Web Bluetooth API requires a user gesture (button click) to open the
 * device chooser. Once the teacher selects a device it is remembered for the
 * session. We never need to pair/connect — we only read the device.id and
 * device.name that the browser exposes after the user picks it.
 *
 * For attendance scanning we use requestLEScan (Chrome flag) if available,
 * falling back to repeated requestDevice calls with acceptAllDevices:true to
 * collect nearby device IDs.
 */

export const isBluetoothSupported = () =>
  typeof navigator !== 'undefined' && 'bluetooth' in navigator;

/**
 * Ask the teacher to select a student's device via the browser picker.
 * Returns { deviceId, deviceName } or throws.
 */
export const pickStudentDevice = async () => {
  if (!isBluetoothSupported()) throw new Error('Web Bluetooth is not supported in this browser.');

  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
  });

  return {
    deviceId: device.id,
    deviceName: device.name || 'Unknown Device',
  };
};

/**
 * Scan for nearby Bluetooth devices.
 *
 * Strategy A (preferred): navigator.bluetooth.requestLEScan — passive scan,
 * fires advertisementreceived events for each nearby device. Requires the
 * chrome://flags/#enable-experimental-web-platform-features flag.
 *
 * Strategy B (fallback): requestDevice with acceptAllDevices — opens the
 * browser picker so the teacher can manually confirm which devices are present.
 * Less automatic but works without flags.
 *
 * onDeviceFound(deviceId, deviceName) is called for each discovered device.
 * Returns a stop() function.
 */
export const startPassiveScan = async (onDeviceFound) => {
  if (!isBluetoothSupported()) throw new Error('Web Bluetooth not supported.');

  // Strategy A: LE Advertisement scanning (experimental)
  if (navigator.bluetooth.requestLEScan) {
    const scan = await navigator.bluetooth.requestLEScan({ acceptAllAdvertisements: true });

    const handler = (event) => {
      onDeviceFound(event.device.id, event.device.name || 'Unknown');
    };
    navigator.bluetooth.addEventListener('advertisementreceived', handler);

    return {
      mode: 'passive',
      stop: () => {
        scan.stop();
        navigator.bluetooth.removeEventListener('advertisementreceived', handler);
      },
    };
  }

  // Strategy B: Manual picker (always available)
  // We return a stub; the UI will show a "Scan now" button the teacher taps each round.
  return { mode: 'manual', stop: () => {} };
};

/**
 * One-shot manual scan: opens the device picker, resolves with the chosen device.
 * Used in Strategy B (manual mode) where the teacher taps "Scan" each round.
 */
export const manualScanOnce = async () => {
  const device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true });
  return { deviceId: device.id, deviceName: device.name || 'Unknown Device' };
};
