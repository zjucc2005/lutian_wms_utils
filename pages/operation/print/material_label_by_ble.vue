<template>
    <uni-list>
        <uni-list-item title="连接蓝牙打印机"
            :note="$store.state.bluetooth_device.deviceId ? $store.state.bluetooth_device.name : ''"
            :extra-icon="{ type: $store.state.bluetooth_device.deviceId ? 'checkbox-filled' : 'clear', size: '24', color: $store.state.bluetooth_device.deviceId ? '#4cd964' : '#dd524d' }" show-extra-icon
            @click="set_bluetooth_device" clickable show-arrow />
    </uni-list>
    
    <uni-section v-if="!material.id" title="查询物料" type="square" @click="debug">
        <view class="container">
            <uni-forms ref="form" :model="search_form" labelWidth="70px">
                <uni-forms-item label="物料编码" name="material_no">
                    <uni-easyinput v-model="search_form.material_no" trim="both"/>
                </uni-forms-item>
                <uni-forms-item label="物料名称" name="material_name">
                    <uni-easyinput v-model="search_form.material_name" trim="both"/>
                </uni-forms-item>
                <uni-forms-item label="规格型号" name="material_spec">
                    <uni-easyinput v-model="search_form.material_spec" trim="both"/>
                </uni-forms-item>
                <button @click="search" type="primary">
                    <uni-icons type="search" color="#fff"></uni-icons> 搜索
                </button>
            </uni-forms>
        </view>
    </uni-section>
    
    <uni-section v-if="material.id" title="标签信息" type="square" @click="debug">
        <uni-list class="cc-list">
            <uni-list-item title="物料编码" :right-text="material.no" />
            <uni-list-item title="物料名称" :right-text="material.name" />
            <uni-list-item title="规格型号" :right-text="material.spec" />
        </uni-list>
        <view class="container">
            <button @click="print_label" type="primary" class="uni-mt-5">
                <uni-icons type="checkmarkempty" color="#fff"></uni-icons> 打印
            </button>
            
            <button @click="reset" class="uni-mt-5">
                <uni-icons type="closeempty"></uni-icons> 返回
            </button>
        </view>
    </uni-section>
    
    <!-- 搜索候选列表 -->
    <uni-drawer ref="search_drawer" :width="$store.state.drawer_width">
        <scroll-view scroll-y style="height: 100%;" @touchmove.stop>
            <uni-section :title="`搜索结果 ${bd_materials.length} 条`" type="square" sub-title="最多展示50条搜索结果">
                <template v-slot:right>
                    <view class="uni-section__right">
                        <uni-icons type="closeempty" size="24" color="#333" @click="$refs.search_drawer.close()"/>
                    </view>
                </template>
                <uni-list>
                    <uni-list-item v-for="(material, index) in bd_materials" :key="index"
                        @click="select_material(material)" clickable show-arrow>
                        <template #body>
                            <view class="uni-list-item__body">
                                <view class="title text-bold">{{ material.no }} {{ material.name }}</view>
                                <view class="note">
                                    <view>{{ material.spec }}</view>
                                </view>
                            </view>
                        </template>
                    </uni-list-item>
                </uni-list>
            </uni-section>
        </scroll-view>
    </uni-drawer>
</template>

<script>
    import store from '@/store'
    import { link_to, sleep } from '@/utils'
    import { BdMaterial } from '@/utils/model'
    import { printBLE } from '@/utils/bluetooth'
    
    export default {
        data() {
            return {
                material: {},
                search_form: {
                    material_no: '',
                    material_name: '',
                    material_spec: ''
                },
                bd_materials: []
            }
        },
        methods: {
            link_to,
            debug() {
                this.$logger.info('>>>', this.$data)
            },
            reset() {
                this.search_form = { material_no: '', material_name: '', material_spec: '' }
                this.material = {}
            },
            set_bluetooth_device() {
                // #ifdef H5
                    uni.showToast({ icon: 'none', title: 'PC端不支持蓝牙打印' })
                    return
                // #endif
                link_to('/pages/my/bluetooth_device')
            },
            // 物料模糊匹配
            async search() {
                if (!this.search_form.material_no && !this.search_form.material_name && !this.search_form.material_spec) return
                let options = { FUseOrgId: 1 }
                if (this.search_form.material_no) options.FNumber_lk = this.search_form.material_no
                if (this.search_form.material_name) options.FName_lk = this.search_form.material_name
                if (this.search_form.material_spec) options.FSpecification_lk = this.search_form.material_spec
                let meta = { fields: ["FMaterialId", "FName", "FNumber", "FSpecification"], per_page: 50, order: 'FNumber ASC' }
                uni.showLoading({ title: 'Loading' })
                let res = await BdMaterial.query(options, meta)
                uni.hideLoading()
                if (res.data.length) {
                    this.bd_materials = []
                    for (let d of res.data) {
                        this.bd_materials.push({ id: d.FMaterialId, no: d.FNumber, name: d.FName, spec: d.FSpecification })
                    }
                    this.$refs.search_drawer.open()
                } else {
                    uni.showToast({ icon: 'none', title: '无匹配结果' })
                }
            },
            select_material(material) {
                this.material = material
                this.$refs.search_drawer.close()
            },
            async print_label() {
                try { 
                    if (!this.material.id) return
                    if (!store.state.bluetooth_device.deviceId) {
                        uni.showToast({ icon: 'error', title: '打印机未连接' })
                        return
                    }
                    let spec = []
                    for (let i = 0; i < this.material.spec.length; i += 20) {
                        spec.push(this.material.spec.slice(i, i + 20))
                    }
                    let cmd = [
                        '! 0 203 203 800 1',
                        'PW 560',
                        'B QR 24 24 M 2 U 16',
                        `M0A,${this.material.no}`,
                        'ENDQR',
                        'ML 40',
                        'T 7 0 24 520',
                        this.material.no,
                        this.material.name,
                        ...spec,
                        'ENDML',
                        'FORM',
                        'PRINT',
                        ''
                    ].join('\r\n')
                    // console.log('>>> cmd', cmd)
                    uni.showLoading({ title: '发送中...', mask: true })
                    printBLE(cmd)
                    this.reset()
                } catch (err) {
                    //
                } finally {
                    await sleep(3000)
                    uni.hideLoading()
                }
            }
        }
    }
</script>

<style>
           
</style>
