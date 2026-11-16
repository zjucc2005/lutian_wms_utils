<template>
    <uni-section title="附近的蓝牙设备" type="square" @click="debug" sub-title="正在搜寻..." sub-title-color="#007aff">
        <uni-list>
            <uni-list-item v-for="(device, index) in $store.state.bluetooth_devices" :key="index"
                @click="connect(device)" clickable show-arrow>
                <template #body>
                    <view class="uni-list-item__body">
                        <view class="title">{{ device.name }}</view>
                    </view>
                </template>
            </uni-list-item>
        </uni-list>
    </uni-section>
</template>

<script>
    import store from '@/store'
    // #ifdef APP-PLUS
    import { getBluetoothDevices, connectBluetoothDevice, stopBluetoothDevicesDiscovery } from '@/utils/bluetooth'
    // #endif
    export default {
        data() {
            return {
                bluetooth_devices: []
            }
        },
        onLoad() {
            getBluetoothDevices()
        },
        onUnload() {
            // 停止搜寻蓝牙设备
            stopBluetoothDevicesDiscovery()
        },
        mounted() {
        },
        methods: {
            debug() {
                this.$logger.info('>>> this.$data', this.$data)
                this.$logger.info('>>> this.$store', store.state.bluetooth_devices)
            },
            async connect(device) {
                try {
                    uni.showLoading({ title: '正在连接', mask: true })
                    await connectBluetoothDevice(device)
                    uni.hideLoading()
                    uni.navigateBack()
                } catch (err) {
                    console.log('connect err', err)
                }
            }
        }
    }
</script>

<style>
           
</style>
