import { PermissionsAndroid, Platform } from 'react-native'

/**
 * Request BLE permissions for Android.
 * Android 12+ (API 31+): BLUETOOTH_SCAN, BLUETOOTH_CONNECT
 * Android 11 and below: ACCESS_FINE_LOCATION (required for BLE scanning)
 */
export async function ensureBlePermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true
  }

  const sdkVersion = Number(Platform.Version)

  if (sdkVersion >= 31) {
    // Android 12+
    const result = await PermissionsAndroid.requestMultiple([
      'android.permission.BLUETOOTH_SCAN' as any,
      'android.permission.BLUETOOTH_CONNECT' as any,
    ])

    return (
      result['android.permission.BLUETOOTH_SCAN'] ===
        PermissionsAndroid.RESULTS.GRANTED &&
      result['android.permission.BLUETOOTH_CONNECT'] ===
        PermissionsAndroid.RESULTS.GRANTED
    )
  }

  // Android 11 and below: need location permission for BLE scanning
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  )

  return result === PermissionsAndroid.RESULTS.GRANTED
}
