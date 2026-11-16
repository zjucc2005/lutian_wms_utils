<template>
    <uni-section title="标签信息" type="square" @click="debug">
        <view class="container">
            <uni-forms ref="form" :model="form" labelWidth="70px">
                <uni-forms-item label="物料编码" name="no">
                    <uni-easyinput v-model="form.no" trim="both" />
                </uni-forms-item>
                <uni-forms-item label="物料名称" name="copies">
                    <uni-easyinput v-model="form.name" trim="both"/>
                </uni-forms-item>
                <uni-forms-item label="规格型号" name="copies">
                    <uni-easyinput v-model="form.spec" trim="both"/>
                </uni-forms-item>
                <uni-forms-item label="供应商" name="copies">
                    <uni-easyinput v-model="form.supplier" trim="both"/>
                </uni-forms-item>
                <uni-forms-item label="入库时间" name="copies">
                    <uni-easyinput v-model="form.inbound_time" trim="both"/>
                </uni-forms-item>
                
                <!-- <button @click="submit" type="primary">
                    <uni-icons type="checkmarkempt" color="#fff"></uni-icons> 生成标签
                </button> -->
            </uni-forms>   
        </view>
    </uni-section>
    
    <uni-section title="调试" type="square">
        <uni-list>
            <uni-list-item title="printBLE" @click="printBLE()" clickable show-arrow />
            <uni-list-item title="getBLEDeviceServices" @click="getBLEDeviceServices()" clickable show-arrow />
            <uni-list-item title="writeBLECharacteristicValue" @click="writeBLECharacteristicValue()" clickable show-arrow />
        </uni-list>
    </uni-section>
</template>

<script>
    import store from '@/store'
    // #ifdef H5
    import { gen_pdf_material_label } from '@/gen_pdf'
    // #endif
    import { printBLE } from '@/utils/bluetooth'
    import { sleep } from '@/utils'
    import { encodeGBK, decodeGBK } from '@/utils/encode'
    export default {
        data() {
            return {
                form: {
                    no: '1.01.14.01.0125',
                    name: '六角法兰面螺栓-大JB',
                    spec: 'GB/T5789 M6*12',
                    inbound_time: '2025-10-15',
                    supplier: '温州标二'
                },
                bluetooth_devices: [],
                deviceId: '',
                serviceId: '',
                characteristicId: ''
                // canvas_id: 'qrcode'
            }
        },
        mounted() {
            // this.test()
            console.log('>>> this', this)
            // let res = encodeGBK('hello world')
            // console.log(">>> encode", res)
            // console.log('>>> decode', decodeGBK(res))
        },
        methods: {
            debug() {
                this.$logger.info('>>> this.$data', this.$data)
                this.$logger.info('>>> this.$store', this.$store)
            },
            async getBLEDeviceServices() {
                let res = await getBLEDeviceServices()
                console.log('>>> debug res:', res)
            },
            // getBLEDeviceCharacteristics(deviceId, serviceId) {
            //     uni.getBLEDeviceCharacteristics({
            //         deviceId,
            //         serviceId,
            //         success: (res) => {
            //             console.log('>>> getBLEDeviceCharacteristics', res)
            //             const characteristic = res.characteristics.find(char => char.properties.write); // 查找支持写入的特征
            //             if (characteristic) {
            //                 console.log('>>>', deviceId, serviceId, characteristic)
            //                 this.deviceId = deviceId
            //                 this.serviceId = serviceId
            //                 this.characteristicId = characteristic.uuid
            //             }
                      
            //           // if (characteristic) {
            //           //   this.deviceId = deviceId;
            //           //   this.serviceId = serviceId;
            //           //   this.characteristicId = characteristic.uuid;
            //           //   console.log('找到可写入特征:', characteristic.uuid);
            //           // }
            //         }
            //     })
            // },
            writeBLECharacteristicValue1() {
                let command = str2bytes('hello world'); // 基础文本
                // 添加 ESC/POS 指令示例：初始化、换行、切纸
                const init = new Uint8Array([0x1B, 0x40]); // 初始化打印机
                const alignCenter = new Uint8Array([0x1B, 0x61, 0x01]); // 居中对齐
                const alignLeft = new Uint8Array([0x1B, 0x61, 0x00]); // 左对齐
                const lineFeed = new Uint8Array([0x0A]); // 换行, 走纸
                const setQrModel = new Uint8Array([0x1D, 0x28, 0x6B, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00]); //设置QR Code模型 2
                const setQrSize = new Uint8Array([0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x43, 0x06]); // 设置QR模块大小（6点/模块）
                const saveQrData = new Uint8Array([0x1D, 0x28, 0x6B, 0x0E, 0x00, 0x31, 0x50, 0x30]); // 存储 QR 数据
                const printQr = new Uint8Array([0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x51, 0x30]); // 打印QR
                const cutPaper = new Uint8Array([0x1D, 0x56, 0x41, 0x10]); // 切纸指令
                const fullCommand = new Uint8Array([
                    ...init,
                    // ...alignLeft,
                    ...str2bytes('hello world'),
                    // ...lineFeed,
                    // ...lineFeed,
                    // ...setQrModel,
                    // ...setQrSize,
                    // ...saveQrData,
                    // ...str2bytes('hello world'),
                    // ...alignCenter,
                    // ...printQr,
                    ...lineFeed,
                    ...cutPaper
                ]);
                uni.writeBLECharacteristicValue({
                    deviceId: this.deviceId,
                    serviceId: this.serviceId,
                    characteristicId: this.characteristicId,
                    // value: fullCommand.buffer,
                    value: this.gen_cpcl_data(),
                    writeType: 'writeNoResponse',
                    success: () => {
                        console.log('打印指令发送成功');
                    },
                    fail: (err) => {
                        console.error('发送失败:', err);
                    }
                });
            },
            
            async printBLE(text) {
                // let cmd = [
                //     '! 0 203 203 800 1',
                //     'PAGE-WIDTH 560',
                //     'B QR 24 24 M 2 U 16',
                //     'M0A,1.01.14.01.0125.test',
                //     'ENDQR',
                //     'T 7 0 40 520 1.01.14.01.0125',
                //     'T 24 0 40 560 六角法兰面螺栓-大JB',
                //     'T 24 0 40 600 GB/T5789 M6*12',
                //     'FORM',
                //     'PRINT',
                //     ''
                // ].join('\r\n')
                
                let cmd = [
                    '! 0 203 203 800 1',
                    'PAGE-WIDTH 560',
                    'B QR 24 24 M 2 U 16',
                    'M0A,1.01.14.01.0125.test',
                    'ENDQR',
                    'ML 40',
                    'T 7 0 24 520',
                    '1.01.14.01.0125',
                    '六角法兰面螺栓-大JB',
                    'GB/T5789 M6*12 GB/T5789 M6*12 GB/T5789 M6*12 GB/T5789 M6*12 GB/T5789 M6*12',
                    'ENDML',
                    'FORM',
                    'PRINT',
                    ''
                ].join('\r\n')
                
                printBLE(encodeGBK(cmd))
                // let i = 0
                // while (i < cmd.length) {
                //     let array_buffer = cmd.slice(i, i + 20)
                //     await this.writeBLECharacteristicValue(array_buffer)
                //     await sleep(200)
                //     i += 20
                // }
            },
            async writeBLECharacteristicValue(array_buffer) {
                uni.writeBLECharacteristicValue({
                    deviceId: this.deviceId,
                    serviceId: this.serviceId,
                    characteristicId: this.characteristicId,
                    value: array_buffer,
                    success: res => {
                        console.log('writeBLE succ:', array_buffer);
                        Promise.resolve(res)
                    },
                    fail: err => {
                        console.error('writeBLE fail:', err);
                        Promise.reject(err)
                    }
                });
            },
           
        }
    }
</script>

<style>

</style>
