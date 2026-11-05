<template>
    <view>
        <uni-list>
            <uni-list-item title="出入库"
                :extra-icon="{ color: '#007aff', size: '24', type: 'compose' }" show-extra-icon
                @click="link_to('/pages/operation/container/transfer')" clickable show-arrow />
            <uni-list-item title="库存"
                :extra-icon="{ color: '#007aff', size: '24', type: 'search' }" show-extra-icon
                @click="link_to('/pages/operation/container/inventory')" clickable show-arrow />
<!--            <uni-list-item title="日志"
                :extra-icon="{ color: '#007aff', size: '24', type: 'chat' }" show-extra-icon
                @click="link_to('/pages/operation/container/log')" clickable show-arrow /> -->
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
