<template>
    <uni-list v-if="$store.state.role == 'nrj_pln'">
        <uni-list-item title="计划订单查询"
            :extra-icon="{ color: '#007bff', size: '24', type: 'calendar' }" show-extra-icon
            @click="link_to('/pages/k3cloud/pln/plan_order/search')" clickable show-arrow/>
        <uni-list-item title="生产订单领用查询"
            :extra-icon="{ color: '#007bff', size: '24', type: 'paperplane' }" show-extra-icon
            @click="link_to('/pages/k3cloud/prd/mo/receive_search')" clickable show-arrow/>
        <uni-list-item title="在途订单"
            :extra-icon="{ color: '#007bff', size: '24', type: 'map' }" show-extra-icon
            @click="link_to('/pages/k3cloud/pln/inv_analysis')" clickable show-arrow/>
        <uni-list-item title="物料清单反查（查顶层）"
            :extra-icon="{ color: '#007bff', size: '24', type: 'search' }" show-extra-icon
            @click="link_to('/pages/k3cloud/pln/bom_find_ancestors')" clickable show-arrow/>
        <uni-list-item title="跑单脚本"
            :extra-icon="{ color: '#007bff', size: '24', type: 'pyq' }" show-extra-icon
            @click="link_to('/pages/k3cloud/pln/plan_analysis')" clickable show-arrow/>
        <uni-list-item title="物料需求梳理（生产订单领用&在途订单）"
            :extra-icon="{ color: '#007bff', size: '24', type: 'pyq' }" show-extra-icon
            @click="link_to('/pages/k3cloud/pln/inv_analysis_plus')" clickable show-arrow/>
        <uni-list-item title="物料批改（安全库存）"
            :extra-icon="{ color: '#dd524d', size: '24', type: 'compose' }" show-extra-icon
            @click="link_to('/pages/k3cloud/pln/material_batch_update_lite')" clickable show-arrow/>
        <uni-list-item title="物料批改" v-if="can_edit"
            :extra-icon="{ color: '#dd524d', size: '24', type: 'compose' }" show-extra-icon
            @click="link_to('/pages/k3cloud/pln/material_batch_update')" clickable show-arrow/>
        <uni-list-item title="物料清单批改" v-if="can_edit"
            :extra-icon="{ color: '#dd524d', size: '24', type: 'compose' }" show-extra-icon
            @click="link_to('/pages/k3cloud/pln/bom_batch_update')" clickable show-arrow/>
        <uni-list-item title="采购订单批改"
            :extra-icon="{ color: '#dd524d', size: '24', type: 'compose' }" show-extra-icon
            @click="link_to('/pages/k3cloud/pln/po_batch_update')" clickable show-arrow/>
        <uni-list-item title="金蝶库存明细汇总"
            :extra-icon="{ type: 'star-filled', size: '24', color: '#007bff' }" show-extra-icon
            @click="link_to('/pages/operation/statistics/stk_inv_summary')" clickable show-arrow />
    </uni-list>
    <uni-list v-if="$store.state.role == 'nrj_admin'">
        <uni-list-item title="物料批改（郑洪专用）" v-if="can_edit"
            :extra-icon="{ color: '#dd524d', size: '24', type: 'compose' }" show-extra-icon
            @click="link_to('/pages/k3cloud/pln/material_batch_update_zh')" clickable show-arrow/>
    </uni-list>
</template>

<script>
    import store from '@/store'
    import { link_to } from '@/utils'
    export default {
        data() {
            return {
                // can_edit: false,
                
                can_edit: ['沈佳妮', '郑洪'].includes(store.state.cur_staff.FName) 
            }
        },
        methods: {
            link_to,
        }
    }
</script>

<style>

</style>
