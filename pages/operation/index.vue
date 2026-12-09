<template>
    <!-- 自制组件，自适应窗口变化 -->
    <cc-grid>
        <template v-for="(nav, index) in navs" :key="index">
            <cc-grid-item v-if="$store.state.role == 'su' || nav.permission.includes($store.state.role) || (nav.permission.includes('all') && $store.state.role != 'guest')" @click="nav.action">
                <view class="grid-item-box">
                    <image :src="nav.icon_path" mode="widthFix" class="grid-item-icon"></image>
                    <text class="grid-item-text">{{ nav.name }}</text>
                </view>
            </cc-grid-item>
        </template>
    </cc-grid>
    
    <!-- 仓库选择组件 -->
    <uni-popup ref="nav_dialog" type="dialog" style="z-index: 1000;">
        <uni-popup-dialog
            type="error"
            title="切换仓库"
            cancelText="关闭"
            @close="nav_dialog_close"
            @confirm="nav_dialog_confirm"
            :before-close="true"
            :style="{ width: $store.state.system_info.windowWidth - 20 + 'px', minWidth: '360px', maxWidth: '1200px' }"
            >
            <uni-forms ref="nav_form" :model="nav_form" :rules="nav_form_rules" style="width: 100%;">
                <uni-forms-item label="仓库" name="stock_id">
                    <uni-data-picker
                        ref="stock_id_picker"
                        v-model="nav_form.stock_id"
                        :localdata="nav_form.bd_stock_opts"
                        popup-title="请选择所属仓库"
                        />
                </uni-forms-item>
            </uni-forms>
        </uni-popup-dialog>
    </uni-popup>
    
    <!-- 库区选择组件 -->
    <uni-popup ref="area_dialog" type="dialog" style="z-index: 1000;">
        <uni-popup-dialog
            type="error"
            title="切换库区"
            cancelText="关闭"
            @close="area_dialog_close"
            @confirm="area_dialog_confirm"
            :before-close="true"
            :style="{ width: $store.state.system_info.windowWidth - 20 + 'px', minWidth: '360px', maxWidth: '1200px' }"
            >
            <uni-forms ref="area_form" :model="area_form" :rules="area_form_rules" style="width: 100%;">
                <uni-forms-item label="库区" name="stock_id">
                    <uni-data-select v-model="area_form.area" :localdata="area_form.area_opts" />
                </uni-forms-item>
            </uni-forms>
        </uni-popup-dialog>
    </uni-popup>
    
</template>

<script>
    import store from '@/store'
    import { link_to, play_audio_prompt } from '@/utils'
    import { Enum, StockLoc } from '@/utils/model'
    import scan_code from '@/utils/scan_code'
    import ccGrid from '@/components/cc-grid/cc-grid.vue'
    import ccGridItem from '@/components/cc-grid/cc-grid-item.vue'
    export default {
        components: {
            ccGrid, ccGridItem
        },
        data() {
            return {
                // 导航界面信息
                navs: [
                    {
                        name: '入库计划', permission: ['wh_admin'], icon_path: '/static/icon/nav_stock_in.png',
                        action: () => { link_to('/pages/operation/inbound/v2/index') }
                    },
                    {
                        name: '入库', permission: ['nrj_admin'], icon_path: '/static/icon/nav_scan_in.png',
                        action: () => { link_to('/pages/operation/inbound/index') }
                    },
                    {
                        name: '入库', permission: ['nrj_zx'], icon_path: '/static/icon/nav_scan_in.png',
                        action: () => {
                            if (store.state.cur_stock.FName == '3-机架焊接半成品库') {
                                link_to('/pages/operation/inbound/plan_new')
                            } else {
                                uni.showToast({ icon: 'error', title: '非法仓库' })
                            }
                        }
                    },
                    // {
                    //     name: '入库扫码(tmp)', permission: ['nrj_admin'], icon_path: '/static/icon/nav_scan_in_warn.png',
                    //     action: () => { link_to('/pages/operation/inbound/v1/easy') }
                    // },
                    {
                        name: '出库计划', permission: ['wh_admin'], icon_path: '/static/icon/nav_stock_out.png',
                        action: () => { link_to('/pages/operation/outbound/v2/index') }
                    },
                    {
                        name: '库内调拨Depre', permission: ['nrj_admin'], icon_path: '/static/icon/nav_scan_move.png',
                        action: () => { link_to('/pages/operation/move/unpack') }
                    },
                    {
                        name: '出库', permission: ['nrj_admin'], icon_path: '/static/icon/nav_scan_out.png',
                        action: () => { link_to('/pages/operation/outbound/index') }
                    },
                    {
                        name: '出库', permission: ['nrj_zx'], icon_path: '/static/icon/nav_scan_out_danger.png',
                        action: () => {
                            if (store.state.cur_stock.FName == '3-机架焊接半成品库') {
                                link_to('/pages/operation/outbound/plan_new')
                            } else {
                                uni.showToast({ icon: 'error', title: '非法仓库' })
                            }
                        }
                    },
                    // {
                    //     name: '出库Depre', permission: ['nrj_admin'], icon_path: '/static/icon/nav_scan_out.png',
                    //     action: () => { link_to('/pages/operation/outbound/unpack') }
                    // },
                    {
                        name: '库存调整', permission: ['wh_admin', 'nrj_admin'], icon_path: '/static/icon/nav_stock_move.png',
                        action: () => { link_to('/pages/operation/move/v2/index') }
                    },
                    {
                        name: '库存调整', permission: ['nrj_zx'], icon_path: '/static/icon/nav_stock_move.png',
                        action: () => { link_to('/pages/operation/move/v2/plan_new') }
                    },
                    {
                        name: '库存变更审核', permission: ['nrj_zx'], icon_path: '/static/icon/nav_bill_check_violet.png',
                        action: () => { link_to('/pages/operation/inv_plan/audit') }
                    },
                    {
                        name: '库存查询', permission: ['wh_admin', 'wh_nx', 'nrj_admin', 'nrj_zx'], icon_path: '/static/icon/nav_stock_search_violet.png',
                        action: () => { link_to('/pages/operation/inv/index') }
                    },
                    // {
                    //     name: '库存查询（旧）', permission: ['wh_admin', 'wh_nx', 'nrj_admin',], icon_path: '/static/icon/nav_stock.png',
                    //     action: () => { link_to('/pages/operation/manage/invs') }
                    // },
                    // {
                    //     name: '库位管理', permission: ['all'], icon_path: '/static/icon/nav_stock_loc.png',
                    //     action: () => { link_to('/pages/operation/manage/locs') }
                    // },
                    {
                        name: '库位管理', permission: ['all'], icon_path: '/static/icon/nav_stock_loc_violet.png',
                        action: () => { link_to('/pages/operation/stock_loc/index') }
                    },
                    // {
                    //     name: '库位报警', permission: ['wh_staff'], icon_path: '/static/icon/nav_stock_warn.png',
                    //     action: () => { link_to('/pages/operation/manage/locs') }
                    // },
                    {
                        name: '容器库存管理', permission: ['nrj_admin'], icon_path: '/static/icon/nav_box_open.png',
                        action: () => { link_to('/pages/operation/container/index') }
                    },
                    {
                        name: '物料查询', permission: ['all'], icon_path: '/static/icon/nav_layer.png',
                        action: () => { link_to('/pages/operation/material/index') }
                    },
                    // {
                    //     name: 'BOM查询', permission: ['all'], icon_path: '/static/icon/nav_tree_node.png',
                    //     action: () => { link_to('/pages/k3cloud/eng_bom/show') }
                    // },
                    // {
                    //     name: '配件查询', permission: ['default'], icon_path: '/static/icon/nav_tree_node.png',
                    //     action: () => { link_to('/pages/operation/material/search_parts') }
                    // },
                    {
                        name: '出库查询', permission: ['wh_nx'], icon_path: '/static/icon/nav_truck.png',
                        action: () => { link_to('/pages/operation/outbound/v2/search') }
                    },
                    {
                        name: '操作日志', permission: ['wh_admin', 'nrj_admin', 'nrj_zx'], icon_path: '/static/icon/nav_list_search.png',
                        action: () => { link_to('/pages/operation/list/index') }
                    },
                    {
                        name: '统计', permission: ['wh_admin', 'nrj_admin'], icon_path: '/static/icon/nav_chart.png',
                        action: () => { link_to('/pages/operation/statistics/index') }
                    },
                    // {
                    //     name: '生产订单', permission: ['nrj_admin'], icon_path: '/static/icon/nav_list_move.png',
                    //     action: () => { link_to('/pages/operation/manufacture_order/index') }
                    // },
                    {
                        name: '打印', permission: ['nrj_admin'], icon_path: '/static/icon/nav_printer.png',
                        action: () => { link_to('/pages/operation/print/index') }
                    },
                    {
                        name: '记录', permission: ['all'], icon_path: '/static/icon/nav_bill_edit.png',
                        action: () => { link_to('/pages/operation/record/index') }
                    },
                    // {
                    //     name: '调试', permission: ['all'], icon_path: '/static/icon/cc_warn_active.png',
                    //     action: () => { link_to('/pages/operation/print/bluetooth_demo') }
                    // },
                    // ,
                    // {
                    //     name: '其他功能', permission: ['wh_admin'], icon_path: '/static/icon/nav_others.png',
                    //     action: () => { link_to('/pages/operation/manage/index') }
                    // }
                ],
                nav_form: {
                    stock_id: store.state.cur_stock.FStockId,
                    bd_stock_opts: store.state.bd_stock_opts
                },
                nav_form_rules: {
                    stock_id: {
                        rules: [ { required: true, errorMessage: '请选择仓库'} ]
                    }
                },
                area_form: {
                    area: store.state.cur_area?.value || '',
                    area_opts: Enum.get_area_options(store.state.cur_stock.FStockId)
                },
                area_form_rules: {
                    stock_id: {
                        area: [ { required: true, errorMessage: '请选择库区'} ]
                    }
                },
            }
        },
        onReady() {
            setTimeout(_ => {
                this.set_navbar_title()
            }, 100)
        },
        onShow(options) {
            // #ifdef APP-PLUS
            this.reg_broadcast_receiver()
            // #endif
        },
        onNavigationBarButtonTap(e) {
            if (e.index === 0) {
                this.$logger.info('this.$data', this.$data)
                if (store.state.cur_area) {
                    this.$refs.area_dialog.open()
                } else {
                    uni.showToast({ icon: 'error', title: '不可切换库区' })
                    return
                    let bd_stock_opts = []
                    for (let opt of store.state.bd_stock_opts) {
                        bd_stock_opts.push({
                            ...opt,
                            disable: opt.value != store.state.cur_stock.FUseOrgId
                        })
                    }
                    this.nav_form.bd_stock_opts = bd_stock_opts
                    this.$refs.nav_dialog.open()
                }
            }
        },
        methods: {
            handle_scan_code(text) {
                uni.navigateTo({ url: `/pages/operation/inv/search?t=${text}`})
            },
            set_navbar_title () {
                let title = store.state.cur_stock['FName']
                if (store.state.cur_area?.text) title += ` / ${store.state.cur_area.text}`
                uni.setNavigationBarTitle({ title }) // topbar显示仓库名 + 库区
            },
            nav_dialog_close() {
                this.$refs.nav_dialog.close()
            },
            nav_dialog_confirm() {
                this.$refs.nav_form.validate().then(res => {
                    let cur_stock = store.state.bd_stocks.find(d => d.FStockId === this.nav_form.stock_id)
                    store.commit('set_cur_stock', cur_stock)
                    this.set_navbar_title()
                    // 重新加载库位数据
                    StockLoc.query({ FStockId: store.state.cur_stock.FStockId }).then(res => {
                        store.commit('set_stock_locs', res.data)
                        uni.showToast({ title: "已切换仓库" })
                        play_audio_prompt('success')
                    })
                    // 清空出入库计划
                    
                    this.$refs.nav_dialog.close()
                }).catch(err => {})
            },
            area_dialog_close() {
                this.$refs.area_dialog.close()
            },
            async area_dialog_confirm() {
                try {
                    let res = await this.$refs.area_form.validate()
                    uni.showLoading({ title: 'Loading', mask: true })
                    let cur_area = this.area_form.area_opts.find(opt => opt.value === this.area_form.area)
                    store.commit('set_cur_area', cur_area)
                    this.set_navbar_title() // 设置导航栏标题
                    let data = await StockLoc.get_all() // 重新加载库位数据
                    store.commit('set_stock_locs', data)
                    uni.hideLoading()
                    play_audio_prompt('success')
                    this.$refs.area_dialog.close()
                } catch (err) { }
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
    .grid-item-box {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        
        // #ifdef H5
        &:hover {
            background-color: #f1f1f1;
            border-radius: 5px;
        }
        // #endif
        
        .grid-item-text {
            font-size: 14px;
            color: #666;
            font-weight: bold;
            line-height: 24px;
            margin-top: 10px;
            margin-bottom: -20px;
        }
        .grid-item-icon {
            width: 64px;
        }
    }

</style>