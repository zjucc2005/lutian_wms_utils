<template>
    <view>
        <uni-list v-if="$store.state.device_type == 'h5'">
            <!--
            <uni-list-item title="标签DEMO"
                :show-extra-icon="true"
                :extra-icon="{ color: '#007aff', size: '24', type: 'image' }"
                @click="link_to('/pages/operation/print/demo')" clickable show-arrow />
            -->
            <!-- <uni-list-item title="蓝牙打印DEMO"
                :extra-icon="{ color: '#007aff', size: '24', type: 'image' }" show-extra-icon
                @click="link_to('/pages/operation/print/bluetooth_demo')" clickable show-arrow /> -->
            <uni-list-item title="生成物料标签（Excel批量导入）"
                :extra-icon="{ color: '#007aff', size: '24', type: 'map' }" show-extra-icon
                @click="link_to('/pages/operation/print/material_label_by_import')" clickable show-arrow />
            <uni-list-item title="生成物料标签（收料通知单）"
                :extra-icon="{ color: '#007aff', size: '24', type: 'map' }" show-extra-icon
                @click="link_to('/pages/operation/print/material_label_by_cgsl')" clickable show-arrow />
            <uni-list-item title="生成库位标签（Excel批量导入）"
                :extra-icon="{ color: '#007aff', size: '24', type: 'location' }" show-extra-icon
                @click="link_to('/pages/operation/print/loc_label_by_import')" clickable show-arrow />
            <uni-list-item title="生成《物流拣选单》"
                :extra-icon="{ color: '#007aff', size: '24', type: 'list' }" show-extra-icon
                @click="link_to('/pages/operation/print/mo_picking')" clickable show-arrow />
            <uni-list-item title="生成《物料状态确认表》"
                :extra-icon="{ color: '#007aff', size: '24', type: 'list' }" show-extra-icon
                @click="link_to('/pages/operation/print/mo_confirming')" clickable show-arrow />
            <uni-list-item title="生成《生产投料汇总》"
                :extra-icon="{ color: '#007aff', size: '24', type: 'list' }" show-extra-icon
                @click="link_to('/pages/operation/print/prd_issue_mtrl')" clickable show-arrow />
        </uni-list>
        <uni-list v-if="$store.state.device_type == 'app-plus'">
            <uni-list-item title="打印物料标签（蓝牙）"
                :extra-icon="{ color: '#007aff', size: '24', type: 'map' }" show-extra-icon
                @click="link_to('/pages/operation/print/material_label_by_ble')" clickable show-arrow />
        </uni-list>
    </view>
</template>

<script>
    import { link_to } from '@/utils'
    export default {
        data() {
            return {
            }
        },
        methods: {
            link_to
        }
    }
</script>

<style>

</style>
