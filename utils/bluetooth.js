/**
 * 封装蓝牙设备连接和管理
 */
import store from '@/store'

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
            console.log('>>> 创建BLE连接成功')
            store.commit('set_bluetooth_printer', device)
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

const closeBLEConnection = (device) => {
    return new Promise((resolve, reject) => {
        uni.closeBLEConnection({
            deviceId: device.deviceId,
            success: res => {
                console.log('>>> 断开BLE连接成功')
            },
            fail: err => {
                uni.showModal({
                    title: '提示',
                    content: `断开BLE连接失败\n${CodeText[err.code]}\ncode: ${err.code}`
                })
                console.log(`>>> 断开BLE连接失败\n${CodeText[err.code]}\ncode: ${err.code}`)
                reject({ errMsg: err.errMsg, code: err.code })
            }
        })
    })
}


// 获取蓝牙设备列表，打开选择界面
const getBluetoothDevices = async () => {
    openBluetoothAdapter()
    .then(res => startBluetoothDevicesDiscovery())
    .then(res => {
        store.commit('init_bluetooth_devices')
        uni.onBluetoothDeviceFound((devices) => {
            console.log('>>> 搜寻到新的蓝牙设备', devices)
            store.commit('add_bluetooth_devices', devices.devices)
            // console.log(ab2hex(devices[0].advertisData))
        })
    })
}

const connectBluetoothPrinter = async (device) => {
    // 如果存在历史连接，先断开，否则可能会导致同一设备存在多个连接实例
    if (store.state.bluetooth_printer.deviceId) {
        await closeBLEConnection(store.state.bluetooth_printer)
    }
    // 建立BLE连接
    await createBLEConnection(device)
    // 停止搜寻蓝牙设备
    stopBluetoothDevicesDiscovery()
}

export {
    getBluetoothDevices,
    connectBluetoothPrinter
}