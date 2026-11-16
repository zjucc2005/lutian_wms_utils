<template>
    <uni-section v-if="!supplier.FSupplierId" title="选择供应商" type="square" @click="debug">
        <view class="container">
            <uni-forms ref="search_form" :model="search_form" label-width="100">
                <uni-forms-item label="供应商名称" name="supplier_name">
                    <uni-easyinput v-model="search_form.supplier_name" trim @clear="search" />
                </uni-forms-item>
            </uni-forms>
            <button type="primary" size="mini" @click="search">搜索</button>
        </view>
    </uni-section>
    
    <template v-if="supplier.FSupplierId">
        <uni-section title="供应商信息" type="square" @click="debug">
            <uni-list class="cc-list">
                <uni-list-item title="供应商名称" :right-text="supplier.FName" />
                <uni-list-item title="供应商编码" :right-text="supplier.FNumber" />
            </uni-list>
        </uni-section>
        
        <uni-section title="出入库信息" type="square">
            <view class="op_infos_header">
                <view>物料</view>
                <view>操作类型</view>
                <view>数量</view>
            </view>
            <view v-for="(info, index) in op_infos" :key="index" :gutter="10" class="op_infos_row">
                <view class="name">
                    <view>{{ info.material_name }}</view>
                    <view class="text-sm text-grey">{{ info.material_spec }}</view>
                </view>
                <view class="op_type">
                    <uni-data-select v-model="info.op_type" :localdata="op_type_opts" />
                </view>
                <view class="qty">
                    <uni-easyinput v-model="info.qty" type="number" :style="{
                        color: { in: '#dd524d', out: '#007aff' }[info.op_type] || '#333',
                        fontWeight: 'bold'
                    }" />
                </view>
            </view>
        </uni-section>
        
        <view class="uni-goods-nav-wrapper">
            <uni-goods-nav 
                :options="goods_nav.options" 
                :button-group="goods_nav.button_group"
                :fill="$store.state.goods_nav_fill"
                @click="goods_nav_click"
                @buttonClick="goods_nav_button_click"
            />
        </view>
    </template>
    
    <!-- 搜索候选列表 -->
    <uni-drawer ref="search_drawer" :width="$store.state.drawer_width">
        <scroll-view scroll-y style="height: 100%;" @touchmove.stop>
            <uni-section :title="`搜索结果 ${supplier_opts.length} 条`" type="square" :sub-title="`最多展示${supplier_opts_limit}条搜索结果`" sub-title-color="#007aff">
                <template v-slot:right>
                    <view class="uni-section__right">
                        <uni-icons type="closeempty" size="24" color="#333" @click="$refs.search_drawer.close()"/>
                    </view>
                </template>
                <uni-list>
                    <uni-list-item
                        v-for="(supplier, index) in supplier_opts"
                        :key="index"
                        :title="supplier.FName"
                        :note="supplier.FNumber"
                        @click="set_supplier(supplier)" clickable show-arrow
                        >
                    </uni-list-item>
                </uni-list>
            </uni-section>
        </scroll-view>
    </uni-drawer>
</template>

<script>
    import store from '@/store'
    import { BdSupplier, BdMaterial, Inv, InvLog } from '@/utils/model'
    import { link_to } from '@/utils'
    export default {
        data() {
            return {
                supplier: {
                    // FName: "苏州瑞昌电子科技有限公司",
                    // FNumber: "002.06.0107",
                    // FSupplierId: 2876648
                },
                supplier_opts: [],
                supplier_opts_limit: 50,
                search_form: {
                    supplier_name: ''
                },
                op_infos: [
                    { material_id: 3510075, material_no: '2.01.06.99.0067', material_name: '塑料胶框', material_spec: '400*300*150', op_type: '', qty: 0 },
                    // { material_id: 3627808, material_no: '1.03.10.14.0207', material_name: '川字托盘', material_spec: '1200*1200*150mm', op_type: '', qty: 0 },
                    { material_id: 1900320, material_no: '1.10.01.09.0063', material_name: '塑料框', material_spec: '外形585*495*483\n内空546*456*470', op_type: '', qty: 0 }
                ],
                op_type_opts: [ { value: 'in', text: '入库' }, { value: 'out', text: '出库' } ],
                new_inv_logs: [],
                goods_nav: {
                    options: [
                        // { icon: 'clear', text: '清空', info: 0 }
                    ],
                    button_group: [
                        { text: '上一步', color: '#333', backgroundColor: store.state.goods_nav_color.light_grey },
                        { text: '提交', color: '#fff', backgroundColor: store.state.goods_nav_color.blue },
                    ]
                }
            }
        },
        methods: {
            link_to,
            debug() {
                this.$logger.info('>>>', this.$data)
                // BdMaterial.view(3627808)
                // Inv.query({ FStockId: 103416 })
                // Inv.batch_save([{ FID: 141763, FQty: 100, FProduceDate: '2026-10-30' }])
            },
            goods_nav_click(e) {
                // if (e.index === 0) this.clear()
            },
            goods_nav_button_click(e) {
                if (e.index === 0) this.reset_supplier()
                if (e.index === 1) this.submit()
            },
            reset_supplier() {
                this.supplier = {}
                this.supplier_opts = []
            },
            set_supplier(supplier) {
                this.supplier = supplier
                this.$refs.search_drawer.close()
            },
            async search() {
                this.reset_supplier()
                if (this.search_form.supplier_name) {
                    await this.load_bd_suppliers()
                    if (this.supplier_opts.length) {
                        this.$refs.search_drawer.open()
                    } else {
                        uni.showToast({ icon: 'none', title: '无匹配结果' })
                    }
                } else {
                    uni.showToast({ icon: 'none', title: '请输入供应商名称' })
                }
            },
            async submit() {
                try {
                    if (this.is_calling) return
                    this.is_calling = true
                    // validate form
                    let valid_op_infos = []
                    for (let op_info of this.op_infos) {
                        if (op_info.op_type) {
                            if (!Number.isInteger(Number(op_info.qty))) {
                                uni.showModal({ title: '提示', content: '数量请输入整数' }); return
                            }
                            if (op_info.qty <= 0) {
                                uni.showModal({ title: '提示', content: '数量必须大于0' }); return
                            }
                            valid_op_infos.push(op_info)
                        }
                    }
                    if (!valid_op_infos.length) {
                        uni.showModal({ title: '提示', content: '请输入出入库信息' }); return
                    }
                    // console.log('>>> valid_op_infos', valid_op_infos)
                    // main
                    uni.showLoading({ title: 'Loading', mask: true })
                    for (let op_info of valid_op_infos) {
                        if (op_info.op_type == 'in') {
                            let inv_log_1 = new InvLog({
                                FOpType: 'in',
                                FStockId: 103416,  // 内燃机包材辅料库
                                FStockLocNo: '1LM-BC-供应商容器',
                                FMaterialId: op_info.material_id,
                                FOpQTY: op_info.qty,
                                FBatchNo: 'default',
                                FOpStaffNo: [store.state.cur_staff.FNumber, store.state.cur_staff.FName].join(',')
                            })
                            this.new_inv_logs.push(inv_log_1)
                            let inv_log_2 = new InvLog({
                                FOpType: 'out',
                                FStockId: 103416,  // 内燃机包材辅料库
                                FStockLocNo: '1LM-BC-供应商容器',
                                FMaterialId: op_info.material_id,
                                FOpQTY: op_info.qty,
                                FBatchNo: 'default',
                                FSupplierId: this.supplier.FSupplierId,
                                FOpStaffNo: [store.state.cur_staff.FNumber, store.state.cur_staff.FName].join(',')
                            })
                            this.new_inv_logs.push(inv_log_2)
                        } else if (op_info.op_type == 'out'){
                            let inv_log_1 = new InvLog({
                                FOpType: 'out',
                                FStockId: 103416,  // 内燃机包材辅料库
                                FStockLocNo: '1LM-BC-供应商容器',
                                FMaterialId: op_info.material_id,
                                FOpQTY: op_info.qty,
                                FBatchNo: 'default',
                                FOpStaffNo: [store.state.cur_staff.FNumber, store.state.cur_staff.FName].join(',')
                            })
                            this.new_inv_logs.push(inv_log_1)
                            let inv_log_2 = new InvLog({
                                FOpType: 'in',
                                FStockId: 103416,  // 内燃机包材辅料库
                                FStockLocNo: '1LM-BC-供应商容器',
                                FMaterialId: op_info.material_id,
                                FOpQTY: op_info.qty,
                                FBatchNo: 'default',
                                FSupplierId: this.supplier.FSupplierId,
                                FOpStaffNo: [store.state.cur_staff.FNumber, store.state.cur_staff.FName].join(',')
                            })
                            this.new_inv_logs.push(inv_log_2)
                        }
                    }                    
                    // 统一分配操作序号，统一提交保存，防重复提交
                    for (let i = 0; i < this.new_inv_logs.length; i++) {
                        await this.new_inv_logs[i].save()
                    }
                    for (let op_info of this.op_infos) {
                        op_info.op_type = ''
                        op_info.qty = 0
                    }
                    uni.showModal({ title: '提示', content: '提交成功' })
                } catch (err) {
                    console.log('>>> err', err)
                } finally {
                    uni.hideLoading()
                    this.new_inv_logs = []
                    this.is_calling = false
                }
            },
            async load_bd_suppliers() {
                let options = { FUseOrgId: 1, FName_lk: this.search_form.supplier_name }
                let meta = { fields: ['FSupplierId', 'FNumber', 'FName'], order: 'FSupplierId DESC', per_page: this.supplier_opts_limit }
                let res = await BdSupplier.query(options, meta)
                for (let d of res.data) {
                    this.supplier_opts.push(d)
                }
            }
        }
    }
</script>

<style lang="scss" scoped>
    .op_infos_header {
        display: flex;
        border-bottom: 1px solid #e5e5e5;
        view {
            flex: 1;
            padding: 12px 0;
            text-align: center;
            color: #555;
            font-size: 16px;
            font-weight: bold;
        }
    }
    .op_infos_row {
        display: flex;
        border-bottom: 1px solid #e5e5e5;
        >view {
            display: flex;
            flex: 1;
            align-items: center;
            height: 60px;
        }
        .name {
            display: flex;
            flex-direction: column;
            justify-content: center;
            color: #333;
            font-size: 15px;
            >view {
                white-space: pre-line;
            }
        }
        .op_type::v-deep {
            padding: 0 5px;
            .uni-select {
                min-height: 37px;
            }
        }
        .qty {
            padding: 0 5px;
        }
    }
</style>
