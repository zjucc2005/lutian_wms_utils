<template>
    <uni-section title="库存变更计划" type="square" class="above-uni-goods-nav" @click="debug">
        <!-- H5 -->
        <uni-row v-if="$store.state.screen_type === 'h5'" >
            <uni-col :span="4">
                <uni-group title="搜索栏" mode="card" style="margin-top: 0;" >
                    <uni-forms ref="search_form" :model="search_form" >
                        <uni-forms-item label="开始时间">
                            <uni-datetime-picker type="date" v-model="search_form.create_time_ge" />
                        </uni-forms-item>
                        <uni-forms-item label="结束时间">
                            <uni-datetime-picker type="date" v-model="search_form.create_time_le" />
                        </uni-forms-item>
                        <uni-forms-item label="操作类型">
                            <uni-data-select v-model="search_form.op_type" :localdata="op_type_options" />
                        </uni-forms-item>
                        <uni-forms-item label="物料编码">
                            <uni-easyinput v-model="search_form.material_no" trim />
                        </uni-forms-item>
                        <uni-forms-item label="物料名称">
                            <uni-easyinput v-model="search_form.material_name" trim />
                        </uni-forms-item>
                        <uni-forms-item label="规格型号">
                            <uni-easyinput v-model="search_form.material_spec" trim />
                        </uni-forms-item>
                    </uni-forms>
                    <button type="primary" size="mini" @click="search">搜索</button>
                    <button size="mini" @click="reset_search_form" class="uni-ml-5">重置</button>
                </uni-group>
            </uni-col>
            <uni-col :span="20">
                <scroll-view :scroll-top="scroll_top" @scroll="scroll" @scrolltolower="scrolltolower" scroll-y :style="{ height: scroll_height }">
                    <uni-table ref="table" stripe style="width: 100%;">
                        <uni-tr>
                            <uni-th align="center" width="30"></uni-th>
                            <uni-th align="center" width="160">创建时间</uni-th>
                            <uni-th align="center">物料编号</uni-th>
                            <uni-th align="center">物料名称</uni-th>
                            <uni-th align="center">规格型号</uni-th>
                            <uni-th align="center" width="80">操作类型</uni-th>
                            <uni-th align="center" width="60">数量</uni-th>
                            <uni-th align="center" width="80">单位</uni-th>
                            <uni-th align="center" width="120">起始库位</uni-th>
                            <uni-th align="center" width="120">目标库位</uni-th>
                            <!-- <uni-th align="center" width="80">批次</uni-th> -->
                            <uni-th align="center" width="80">状态</uni-th>
                            <uni-th align="center" width="80">操作员</uni-th>
                            <uni-th align="center" width="120">操作</uni-th>
                        </uni-tr>
                        <uni-tr v-for="(inv_plan, index) in inv_plans" :key="index">
                            <uni-td>
                                <checkbox :checked="inv_plan.checked" @click="checkbox_click" :data-id="inv_plan.FID" />
                            </uni-td>
                            <uni-td align="center">{{ formatDate(inv_plan.FCreateTime, 'yyyy-MM-dd hh:mm:ss') }}</uni-td>
                            <uni-td align="center">{{ inv_plan['FMaterialId.FNumber'] }}</uni-td>
                            <uni-td align="center">{{ inv_plan['FMaterialId.FName'] }}</uni-td>
                            <uni-td align="center">{{ inv_plan['FMaterialId.FSpecification'] }}</uni-td>
                            <uni-td align="center">
                                <view v-if="['in', 'add'].includes(inv_plan.FOpType)" class="text-primary">{{ op_type_dict[inv_plan.FOpType] }}</view>
                                <view v-if="['out', 'sub'].includes(inv_plan.FOpType)" class="text-error">{{ op_type_dict[inv_plan.FOpType] }}</view>
                                <view v-if="['mv'].includes(inv_plan.FOpType)">{{ op_type_dict[inv_plan.FOpType] }}</view>
                            </uni-td>
                            <uni-td align="center">{{ inv_plan['FOpQTY'] }}</uni-td>
                            <uni-td align="center">{{ inv_plan['FStockUnitId.FName'] }}</uni-td>
                            <uni-td align="center">{{ inv_plan['FStockLocId.FNumber'] }}</uni-td>
                            <uni-td align="center">{{ inv_plan['FDestStockLocId.FNumber'] }}</uni-td>
                            <!-- <uni-td align="center">{{ inv_plan.FBatchNo }}</uni-td> -->
                            <uni-td align="center">{{ $store.state.document_status_dict[inv_plan.FDocumentStatu] }}</uni-td>
                            <uni-td align="center">{{ inv_plan.FOpStaffNo }}</uni-td>
                            <uni-td align="center">
                                <uni-tag v-if="inv_plan.FDocumentStatu == 'A'" text="审核" type="primary" size="small" @click="submit_audit(inv_plan)" />
                                <uni-tag v-if="inv_plan.FDocumentStatu == 'A'" text="删除" type="error" size="small" @click="if_submit_delete(inv_plan)" class="uni-ml-3"/>
                            </uni-td>
                        </uni-tr>
                    </uni-table>
                </scroll-view>
            </uni-col>
        </uni-row>
        
        <!-- APP-PLUS -->
        <template v-if="$store.state.screen_type === 'app-plus'">
            <view class="above-uni-pagination">
                <uni-list>
                    <uni-list-item
                        v-for="(inv_plan, index) in inv_plans" :key="index"
                        @click="list_item_click(inv_plan)" clickable show-arrow
                        @longpress="list_item_click(inv_plan)"
                        >
                        <template #header>
                            <view class="uni-list-item__head">
                                <checkbox :checked="inv_plan.checked" @click="checkbox_click" :data-id="inv_plan.FID" />
                            </view>
                        </template>
                        <template #body>
                            <view class="uni-list-item__body">
                                <view class="title text-bold">{{ inv_plan['FMaterialId.FNumber'] }} {{ inv_plan['FMaterialId.FName'] }}</view>
                                <view class="note">
                                    <view>规格：{{ inv_plan['FMaterialId.FSpecification'] }}</view>
                                    <view>
                                        库位：<text class="loc_no">{{ inv_plan['FStockLocId.FNumber'] }}</text>
                                        <template v-if="inv_plan['FDestStockLocId.FNumber']">
                                            <text class="text-primary uni-mx-3">>></text>
                                            <text class="loc_no">{{ inv_plan['FDestStockLocId.FNumber'] }}</text>
                                        </template>
                                        
                                    </view>
                                    <view>时间：{{ formatDate(inv_plan.FCreateTime, 'yyyy-MM-dd hh:mm:ss') }}</view>
                                </view>
                            </view>
                        </template>
                        <template #footer>
                            <view class="uni-list-item__foot">
                                <view class="op_qty">
                                    <view v-if="['in', 'add'].includes(inv_plan.FOpType)" class="text-primary">{{ op_type_dict[inv_plan.FOpType] }}</view>
                                    <view v-if="['out', 'sub'].includes(inv_plan.FOpType)" class="text-error">{{ op_type_dict[inv_plan.FOpType] }}</view>
                                    <view v-if="['mv'].includes(inv_plan.FOpType)">{{ op_type_dict[inv_plan.FOpType] }}</view>
                                    <view>{{ inv_plan['FOpQTY'] }} {{ inv_plan['FStockUnitId.FName'] }}</view>
                                </view>
                                <text :class="[inv_plan.disabled ? 'text-error' : 'text-primary']">{{ inv_plan.status }}</text>
                            </view>
                        </template>
                    </uni-list-item>
                </uni-list>
            </view>
        </template>
    </uni-section>
    
    <view class="uni-pagination-wrapper">
        <uni-pagination
            :total="total" 
            :current="page" 
            :page-size="per_page" 
            show-icon
            @change="change_page"
        />
    </view>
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
    import { InvPlan } from '@/utils/model'
    import { formatDate, play_audio_prompt, sleep } from '@/utils'
    // #ifdef H5
    import { pdf_template_inv_plans_in } from '@/gen_pdf'
    // #endif
    
    export default {
        props: {
            t: {
                type: String
            }
        },
        data() {
            return {
                inv_plans: [],
                total: 2000,
                page: 1,
                per_page: 50,
                scroll_top: 0,
                // #ifdef H5
                    scroll_height: 'calc(100vh - 187px)',
                // #endif
                // #ifdef APP-PLUS
                    scroll_height: `calc(100vh - ${187 - store.state.system_info.statusBarHeight}px)`,
                // #endif
                search_form: {
                    create_time_ge: '',
                    create_time_le: '',
                    op_type: '',
                    material_no: '',
                    material_name: '',
                    material_spec: ''
                },
                op_type_dict: InvPlan.FOpTypeEnum,
                goods_nav: {
                    options: [
                        { icon: 'checkbox', text: '全选' }
                    ],
                    button_group: [
                        { text: '批量审核', backgroundColor: store.state.goods_nav_color.blue, color: '#fff' }
                    ]
                }
            }
        },
        mounted() {
            this.load_inv_plans()
        },
        computed: {
            op_type_options() {
                return Object.getOwnPropertyNames(this.op_type_dict).map(x => {
                    return { value: x, text: this.op_type_dict[x] }
                })
            }  
        },
        methods: {
            formatDate,
            debug() {
                this.$logger.info('>>>', this.$data)
            },
            change_page(e) {
                this.page = e.current
                this.scroll_top = 0
                uni.pageScrollTo({ scrollTop: 0, duration: 0 })
                this.load_inv_plans()
            },
            goods_nav_click(e) {
                if (e.index === 0) this.check_all() // btn:全选
            },
            goods_nav_button_click(e) {
                if (e.index === 0) this.submit_batch_audit() // btn:审核确认
                if (e.index === 1) this.preview_pdf() // btn: 预览PDF
            },
            reset_search_form() {
                this.search_form = {}
                this.search()
            },
            scroll(e) {
                this.scroll_top = e.detail.scrollTop
            },
            scrolltolower(e) {
                uni.showToast({ icon: 'none', title: '已经到底了' })
            },
            search() {
                this.page = 1
                this.load_inv_plans()
            },
            search_dialog_confirm() {
                this.search()
                this.$refs.search_dialog.close()
            },
            check_all() {
                let checked_all = !this.inv_plans.find(inv_plan => !inv_plan.disabled && !inv_plan.checked)
                this.inv_plans.forEach(inv_plan => {
                    if (!inv_plan.disabled) inv_plan.checked = !checked_all
                })
            },
            checkbox_click(e) {
                let inv_plan = this.inv_plans.find(x => x.FID == e.target.dataset.id)
                if (inv_plan && !inv_plan.disabled) {
                    inv_plan.checked = !inv_plan.checked
                }
            },
            list_item_click(inv_plan) {
                if (inv_plan.FDocumentStatu == 'A') {
                    uni.showActionSheet({
                        itemList: ['审核', '删除'],
                        success: (e) => {
                            if (e.tapIndex === 0) this.submit_audit([inv_plan])
                            if (e.tapIndex === 1) this.submit_delete(inv_plan)
                        }
                    })
                }
            },
            // #ifdef H5
            preview_pdf() {
                let inv_plans = this.inv_plans.filter(x => x.checked)
                if (inv_plans.length === 0) inv_plans = this.inv_plans 
                let url = pdf_template_inv_plans_in(inv_plans)
                window.open(`#/pages/my/preview_pdf?url=${url}`, 'newWindow', 'width=800') // 打开小窗口
            },
            // #endif
            if_submit_delete(inv_plan) {
                uni.showModal({
                    title: '删除',
                    content: '是否确定删除?',
                    success: (res) => {
                        if (res.confirm) this.submit_delete(inv_plan)
                    },
                    fail: (err) => {}
                })
            },
            async load_inv_plans() {
                let options = { FStockId: store.state.cur_stock.FStockId, FDocumentStatu: 'A' }
                if (this.search_form.create_time_ge) options.FCreateTime_ge = this.search_form.create_time_ge
                if (this.search_form.create_time_le) options.FCreateTime_le = this.search_form.create_time_le
                if (this.search_form.op_type) options.FOpType = this.search_form.op_type
                if (this.search_form.material_no) options['FMaterialId.FNumber_lk'] = this.search_form.material_no
                if (this.search_form.material_name) options['FMaterialId.FName_lk'] = this.search_form.material_name
                if (this.search_form.material_spec) options['FMaterialId.FSpecification_lk'] = this.search_form.material_spec
                let meta = { page: this.page, per_page: this.per_page, order: 'FID ASC' }
                
                uni.showLoading({ title: 'Loading', mask: true })
                this.total = await InvPlan.count(options)
                let res = await InvPlan.query(options, meta)
                this.inv_plans = []
                for (let d of res.data) {
                    this.inv_plans.push({ ...d, checked: false })
                }
                uni.hideLoading()
            },
            async submit_audit(inv_plan) {
                try {
                    if (this.is_calling) return
                    this.is_calling = true
                    if (store.state.cur_staff.FNumber.startsWith('JJ')) {
                        uni.showToast({ icon: 'none', title: '无权限' })
                        return
                    }
                    uni.showLoading({ title: 'Loading', mask: true })
                    if (inv_plan.FDocumentStatu == 'C') return;
                    if (inv_plan.FDocumentStatu == 'A') await InvPlan.submit([inv_plan.FID]);
                    await InvPlan.audit([inv_plan.FID])
                    await InvPlan.execute(inv_plan)
                    await this.load_inv_plans()
                    uni.showToast({ title: '操作成功', mask:true })
                } catch (err) {
                    // console.log('err', err)
                } finally {
                    this.is_calling = false
                    uni.hideLoading()
                }
            },
            async submit_batch_audit() {
                try{
                    if (this.is_calling) return
                    this.is_calling = true
                    if (store.state.cur_staff.FNumber.startsWith('JJ')) {
                        uni.showToast({ icon: 'none', title: '无权限' })
                        return
                    }
                    let inv_plans = this.inv_plans.filter(x => x.checked)
                    if (inv_plans.length === 0) {
                        uni.showToast({ icon: 'none', title: '未选择任何条目' }); return;
                    } 
                    uni.showLoading({ title: 'Loading', mask: true })
                    for (let inv_plan of inv_plans) {
                        if (inv_plan.FDocumentStatu == 'C') continue;
                        if (inv_plan.FDocumentStatu == 'A') await InvPlan.submit([inv_plan.FID]);
                        await InvPlan.audit([inv_plan.FID])
                        await InvPlan.execute(inv_plan)
                        await sleep(100)
                    }
                    await this.load_inv_plans()
                    uni.showToast({ title: '操作成功', mask:true })
                } catch (err) {
                    
                } finally {
                    this.is_calling = false
                    uni.hideLoading()
                }
            },
            async submit_delete(inv_plan) {
                if (store.state.cur_staff.FNumber.startsWith('JJ')) {
                    uni.showToast({ icon: 'none', title: '无权限' })
                    return
                }
                if (inv_plan.FDocumentStatu == 'A') {
                    uni.showLoading({ title: 'Loading', mask: true })
                    let res = await InvPlan.delete([inv_plan.FID])
                    uni.hideLoading()
                    if (res.data.Result.ResponseStatus.IsSuccess) {
                        play_audio_prompt('delete')
                        this.load_inv_plans()
                    } else {
                        uni.showToast({ icon: 'none', title: res.data.Result.ResponseStatus.Errors[0]?.Message })
                    }
                } else {
                    uni.showToast({ icon: 'error', title: '非法单据状态' })
                }
            }
        }
    }
</script>

<style lang="scss" scoped>
    .cc-list-scroll {
        width: 100%;
        overflow-x: auto;
        height: calc(100vh - 187px);
    }
    .uni-table-tr::v-deep {
        .uni-table-th {
            color: $uni-text-color;
        }
        .uni-table-td {
            padding: 4px 5px;
        }
    }
    .uni-group--card::v-deep {
        overflow: visible;
    }
    .uni-list::v-deep {
        .uni-list--border-bottom {
            display: none;
        }
    }
    .uni-forms::v-deep {
        .uni-forms-item {
            margin-bottom: 10px;
        }
    }
</style>

