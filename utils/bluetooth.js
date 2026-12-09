/**
 * 封装蓝牙设备连接和打印
 */
import store from '@/store'
import { sleep } from '@/utils'
import { encodeGBK } from '@/utils/encode'

const CodeText = {
    0: '正常',
    '-1': '已连接',
    10000: '未初始化蓝牙适配器',
    10001: '当前蓝牙适配器不可用',
    10002: '没有找到指定设备',
    10003: '连接失败',
    10004: '没有找到指定服务',
    10005: '没有找到指定特征值',
    10006: '当前连接已断开',
    10007: '当前特征值不支持此操作',
    10008: '其余所有系统上报的异常',
    10009: 'Android 系统特有，系统版本低于 4.3 不支持 BLE',
    10010: '已连接',
    10011: '配对设备需要配对码',
    10012: '连接超时',
    10013: '连接 deviceId 为空或者是格式不正确'
}

const openBluetoothAdapter = async () => {
    // #ifdef H5
        uni.showModal({
            title: '提示',
            content: `初始化蓝牙模块失败\n${CodeText[10000]}\ncode: ${10000}`
        })
        console.log(`>>> 初始化蓝牙模块失败\n${CodeText[10000]}\ncode: ${10000}`)
        return Promise.reject({ errMsg: 'openBluetoothAdapter:fail not init', code: 10000 })
    // #endif
    uni.openBluetoothAdapter({
        success: res => {
            console.log('>>> 初始化蓝牙模块成功')
            Promise.resolve({ errMsg: res.errMsg })
        },
        fail: err => {
            uni.showModal({
                title: '提示',
                content: `初始化蓝牙模块失败\n${CodeText[err.code]}\ncode: ${err.code}`
            })
            console.log(`>>> 初始化蓝牙模块失败\n${CodeText[err.code]}\ncode: ${err.code}`)
            Promise.reject({ errMsg: err.errMsg, code: err.code })
        }
    })
}

const startBluetoothDevicesDiscovery = async () => {
    uni.startBluetoothDevicesDiscovery({
        allowDuplicatesKey: false,  // 是否允许重复上报同一设备
        interval: 0,  // 上报设备的间隔
        powerLevel: 'medium', // 扫描模式，越高扫描越快，也越耗电
        success: res => {
            console.log('>>> 开始搜寻附近的蓝牙设备')
            Promise.resolve({ errMsg: res.errMsg })
        },
        fail: err => {
            uni.showModal({
                title: '提示',
                content: `搜寻附近的蓝牙设备失败\n${CodeText[err.code]}\ncode: ${err.code}`
            })
            console.log(`>>> 搜寻附近的蓝牙设备失败\n${CodeText[err.code]}\ncode: ${err.code}`)
            Promise.reject({ errMsg: err.errMsg, code: err.code })
        }
    })
}

const stopBluetoothDevicesDiscovery = async () => {
    uni.stopBluetoothDevicesDiscovery({
        success: res => {
            console.log('>>> 停止搜寻蓝牙设备')
            Promise.resolve({ errMsg: res.errMsg })
        },
        fail: err => {
            uni.showModal({
                title: '提示',
                content: `停止搜寻蓝牙设备失败\n${CodeText[err.code]}\ncode: ${err.code}`
            })
            console.log(`>>> 停止搜寻蓝牙设备失败\n${CodeText[err.code]}\ncode: ${err.code}`)
            Promise.reject({ errMsg: err.errMsg, code: err.code })
        }
    })
}

// 建立BLE连接
const createBLEConnection = async (device) => {
    uni.createBLEConnection({
        deviceId: device.deviceId,
        timeout: 10000,
        success: res => {
            console.log('>>> 创建BLE连接成功', res)
            store.commit('set_bluetooth_device', device)
            uni.showToast({ title: 'BLE连接成功' })
            Promise.resolve({ errMsg: res.errMsg })
        },
        fail: err => {
            uni.showModal({
                title: '提示',
                content: `创建BLE连接失败\n${CodeText[err.code]}\ncode: ${err.code}`
            })
            console.log(`>>> 创建BLE连接失败\n${CodeText[err.code]}\ncode: ${err.code}`)
            Promise.reject({ errMsg: err.errMsg, code: err.code })
        }
    })
}

// 断开BLE连接
const closeBLEConnection = async (device) => {
    uni.closeBLEConnection({
        deviceId: device.deviceId,
        success: res => {
            console.log('>>> 断开BLE连接成功')
            Promise.resolve({ errMsg: res.errMsg })
        },
        fail: err => {
            console.log(`>>> 断开BLE连接失败\n${CodeText[err.code]}\ncode: ${err.code}`)
            Promise.resolve()
        }
    })
}

// 获取蓝牙设备列表，打开选择界面
const getBluetoothDevices = async () => {
    await openBluetoothAdapter()
    await startBluetoothDevicesDiscovery()
    store.commit('init_bluetooth_devices')
    uni.onBluetoothDeviceFound((devices) => {
        console.log('>>> 搜寻到新的蓝牙设备', devices)
        store.commit('add_bluetooth_devices', devices.devices)
    })
}

// 连接蓝牙设备
const connectBluetoothDevice = async (device) => {
    // 如果存在历史连接，先断开，否则可能会导致同一设备存在多个连接实例
    if (store.state.bluetooth_device.deviceId) {
        await closeBLEConnection(store.state.bluetooth_device)
    }
    // 建立BLE连接
    await createBLEConnection(device)
    // 获取BLE设备服务和特征值 
    // await getBLEDeviceServices()
}

const getBLEDeviceServices = async () => {
    uni.getBLEDeviceServices({
        deviceId: store.state.bluetooth_device.deviceId,
        success: res => {
            // console.log('>>> getBLEDeviceServices succ:', res)
            const service = res.services.find(svc => svc.uuid.toUpperCase().startsWith('0000FF10')); // 常见打印服务UUID
            if (service) {
                getBLEDeviceCharacteristics(store.state.bluetooth_device.deviceId, service.uuid); // 获取特征值
            } else {
                uni.showModal({
                    title: '提示',
                    content: 'getBLEDeviceServices fail: service not found'
                })
                Promise.reject()
            }
        }
    })
}

const getBLEDeviceCharacteristics = async (deviceId, serviceId) => {
    uni.getBLEDeviceCharacteristics({
        deviceId,
        serviceId,
        success: res => {
            const characteristic = res.characteristics.find(char => char.properties.write); // 查找支持写入的特征
            if (characteristic) {
                let info = { deviceId, serviceId, characteristicId: characteristic.uuid }
                // console.log('>>> getBLEDeviceCharacteristics succ:', info)
                store.commit('set_ble_device_info', info)
                Promise.resolve(info)
            } else {
                uni.showModal({
                    title: '提示',
                    content: 'getBLEDeviceCharacteristics fail: characteristic not found'
                })
                Promise.reject()
            }
        }
    })
}

const printBLE = async (bytes) => {
    // 每次打印前判断设备连接状态
    let valid = await checkConnection()
    if (!valid) return
    // 如果传字符串，则转成字节
    if (typeof bytes === 'string') {
        bytes = encodeGBK(bytes)
    }
    // 获取BLE设备服务和特征值
    await getBLEDeviceServices()
    await sleep(200)
    let i = 0
    while (i < bytes.length) {
        let array_buffer = bytes.slice(i, i + 20) // 分包发送，MTU = 20
        await writeBLECharacteristicValue(array_buffer)
        await sleep(100) // 防止高并发写入失败，间隔100ms
        i += 20
    }
}

// 判断蓝牙设备是否连接
const checkConnection = async () => {
    let conn_status = true
    let deviceId = store.state.bluetooth_device.deviceId
    if (!deviceId) {
        uni.showModal({ title: '提示', content: '打印机未连接' })
        conn_status = false
        return conn_status
    }
    uni.getConnectedBluetoothDevices({
        success(res) {
            let isConnected = res.devices.some(d => d.deviceId === deviceId)
            if (!isConnected) {
                store.commit('set_bluetooth_device', {})
                store.commit('set_ble_device_info', {})
                uni.showModal({ title: '提示', content: '打印机已断开，请重新连接' })
                conn_status = false
                // Promise.resolve(false)
            }
        },
        fail(err) {
            uni.showModal({ title: '提示', content: '打印机连接状态查询失败' })
            conn_status = false
        }
    })
    return conn_status
}

const writeBLECharacteristicValue = async (array_buffer) => {
    uni.writeBLECharacteristicValue({
        deviceId: store.state.ble_device_info.deviceId,
        serviceId: store.state.ble_device_info.serviceId,
        characteristicId: store.state.ble_device_info.characteristicId,
        value: array_buffer,
        success: res => {
            // console.log('writeBLE succ:', array_buffer);
            Promise.resolve(res)
        },
        fail: err => {
            console.error('writeBLE fail:', err);
            Promise.reject(err)
        }
    })
}

export {
    getBluetoothDevices,
    connectBluetoothDevice,
    stopBluetoothDevicesDiscovery,
    printBLE
}