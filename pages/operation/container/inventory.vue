<template>
    <uni-section title="库存信息" type="square" @click="debug">
        <uni-list>
            <uni-list-item v-for="(inv, index) in invs" :key="index"
                :extra-icon="{ color: inv.supplier ? '#007aff' : '#f0ad4e', size: '24', type: inv.supplier ? 'location' : 'star-filled' }" show-extra-icon>
                <template #body>
                    <view class="uni-list-item__body">
                        <view class="title text-bold">{{ inv.material_name }}</view>
                        <view class="note">
                            <view>{{ inv.material_spec }}</view>
                            <view v-if="inv.supplier">供应商: <text class="text-primary">{{ inv.supplier }}</text></view>
                        </view>
                    </view>
                </template>
                <template #footer>
                    <view class="uni-list-item__foot">
                        <view>{{ inv.qty }} {{ inv.unit }}</view>
                    </view>
                </template>
            </uni-list-item>
        </uni-list>
    </uni-section>
</template>

<script>
    import store from '@/store'
    import { Inv } from '@/utils/model'
    
    export default {
        data() {
            return {
                invs: []
            }
        },
        mounted() {
            this.load_invs()
        },
        methods: {
            debug() {
                this.$logger.info('>>>', this.$data)
            },
            async load_invs() {
                let options = { FStockId: 103416, FQty_gt: 0 }
                let meta = { order: 'FMaterialId ASC, FSupplierId ASC' }
                let res = await Inv.query(options, meta)
                this.invs = []
                for (let d of res.data) {
                    this.invs.push({
                        material_no: d['FMaterialId.FNumber'],
                        material_name: d['FMaterialId.FName'],
                        material_spec: d['FMaterialId.FSpecification'],
                        qty: d['FQty'],
                        unit: d['FStockUnitId.FName'],
                        supplier: d['FSupplierId.FName']
                    })
                }
            },
            
        }
    }
</script>

<style>

</style>
