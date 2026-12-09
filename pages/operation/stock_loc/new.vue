<template>
    <uni-section title="当前仓库" type="square"
        :sub-title="[
            $store.state.cur_stock['FUseOrgId.FName'],
            $store.state.cur_stock['FGroup.FName'] || '未分组',
            $store.state.cur_stock.FName
        ].join(' / ')"
        class="above-uni-goods-nav"
        @click="debug"
        >
        <uni-swipe-action ref="loc_no_swipe">
            <uni-swipe-action-item
                v-for="(loc_no, index) in loc_nos"
                :key="index"
                :threshold="60"
                :right-options="swipe_action_options"
                @click="swipe_action_click($event, index)"
                >
                <uni-list-item :title="loc_no.no">
                    <template v-slot:footer>
                        <view class="uni-list-item__foot">
                            <text class="status disabled">{{ loc_no.status }}</text>
                        </view>
                    </template>
                </uni-list-item>
            </uni-swipe-action-item>
        </uni-swipe-action>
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
    
    <uni-popup ref="new_dialog" type="dialog">
        <uni-popup-dialog
            type="info"
            title="批量新增"
            @close="close_new_dialog"
            @confirm="confirm_new_dialog"
            :beforeClose="true"
            style="width: 360px;"
            >
            <view class="new-form">
                <uni-data-checkbox
                    v-model="new_form.type" 
                    :localdata="[
                        { text: '标准库位', value: 'standard' },
                        { text: '地面库位', value: 'ground' },
                        { text: '独立库位', value: 'special' },
                    ]"
                    class="uni-mb-10"
                    >
                </uni-data-checkbox>
                <uni-forms ref="new_form" :model="new_form" :rules="new_form_rules">
                    <template v-if="new_form.type === 'standard'">
                        <uni-forms-item label="仓库编号" name="depot">
                            <uni-easyinput v-model="new_form.depot" trim="both" />
                        </uni-forms-item>
                        <uni-forms-item label="货架编号" name="shelf">
                            <uni-easyinput v-model="new_form.shelf" trim="both" />
                        </uni-forms-item>
                        <uni-forms-item label="总行数" name="row">
                            <uni-number-box v-model="new_form.row" :min="1" :max="99" />
                        </uni-forms-item>
                        <uni-forms-item label="总列数" name="column">
                            <uni-number-box v-model="new_form.column" :min="1" :max="99" />
                        </uni-forms-item>
                    </template>
                    <template v-if="new_form.type === 'ground'">
                        <uni-forms-item label="仓库编号" name="depot">
                            <uni-easyinput v-model="new_form.depot" trim="both" />
                        </uni-forms-item>
                        <uni-forms-item label="库区编号" name="shelf">
                            <uni-easyinput v-model="new_form.shelf" trim="both" />
                        </uni-forms-item>
                        <uni-forms-item label="总列数" name="column">
                            <uni-number-box v-model="new_form.column" :min="1" :max="99" />
                        </uni-forms-item>
                        <uni-forms-item label="总行数" name="row">
                            <uni-number-box v-model="new_form.row" :min="1" :max="99" />
                        </uni-forms-item>
                    </template>
                    <template v-if="new_form.type === 'special'">
                        <uni-forms-item label="仓库编号" name="depot">
                            <uni-easyinput v-model="new_form.depot" trim="both" />
                        </uni-forms-item>
                        <uni-forms-item label="类型" name="shelf">
                            <uni-data-select v-model="new_form.shelf" :localdata="[{ value: '拆包区', text: '拆包区' }, { value: '拣选测试', text: '拣选测试' }]"></uni-data-select>
                        </uni-forms-item>
                    </template>
                    <uni-forms-item label="示例">
                        <text class="example">{{ loc_no_example }}</text>
                    </uni-forms-item>
                </uni-forms>
            </view>
            
        </uni-popup-dialog>
    </uni-popup>
</template>

<script>
    import store from '@/store'
    import { play_audio_prompt } from '@/utils'
    import { StockLoc } from '@/utils/model'
    import scan_code from '@/utils/scan_code'
    export default {
        data() {
            return {
                loc_nos: [
                ],
                new_form: {
                    type: 'standard', // standard/ground
                    depot: '',
                    shelf: '',
                    row: 1,
                    column: 1
                },
                new_form_rules: {
                    depot: {
                        rules: [
                            { required: true, errorMessage: '仓库编号不能为空' },
                            {
                                validateFunction: (rule, value, data, callback) => {
                                    if (value.length > 5) {
                                        return callback('仓库编号不能大于5位')
                                    }
                                }
                            }
                        ]
                    },
                    shelf: {
                        rules: [
                            { required: true, errorMessage: '货架编号不能为空' },
                            {
                                validateFunction: (rule, value, data, callback) => {
                                    if (value.length > 8) {
                                        return callback('货架编号不能大于8位')
                                    }
                                }
                            }
                        ]
                    }
                },
                swipe_action_options: [
                    {
                        text: '删除',
                        style: {
                            backgroundColor: '#dd524d'
                        }
                    }
                ],
                goods_nav: {
                    options: [
                        { icon: 'trash', text: '清空' },
                        { icon: 'trash', text: '去重'}
                    ],
                    button_group: [
                        {
                            text: '扫码新增',
                            backgroundColor: store.state.goods_nav_color.red,
                            color: '#fff'
                        },
                        {
                            text: '批量新增',
                            backgroundColor: store.state.goods_nav_color.green,
                            color: '#fff'
                        },
                        {
                            text: '提交保存',
                            backgroundColor: store.state.goods_nav_color.blue,
                            color: '#fff'
                        }
                    ]
                }
            }
        },
        mounted() {
            // 地面
            // this.loc_nos = this.generate_loc_nos('3LM-QY', '3LM-QY-K', 'K', 50, 1)
            // 货架
            // this.loc_nos = this.shelf_loc_nos('3LM-CY-H09', '3LM-CY-H09', 36, 4)
            // 货架 + 位
            // this.loc_nos = this.grid_loc_nos('3LM-BC-D17', '3LM-BC-D17', 9, 5, 4)
            
            // for (let i = 26; i <= 38; i++) {
            //     this.loc_nos = this.loc_nos.concat(this.shelf_loc_nos(`3LM-QY-H${i}`, `3LM-QY-H${i}`, 16, 3))
            // }
            // 拣选区
            // this.loc_nos = [{ no: '3LM-QY-拣选区03', status: '', shelf: '3LM-QY-拣选区', x: 3, y: 1 }]
            // this.loc_nos = [{ no: '1LM-BC-供应商容器', status: '', shelf: '1LM-BC-供应商容器', x: 1, y: 1 }]
            // this.loc_nos = [
            //     { no: 'D-04-001', status: '', shelf: 'D-04', x: 14, y: 1 },
            //     { no: 'D-04-002', status: '', shelf: 'D-04', x: 14, y: 2 },
            //     { no: 'D-04-003', status: '', shelf: 'D-04', x: 14, y: 3 },
            //     { no: 'D-04-004', status: '', shelf: 'D-04', x: 13, y: 1 },
            //     { no: 'D-04-005', status: '', shelf: 'D-04', x: 13, y: 2 },
            //     { no: 'D-04-006', status: '', shelf: 'D-04', x: 13, y: 3 },
            //     { no: 'D-04-007', status: '', shelf: 'D-04', x: 12, y: 1 },
            //     { no: 'D-04-008', status: '', shelf: 'D-04', x: 12, y: 2 },
            //     { no: 'D-04-009', status: '', shelf: 'D-04', x: 12, y: 3 },
            //     { no: 'D-04-010', status: '', shelf: 'D-04', x: 11, y: 1 },
            //     { no: 'D-04-011', status: '', shelf: 'D-04', x: 11, y: 2 },
            //     { no: 'D-04-012', status: '', shelf: 'D-04', x: 11, y: 3 },
            //     { no: 'D-04-013', status: '', shelf: 'D-04', x: 10, y: 1 },
            //     { no: 'D-04-014', status: '', shelf: 'D-04', x: 10, y: 2 },
            //     { no: 'D-04-015', status: '', shelf: 'D-04', x: 10, y: 3 },
            //     { no: 'D-04-016', status: '', shelf: 'D-04', x: 9, y: 1 },
            //     { no: 'D-04-017', status: '', shelf: 'D-04', x: 9, y: 2 },
            //     { no: 'D-04-018', status: '', shelf: 'D-04', x: 9, y: 3 },
                
                // { no: 'D-04-019', status: '', shelf: 'D-04', x: 14, y: 5 },
                // { no: 'D-04-020', status: '', shelf: 'D-04', x: 14, y: 6 },
                // { no: 'D-04-021', status: '', shelf: 'D-04', x: 14, y: 7 },
                // { no: 'D-04-022', status: '', shelf: 'D-04', x: 13, y: 5 },
                // { no: 'D-04-023', status: '', shelf: 'D-04', x: 13, y: 6 },
                // { no: 'D-04-024', status: '', shelf: 'D-04', x: 13, y: 7 },
                // { no: 'D-04-025', status: '', shelf: 'D-04', x: 12, y: 5 },
                // { no: 'D-04-026', status: '', shelf: 'D-04', x: 12, y: 6 },
                // { no: 'D-04-027', status: '', shelf: 'D-04', x: 12, y: 7 },
                // { no: 'D-04-028', status: '', shelf: 'D-04', x: 11, y: 5 },
                // { no: 'D-04-029', status: '', shelf: 'D-04', x: 11, y: 6 },
                // { no: 'D-04-030', status: '', shelf: 'D-04', x: 11, y: 7 },
                // { no: 'D-04-031', status: '', shelf: 'D-04', x: 10, y: 5 },
                // { no: 'D-04-032', status: '', shelf: 'D-04', x: 10, y: 6 },
                // { no: 'D-04-033', status: '', shelf: 'D-04', x: 10, y: 7 },
                // { no: 'D-04-034', status: '', shelf: 'D-04', x: 9, y: 5 },
                // { no: 'D-04-035', status: '', shelf: 'D-04', x: 9, y: 6 },
                // { no: 'D-04-036', status: '', shelf: 'D-04', x: 9, y: 7 },
                // { no: 'D-04-037', status: '', shelf: 'D-04', x: 8, y: 5 },
                // { no: 'D-04-038', status: '', shelf: 'D-04', x: 8, y: 6 },
                // { no: 'D-04-039', status: '', shelf: 'D-04', x: 8, y: 7 },
                // { no: 'D-04-040', status: '', shelf: 'D-04', x: 7, y: 5 },
                // { no: 'D-04-041', status: '', shelf: 'D-04', x: 7, y: 6 },
                // { no: 'D-04-042', status: '', shelf: 'D-04', x: 7, y: 7 },
                
                // { no: 'D-04-043', status: '', shelf: 'D-04', x: 14, y: 9 },
                // { no: 'D-04-044', status: '', shelf: 'D-04', x: 14, y: 10 },
                // { no: 'D-04-045', status: '', shelf: 'D-04', x: 14, y: 11 },
                // { no: 'D-04-046', status: '', shelf: 'D-04', x: 13, y: 9 },
                // { no: 'D-04-047', status: '', shelf: 'D-04', x: 13, y: 10 },
                // { no: 'D-04-048', status: '', shelf: 'D-04', x: 13, y: 11 },
                // { no: 'D-04-049', status: '', shelf: 'D-04', x: 12, y: 9 },
                // { no: 'D-04-050', status: '', shelf: 'D-04', x: 12, y: 10 },
                // { no: 'D-04-051', status: '', shelf: 'D-04', x: 12, y: 11 },
                // { no: 'D-04-052', status: '', shelf: 'D-04', x: 11, y: 9 },
                // { no: 'D-04-053', status: '', shelf: 'D-04', x: 11, y: 10 },
                // { no: 'D-04-054', status: '', shelf: 'D-04', x: 11, y: 11 },
                // { no: 'D-04-055', status: '', shelf: 'D-04', x: 10, y: 9 },
                // { no: 'D-04-056', status: '', shelf: 'D-04', x: 10, y: 10 },
                // { no: 'D-04-057', status: '', shelf: 'D-04', x: 10, y: 11 },
                // { no: 'D-04-058', status: '', shelf: 'D-04', x: 9, y: 9 },
                // { no: 'D-04-059', status: '', shelf: 'D-04', x: 9, y: 10 },
                // { no: 'D-04-060', status: '', shelf: 'D-04', x: 9, y: 11 },
                // { no: 'D-04-061', status: '', shelf: 'D-04', x: 8, y: 9 },
                // { no: 'D-04-062', status: '', shelf: 'D-04', x: 8, y: 10 },
                // { no: 'D-04-063', status: '', shelf: 'D-04', x: 8, y: 11 },
                // { no: 'D-04-064', status: '', shelf: 'D-04', x: 7, y: 9 },
                // { no: 'D-04-065', status: '', shelf: 'D-04', x: 7, y: 10 },
                // { no: 'D-04-066', status: '', shelf: 'D-04', x: 7, y: 11 },
                // { no: 'D-04-067', status: '', shelf: 'D-04', x: 6, y: 9 },
                // { no: 'D-04-068', status: '', shelf: 'D-04', x: 6, y: 10 },
                // { no: 'D-04-069', status: '', shelf: 'D-04', x: 6, y: 11 },
                // { no: 'D-04-070', status: '', shelf: 'D-04', x: 5, y: 9 },
                // { no: 'D-04-071', status: '', shelf: 'D-04', x: 5, y: 10 },
                // { no: 'D-04-072', status: '', shelf: 'D-04', x: 5, y: 11 },
                // { no: 'D-04-073', status: '', shelf: 'D-04', x: 4, y: 9 },
                // { no: 'D-04-074', status: '', shelf: 'D-04', x: 4, y: 10 },
                // { no: 'D-04-075', status: '', shelf: 'D-04', x: 4, y: 11 },
                // { no: 'D-04-076', status: '', shelf: 'D-04', x: 3, y: 9 },
                // { no: 'D-04-077', status: '', shelf: 'D-04', x: 3, y: 10 },
                // { no: 'D-04-078', status: '', shelf: 'D-04', x: 3, y: 11 },
                // { no: 'D-04-079', status: '', shelf: 'D-04', x: 2, y: 9 },
                // { no: 'D-04-080', status: '', shelf: 'D-04', x: 2, y: 10 },
                // { no: 'D-04-081', status: '', shelf: 'D-04', x: 2, y: 11 },
                // { no: 'D-04-082', status: '', shelf: 'D-04', x: 1, y: 9 },
                // { no: 'D-04-083', status: '', shelf: 'D-04', x: 1, y: 10 },
                // { no: 'D-04-084', status: '', shelf: 'D-04', x: 1, y: 11 },
                
                // { no: 'D-04-085', status: '', shelf: 'D-04', x: 14, y: 13 },
                // { no: 'D-04-086', status: '', shelf: 'D-04', x: 14, y: 14 },
                // { no: 'D-04-087', status: '', shelf: 'D-04', x: 14, y: 15 },
                // { no: 'D-04-088', status: '', shelf: 'D-04', x: 13, y: 13 },
                // { no: 'D-04-089', status: '', shelf: 'D-04', x: 13, y: 14 },
                // { no: 'D-04-090', status: '', shelf: 'D-04', x: 13, y: 15 },
                // { no: 'D-04-091', status: '', shelf: 'D-04', x: 12, y: 13 },
                // { no: 'D-04-092', status: '', shelf: 'D-04', x: 12, y: 14 },
                // { no: 'D-04-093', status: '', shelf: 'D-04', x: 12, y: 15 },
                // { no: 'D-04-094', status: '', shelf: 'D-04', x: 11, y: 13 },
                // { no: 'D-04-095', status: '', shelf: 'D-04', x: 11, y: 14 },
                // { no: 'D-04-096', status: '', shelf: 'D-04', x: 11, y: 15 },
                // { no: 'D-04-097', status: '', shelf: 'D-04', x: 10, y: 13 },
                // { no: 'D-04-098', status: '', shelf: 'D-04', x: 10, y: 14 },
                // { no: 'D-04-099', status: '', shelf: 'D-04', x: 10, y: 15 },
                // { no: 'D-04-100', status: '', shelf: 'D-04', x: 9, y: 13 },
                // { no: 'D-04-101', status: '', shelf: 'D-04', x: 9, y: 14 },
                // { no: 'D-04-102', status: '', shelf: 'D-04', x: 9, y: 15 },
                // { no: 'D-04-103', status: '', shelf: 'D-04', x: 4, y: 13 },
                // { no: 'D-04-104', status: '', shelf: 'D-04', x: 4, y: 14 },
                // { no: 'D-04-105', status: '', shelf: 'D-04', x: 4, y: 15 },
                // { no: 'D-04-106', status: '', shelf: 'D-04', x: 3, y: 13 },
                // { no: 'D-04-107', status: '', shelf: 'D-04', x: 3, y: 14 },
                // { no: 'D-04-108', status: '', shelf: 'D-04', x: 3, y: 15 },
                // { no: 'D-04-109', status: '', shelf: 'D-04', x: 2, y: 13 },
                // { no: 'D-04-110', status: '', shelf: 'D-04', x: 2, y: 14 },
                // { no: 'D-04-111', status: '', shelf: 'D-04', x: 2, y: 15 },
                // { no: 'D-04-112', status: '', shelf: 'D-04', x: 1, y: 13 },
                // { no: 'D-04-113', status: '', shelf: 'D-04', x: 1, y: 14 },
                // { no: 'D-04-114', status: '', shelf: 'D-04', x: 1, y: 15 },
                
                // { no: 'D-04-115', status: '', shelf: 'D-04', x: 14, y: 17 },
                // { no: 'D-04-116', status: '', shelf: 'D-04', x: 14, y: 18 },
                // { no: 'D-04-117', status: '', shelf: 'D-04', x: 14, y: 19 },
                // { no: 'D-04-118', status: '', shelf: 'D-04', x: 13, y: 17 },
                // { no: 'D-04-119', status: '', shelf: 'D-04', x: 13, y: 18 },
                // { no: 'D-04-120', status: '', shelf: 'D-04', x: 13, y: 19 },
                // { no: 'D-04-121', status: '', shelf: 'D-04', x: 12, y: 17 },
                // { no: 'D-04-122', status: '', shelf: 'D-04', x: 12, y: 18 },
                // { no: 'D-04-123', status: '', shelf: 'D-04', x: 12, y: 19 },
                // { no: 'D-04-124', status: '', shelf: 'D-04', x: 11, y: 17 },
                // { no: 'D-04-125', status: '', shelf: 'D-04', x: 11, y: 18 },
                // { no: 'D-04-126', status: '', shelf: 'D-04', x: 11, y: 19 },
                // { no: 'D-04-127', status: '', shelf: 'D-04', x: 10, y: 17 },
                // { no: 'D-04-128', status: '', shelf: 'D-04', x: 10, y: 18 },
                // { no: 'D-04-129', status: '', shelf: 'D-04', x: 10, y: 19 },
                // { no: 'D-04-130', status: '', shelf: 'D-04', x: 9, y: 17 },
                // { no: 'D-04-131', status: '', shelf: 'D-04', x: 9, y: 18 },
                // { no: 'D-04-132', status: '', shelf: 'D-04', x: 9, y: 19 },
                // { no: 'D-04-133', status: '', shelf: 'D-04', x: 4, y: 17 },
                // { no: 'D-04-134', status: '', shelf: 'D-04', x: 4, y: 18 },
                // { no: 'D-04-135', status: '', shelf: 'D-04', x: 4, y: 19 },
                // { no: 'D-04-136', status: '', shelf: 'D-04', x: 3, y: 17 },
                // { no: 'D-04-137', status: '', shelf: 'D-04', x: 3, y: 18 },
                // { no: 'D-04-138', status: '', shelf: 'D-04', x: 3, y: 19 },
                // { no: 'D-04-139', status: '', shelf: 'D-04', x: 2, y: 17 },
                // { no: 'D-04-140', status: '', shelf: 'D-04', x: 2, y: 18 },
                // { no: 'D-04-141', status: '', shelf: 'D-04', x: 2, y: 19 },
                // { no: 'D-04-142', status: '', shelf: 'D-04', x: 1, y: 17 },
                // { no: 'D-04-143', status: '', shelf: 'D-04', x: 1, y: 18 },
                // { no: 'D-04-144', status: '', shelf: 'D-04', x: 1, y: 19 },
            // ]
        },
        computed: {
            loc_no_example() {
                let obj = {
                    depot: this.new_form.depot || '*',
                    shelf: this.new_form.shelf || '*',
                    column: this.new_form.column || '*',
                    row: this.new_form.row || '*'
                }
                if (this.new_form.type === 'standard') {
                    if (this.new_form.column && this.new_form.column < 10) {
                        obj.column = `0${this.new_form.column}`
                    }
                    return `${obj.depot.toUpperCase()}-${obj.shelf.toUpperCase()}-101 ~ ${obj.row}${obj.column}`
                } else if (this.new_form.type === 'ground') {
                    if (this.new_form.column && this.new_form.column < 10) {
                        obj.column = `0${this.new_form.column}`
                    }
                    if (this.new_form.row && this.new_form.row < 10) {
                        obj.row = `0${this.new_form.row}`
                    }
                    return `${obj.depot.toUpperCase()}-${obj.shelf.toUpperCase()}01-01 ~ ${obj.column}-${obj.row}`
                } else if (this.new_form.type === 'special') {
                    return `${obj.depot.toUpperCase()}-${obj.shelf.toUpperCase()}`
                } else {
                    return ''
                }
            }
        },
        methods: {
            swipe_action_click(e, list_index) {
                if (e.index === 0) {
                    this.loc_nos.splice(list_index, 1) // 删除行
                    this.$refs.loc_no_swipe.closeAll() // 复位滑动操作
                }
            },
            goods_nav_click(e) {
                if (e.index === 0) this.if_clear_loc_nos()
                if (e.index === 1) {
                    let rem = []
                    for (let obj of this.loc_nos) {
                        if (obj.status !== '已存在') rem.push(obj)
                    }
                    this.loc_nos = rem
                  // console.log('>>> rem ', rem)
                }
            },
            goods_nav_button_click(e) {
                if (e.index === 0) this.scan_code()
                if (e.index === 1) this.open_new_dialog()
                if (e.index === 2) this.if_submit_batch_save()
            },
            if_clear_loc_nos() {
                uni.showActionSheet({
                    itemList: ['清空库位号'],
                    success: (e) => {
                        if (e.tapIndex === 0) {
                            this.loc_nos = []
                            // for(let i=10;i<=26;i++) {
                            //     if (i < 10) {
                            //         this.loc_nos.push({ value: `WL02-F0${i}`, status: '' })
                            //     } else {
                            //         this.loc_nos.push({ value: `WL02-F${i}`, status: ''})
                            //     }
                            // }
                        }
                    }
                })
            },
            close_new_dialog() {
                this.new_form = { type: 'standard', depot: '', shelf: '', column: 1, row: 1 }
                this.$refs.new_dialog.close()
            },
            confirm_new_dialog() {
                this.$refs.new_form.validate().then(_ => {
                    console.log('hook >>', this.new_form.type, this.new_form.depot, this.new_form.shelf, this.new_form.column, this.new_form.row)
                    this.loc_nos = this.gen_loc_nos(this.new_form.type, this.new_form.depot, this.new_form.shelf, this.new_form.column, this.new_form.row)
                    this.close_new_dialog()
                }).catch(err => {})
            },
            open_new_dialog() {
                this.$refs.new_dialog.open()
            },
            scan_code() {
                scan_code().then(res => {
                    this.handle_scan_code(res.result)
                }).catch(err => {
                    uni.showToast({ icon: 'none', title: err })
                })
            },
            handle_scan_code(text) {
                text = text.trim().toUpperCase()
                if (text.length < 4) {
                    uni.showToast({ icon: 'none', title: '长度需大于4位' })
                } else if (this.loc_nos.find(x => x.value === text)) {
                    uni.showToast({ icon: 'none', title: '重复扫码' })
                } else {
                    this.loc_nos.push({ value: text, status: '' })
                }
            },
            if_submit_batch_save() {
                uni.showModal({
                    title: "提交保存注意事项",
                    content: '请仔细核对新增库位号，确认提交后，将会批量提交数据并保存。',
                    success: (res) => {
                        if (res.confirm) this.submit_batch_save()
                    },
                    fail: (err) => {
                    }
                })
            },
            // 提交批量保存，之后自动提交和审核
            async submit_batch_save() {
                try {
                    if (this.loc_nos.length === 0) {
                        uni.showToast({ icon: 'none', title: '没有新增库位' })
                        return
                    }
                    let loc_nos = this.loc_nos.map(x => x.no)
                    uni.showLoading({ title: 'Loading' })
                    let validate_res = await StockLoc.exist_loc_nos(loc_nos)
                    uni.hideLoading()
                    if (validate_res.status === 0) {
                        const stock_locs = this.loc_nos.map(loc_no => {
                            return new StockLoc({
                                FStockId: store.state.cur_stock.FStockId,
                                FNumber: loc_no.no,
                                FGroup: loc_no.shelf,
                                FPosX: loc_no.x,
                                FPosY: loc_no.y,
                                FPalletSpace: 1,
                                FRemark: loc_no.remark
                            })
                        })
                        uni.showLoading({ title: 'Loading' })
                        await StockLoc.batch_save(stock_locs)
                        await StockLoc.submit(loc_nos)
                        await StockLoc.audit(loc_nos)
                        uni.showToast({ title: '保存成功' })
                        play_audio_prompt('success')
                        this.loc_nos = []
                    } else if (validate_res.status === 1) {
                        uni.showToast({ icon: 'none', title: validate_res.msg })
                        this.loc_nos.forEach(x => {
                            if (validate_res.data.indexOf(x.no) > -1) x.status = '已存在' // 库位号已存在，给出提示
                        })
                    } else if (validate_res.status === -1) {
                        uni.showToast({ icon: 'none', title: validate_res.msg })
                    }
                } catch (err) { }
            },
            gen_loc_nos(type, depot, shelf, col, row) {
                if (col < 1 || col > 99) throw new Error('列数只能在1~99')
                if (row < 1 || row > 99) throw new Error('行数只能在1~99')
                let loc_nos = []
                depot = depot.toUpperCase()
                shelf = shelf.toUpperCase()
                if (type === 'standard') {
                    for (let i = 0; i < row; i++) {
                        for (let j = 0; j < col; j++) {
                            loc_nos.push({
                                no: `${depot}-${shelf}-${(i + 1) * 100 + j + 1}`,
                                status: '',
                                shelf: `${depot}-${shelf}`,
                                x: j + 1,
                                y: i + 1
                            })
                        }
                    }
                } else if (type === 'ground') {
                    for (let j = 0; j < col; j++) {
                        for (let i = 0; i < row; i++) {
                            let _i = i < 9 ? `0${i+1}` : i+1
                            let _j = j < 9 ? `0${j+1}` : j+1
                            loc_nos.push({
                                no: `${depot}-${shelf}${_j}-${_i}`,
                                status: '',
                                shelf: `${depot}-${shelf}`,
                                x: j + 1,
                                y: i + 1
                            })
                        }
                    }
                } else if (type === 'special') {
                    loc_nos.push({
                        no: `${depot}-${shelf}`,
                        status: '',
                        shelf: `${depot}-拆包区`,
                        x: shelf == '拆包区' ? 1 : 2,
                        y: 1
                    })
                }
                return loc_nos
            },
            shelf_loc_nos(prefix, group, xlist=[], ylist=[], xlen=2, ylen=2, separator='-') {
                if (typeof xlist === 'string') xlist = [xlist]
                if (typeof ylist === 'string') ylist = [ylist]
                if (typeof xlist === 'number') {
                    let _xlist = []
                    for (let i = 1; i <= xlist; i++) _xlist.push(i)
                    xlist = _xlist
                }
                if (typeof ylist === 'number') {
                    let _ylist = []
                    for (let i = 1; i <= ylist; i++) _ylist.push(i)
                    ylist = _ylist
                }
                let loc_nos = []
                for (let i = 0; i < xlist.length; i++) {
                    for (let j = 0; j < ylist.length; j++) {
                        let x = String(xlist[i])
                        while (x.length < xlen) x = '0' + x
                        let y = String(ylist[j])
                        while (y.length < ylen) y = '0' + y
                        loc_nos.push({
                            no: `${prefix}-${x}${separator}${y}`,
                            status: '',
                            shelf: group,
                            x: i + 1,
                            y: j + 1
                        })
                    }
                }
                return loc_nos
            },
            grid_loc_nos(prefix, group, xlist=[], ylist=[], zlist=[], xlen=2, ylen=2, zlen=2, separator='-') {
                if (typeof xlist === 'string') xlist = [xlist]
                if (typeof ylist === 'string') ylist = [ylist]
                if (typeof zlist === 'string') zlist = [zlist]
                if (typeof xlist === 'number') {
                    let _xlist = []
                    for (let i = 1; i <= xlist; i++) _xlist.push(i)
                    xlist = _xlist
                }
                if (typeof ylist === 'number') {
                    let _ylist = []
                    for (let i = 1; i <= ylist; i++) _ylist.push(i)
                    ylist = _ylist
                }
                if (typeof zlist === 'number') {
                    let _zlist = []
                    for (let i = 1; i <= zlist; i++) _zlist.push(i)
                    zlist = _zlist
                }
                let loc_nos = []
                for (let i = 0; i < xlist.length; i++) {
                    for (let j = 0; j < ylist.length; j++) {
                        for (let k = 0; k < zlist.length; k++) {
                            let x = String(xlist[i])
                            while (x.length < xlen) x = '0' + x
                            let y = String(ylist[j])
                            while (y.length < ylen) y = '0' + y
                            let z = String(zlist[k])
                            while (z.length < zlen) z = '0' + z
                            
                            loc_nos.push({
                                no: [prefix, x, y, z].join(separator),
                                status: '',
                                shelf: group,
                                x: zlist.length * i + k + 1,
                                y: j + 1
                            })
                        }
                    }
                }
                return loc_nos
            },
            // 库位号格式, 仓库, 库区, x, y, z, pos
            // 生成库位号方法, 前缀 + x * y
            generate_loc_nos(prefix, group, xlist=[], ylist=[], xlen=2, ylen=2, separator='') {
                if (typeof xlist === 'string') xlist = [xlist]
                if (typeof ylist === 'string') ylist = [ylist]
                if (typeof xlist === 'number') {
                    let _xlist = []
                    for (let i = 1; i <= xlist; i++) _xlist.push(i)
                    xlist = _xlist
                }
                if (typeof ylist === 'number') {
                    let _ylist = []
                    for (let i = 1; i <= ylist; i++) _ylist.push(i)
                    ylist = _ylist
                }
                console.log('xlist', xlist)
                console.log('ylist', ylist)
                let loc_nos = []
                for (let i = 0; i < xlist.length; i++) {
                    for (let j = 0; j < ylist.length; j++) {
                        let x = String(xlist[i])
                        while (x.length < xlen) x = '0' + x
                        let y = String(ylist[j])
                        while (y.length < ylen) y = '0' + y
                        loc_nos.push({
                            no: `${prefix}-${[x,y].join('')}`,
                            status: '',
                            shelf: group,
                            x: j % 10 + 1,
                            y: i + 1 + Math.floor(j / 10)
                        })
                    }
                }
                return loc_nos
            },
            debug() {
                console.log('this.$data', this.$data)
            }
        }
    }
</script>

<style lang="scss">
    .new-form {
        flex: 1;
        .example {
            line-height: 35px;
            font-weight: bold;
        }
    }
</style>
