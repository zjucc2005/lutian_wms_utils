<template>
    <uni-section :title="breadcrumb_stockname()" type="square" title-color="#dd524d" @click="$logger.info('>>>', this.$data)">
        <view class="container">
            <uni-forms 
                ref="form"
                :model="form"
                :rules="form_rules"
                label-position="top"
                label-width="80px"
                err-show-type="modal"
                :border="true"
                >
                <uni-forms-item label="物料编码" name="material_no">
                    <template #label>
                        <view style="display: flex; justify-content: space-between;">
                            <view class="uni-forms-item__label">物料编码</view>
                            <view v-if="material" class="text-grey" style="flex: 1; text-align: right;">{{ material?.FName ? [material?.FName, material?.FSpecification].join('; ') : '' }}</view>
                        </view>
                    </template>
                    <uni-easyinput 
                        v-model="form.material_no"
                        trim="both"
                        @change="handle_material_no_change"
                        @clear="handle_material_no_change"
                        :clearable="false"
                        :input-border="false">
                        <template #left>
                            <template v-if="material.FMaterialId">
                                <uni-icons v-if="material.FForbidStatus == 'A' && material.FDocumentStatus == 'C'" type="checkbox-filled" size="24" color="#67c23a"></uni-icons>
                                <uni-icons v-else type="clear" size="24" color="#dd524d"></uni-icons>
                            </template>
                            <template v-else>
                                <uni-icons v-if="form.material_no" type="help-filled" size="24" color="#c0c4cc"></uni-icons>
                            </template>
                        </template>
                    </uni-easyinput>
                </uni-forms-item>
                <uni-forms-item label="库位号" name="loc_no">
                    <template #label>
                        <view style="display: flex; justify-content: space-between;">
                            <view class="uni-forms-item__label">库位号</view>
                            <view class="text-grey" style="flex: 1; text-align: right;">{{ $store.state.stock_locs.find(x => x.FNumber == form.loc_no.toUpperCase())?.FRemark }}</view>
                        </view>
                    </template>
                    <uni-easyinput v-model="form.loc_no" trim="both" :clearable="false" :input-border="false">
                        <template #left>
                            <uni-icons v-if="form.loc_no && $store.state.stock_locs.some(x => x.FNumber == form.loc_no.toUpperCase() && x.FForbidStatus == 'A')" type="checkbox-filled" size="24" color="#67c23a"></uni-icons>
                            <uni-icons v-else-if="form.loc_no" type="clear" size="24" color="#dd524d"></uni-icons>
                        </template>
                    </uni-easyinput>
                </uni-forms-item>
                <uni-forms-item label="出库数量" name="qty">
                    <uni-easyinput ref="form_qty" v-model="form.qty" type="number" :clearable="false" :input-border="false">
                        <template #left>
                            <uni-icons v-if="form.qty && form.qty > 0" type="checkbox-filled" size="24" color="#67c23a"></uni-icons>
                            <uni-icons v-else-if="form.qty" type="help-filled" size="24" color="#c0c4cc"></uni-icons>
                        </template>
                        <template #right>
                            <text class="easyinput-suffix-text">{{ material?.['FBaseUnitId.FName'] || 'Pcs' }}</text>
                        </template>
                    </uni-easyinput>
                </uni-forms-item>
            </uni-forms>
        </view>
    </uni-section>
    
    <uni-section title="操作日志" type="square" sub-title="保留最近5条" class="above-uni-goods-nav">
        <uni-list>
            <uni-list-item
                v-for="(inv_plan, index) in inv_plans"
                :key="index"
                @click="if_cancel(inv_plan.FID)" clickable
                show-arrow
                >
                <template #body>
                    <view class="uni-list-item__body">
                        <view class="title">{{ formatDate(inv_plan.FCreateTime, 'yyyy-MM-dd hh:mm:ss') }} >> 出库成功</view>
                        <view class="note">
                            <view>物料编码：{{ inv_plan['FMaterialId.FNumber'] }} [{{ inv_plan['FMaterialId.FName'] }}]</view>
                            <view>库位号：{{ inv_plan['FStockLocId.FNumber'] }}</view>
                            <view>出库数量：{{ inv_plan['FOpQTY'] }} {{ inv_plan['FStockUnitId.FName'] }}</view>
                        </view>
                    </view>
                </template>
                <template #footer>
                    <!-- <text class="uni-list-item-right-text">{{ inv_plan.status }}</text> -->
                </template>
            </uni-list-item>
        </uni-list>
    </uni-section>
        
    <view class="uni-goods-nav-wrapper">
        <uni-goods-nav 
            :options="goods_nav.options" 
            :button-group="goods_nav.button_group"
            :fill="$store.state.goods_nav_fill"
            @click="goods_nav_click"
            @button-click="goods_nav_button_click"
        />
    </view>
</template>

<script>
    import store from '@/store'
    import scan_code from '@/utils/scan_code'
    import { StockLoc, BdMaterial, Inv, InvPlan } from '@/utils/model'
    import { breadcrumb_stockname, formatDate, play_audio_prompt } from '@/utils'
    
    export default {
        data() {
            return {
                broadcast_receiver: null,
                material: {},
                invs: [],
                inv_plans: [],
                new_inv_plans: [],
                form: {
                    material_no: '',
                    loc_no: '',
                    qty: null
                },
                form_rules: {
                    material_no: {
                        rules: [
                            { required: true, errorMessage: '物料编码不能为空' },
                            {
                                validateFunction: (rule, value, data, callback) => {
                                    if (!this.material.FMaterialId) return callback('物料编码不存在')
                                    if (this.material.FForbidStatus != 'A') return callback('物料编码被禁用')
                                    if (this.material.FDocumentStatus != 'C') return callback('物料编码未审核')
                                }
                            }
                        ]
                    },
                    loc_no: {
                        rules: [
                            { required: true, errorMessage: '库位号不能为空' },
                            {
                                validateFunction: (rule, value, data, callback) => {
                                    let stock_loc = store.state.stock_locs.find(x => x.FNumber == value.toUpperCase())
                                    if (!stock_loc) return callback('库位号不存在')
                                    if (stock_loc.FForbidStatus == 'B') return callback('库位号不可用')
                                }
                            }
                        ]
                    },
                    qty: {
                        rules: [
                            { required: true, errorMessage: '出库数量不能为空' },
                            { 
                                validateFunction: (rule, value, data, callback) => {
                                    if (value <= 0) return callback('出库数量必须大于0')
                                }
                            } 
                        ]
                    }
                },
                goods_nav: {
                    options: [
                        { icon: 'clear', text: '清空' }
                    ],
                    button_group: [
                        { text: '扫码', backgroundColor: store.state.goods_nav_color.red, color: '#fff' },
                        { text: '提交出库', backgroundColor: store.state.goods_nav_color.blue, color: '#fff' }
                    ]
                }
            }
        },
        onShow() {
            // #ifdef APP-PLUS
            this.reg_broadcast_receiver()
            // #endif
            setTimeout(_ => {
                uni.setNavigationBarColor({
                    frontColor: '#ffffff',
                    backgroundColor: '#dd524d',
                    animation: {
                        duration: 0,
                        timingFunc: 'linear'
                    }
                })
            }, 0)
        },
        mounted() {
            // 每次进入加载最新库位数据
            this.load_stock_locs()
            this.load_inv_plans()
        },
        computed: {
            sum_inv_qty() {
                let res = 0
                for (let inv of this.invs) res += inv.qty
                return res
            },
            sum_allocate_qty() {
                let res = 0
                for (let inv of this.invs) res += inv.allocate_qty
                return res
            }
        },
        methods: {
            breadcrumb_stockname,
            formatDate,
            // operations
            goods_nav_click(e) {
                if (e.index === 0) this.reset_form()
            },
            goods_nav_button_click(e) {
                if (e.index === 0) this.scan_code() // btn:扫码
                if (e.index === 1) this.submit_outbound() // btn:提交
            },
            scan_code() {
                scan_code().then(res => {
                    this.handle_scan_code(res.result)
                }).catch(err => {
                    uni.showToast({ icon: 'none', title: err })
                })
            },
            // functions
            handle_material_no_change() {
                if (this.form.material_no) {
                    this.load_material()
                } else {
                    this.material = {}
                }
            },
            handle_scan_code(text) {
                if (text.includes('||')) {
                    this.form.material_no = text.split('||')[1]
                    this.handle_material_no_change()
                } else if (text.includes('-') && !text.includes('.')) {
                    this.form.loc_no = text
                } else {
                    this.form.material_no = text
                    this.handle_material_no_change()
                }
            },
            if_cancel(inv_log_id) {
                uni.showActionSheet({
                    itemList: ['回退'],
                    success: (e) => {
                        if (e.tapIndex === 0) this.submit_cancel(inv_log_id)
                    }
                })
            },
            reset_form() {
                this.form = { material_no: '', loc_no: '', qty: null }
                this.material = {}
            },
            // calls
            async load_stock_locs() {
                uni.showLoading({ title: 'Loading' })
                let data = await StockLoc.get_all()
                uni.hideLoading()
                store.commit('set_stock_locs', data)
            },
            async load_material() {
                if (this.material.FNumber == this.form.material_no) return // 减少接口调用
                let res = await BdMaterial.query(
                    { FNumber: this.form.material_no, FUseOrgId: store.state.cur_stock.FUseOrgId },
                    { fields: ["FMaterialId", "FName", "FNumber", "FSpecification", "FBaseUnitId.FName", 'FDocumentStatus', 'FForbidStatus'] })
                if (res.data.length) {
                    this.material = res.data[0]
                } else {
                    this.material = {}
                }
            },
            // 加载库存明细
            async load_invs() {
                let inv_res = await Inv.query({
                    FStockId: store.state.cur_stock.FStockId,
                    'FMaterialId.FNumber': this.form.material_no,
                    'FStockLocId.FNumber': this.form.loc_no
                }, { order: 'FBatchNo ASC' })
                let invs = []
                for (let d of inv_res.data) {
                    invs.push({
                        id: d['FID'],
                        material_id: d['FMaterialId'],
                        material_no: d['FMaterialId.FNumber'],
                        loc_no: d['FStockLocId.FNumber'],
                        batch_no: d['FBatchNo'],
                        qty: d['FQty'],
                        allocate_qty: 0
                    })
                }
                let plan_res = await InvPlan.query({
                    FStockId: store.state.cur_stock.FStockId,
                    'FMaterialId.FNumber': this.form.material_no,
                    'FStockLocId.FNumber': this.form.loc_no,
                    FDocumentStatu: 'A',
                    FOpType_in: ['out', 'mv', 'sub']
                })
                for (let d of plan_res.data) {
                    let inv = invs.find(x => x.batch_no == d.FBatchNo)
                    if (inv) {
                        inv.allocate_qty += d.FOpQTY
                    }
                }
                this.invs = invs
            },
            // 加载最新5条操作
            async load_inv_plans() {
                let res = await InvPlan.query({
                    FStockId: store.state.cur_stock.FStockId,
                    FDocumentStatu: 'A',
                    FOpType: 'out',
                    FOpStaffNo: store.state.cur_staff.FNumber
                }, { page: 1, per_page: 5, order: 'FCreateTime DESC' })
                this.inv_plans = res.data
            },
            async submit_outbound() {
                try {
                    if (this.is_calling) return
                    this.is_calling = true
                    this.form.loc_no = this.form.loc_no.toUpperCase()
                    await this.$refs.form.validate()
                    
                    uni.showLoading({ title: 'Loading', mask: true })
                    await this.load_invs()
                    if (this.sum_inv_qty - this.sum_allocate_qty < this.form.qty) {
                        uni.showModal({ title: '提示', content: `库存不足\n库存数量：${this.sum_inv_qty}\n已分配数量：${this.sum_allocate_qty}\n当前分配出库数量：${this.form.qty}` }); return;
                    }
                    
                    let rest_qty = Number(this.form.qty) // 剩余出库数量
                    for (let inv of this.invs) {
                        if (rest_qty <= 0) break // 分配完毕
                        if (inv.qty - inv.allocate_qty <= 0) continue
                        let op_qty = Math.min(rest_qty, inv.qty - inv.allocate_qty)
                        let inv_plan = new InvPlan({
                            FOpType: 'out',
                            FStockId: store.state.cur_stock.FStockId,
                            FStockLocNo: inv.loc_no,
                            FMaterialId: inv.material_id,
                            FOpQTY: op_qty,
                            FBatchNo: inv.batch_no,
                            FOpStaffNo: store.state.cur_staff.FNumber
                        })
                        this.new_inv_plans.push(inv_plan)
                        inv.allocate_qty += op_qty
                        rest_qty -= op_qty
                    }
                    // 统一分配操作序号，统一提交保存，防重复提交
                    for (let i = 0; i < this.new_inv_plans.length; i++) {
                        await this.new_inv_plans[i].save()
                    }
                    play_audio_prompt('success')
                    this.load_inv_plans()
                    // this.after_save(res)
                    this.reset_form()
                    uni.hideLoading()
                } catch (err) {
                    // console.log('err', err) 
                } finally {
                    this.is_calling = false
                    this.new_inv_plans = []
                    uni.hideLoading()
                }
            },
            async submit_cancel(inv_plan_id) {
                try {
                    if (this.is_calling) return
                    this.is_calling = true
                    let res = await InvPlan.delete([inv_plan_id])
                    this.load_inv_plans()
                    // this.after_cancel(inv_plan_id)
                    uni.showToast({ title: '回退成功' })
                } catch (err) {
                    
                } finally {
                    this.is_calling = false
                }
            },
            // #ifdef APP-PLUS
            // Broadcast receiver
            reg_broadcast_receiver() {
                let main = plus.android.runtimeMainActivity()
                main.unregisterReceiver(store.state.broadcast_receiver)
                let IntentFilter = plus.android.importClass('android.content.IntentFilter')
                let filter = new IntentFilter()
                filter.addAction(store.state.android_intent_action)
                let receiver = plus.android.implements('io.dcloud.feature.internal.reflect.BroadcastReceiver', {
                    onReceive: (content, intent) => {
                        plus.android.importClass(intent)
                        let code = intent.getStringExtra(store.state.android_intent_string_label)
                        this.$logger.info('>>> broadcast:', code)
                        play_audio_prompt('laser_scan')
                        this.handle_scan_code(code)
                    }
                })
                store.commit('set_broadcast_receiver', receiver)
                main.registerReceiver(receiver, filter)
                this.$logger.info(`>>> main.registerReceiver:${this.route}`, receiver)
            },
            // #endif
        }
    }
</script>

<style lang="scss" scoped>    
    .uni-section::v-deep {
        .uni-section-header__decoration {
            background-color: #dd524d;
        }
    }
    
    .uni-forms::v-deep {
        .uni-forms-item--border {
            border-bottom: 1px solid #cacaca;
            border-top: none;
            &.is-first-border {
                border-top: 1px solid #cacaca;
            }
        }
        .uni-forms-item__label {
            font-size: $uni-font-size-lg;
            color: $uni-text-color;
            height: 26px;
        }
    }
    
    .uni-easyinput::v-deep {
        .uni-input-input {
            font-size: 30px;
            text-align: right;
        }
    }
</style>
