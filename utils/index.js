import store from '@/store'
import config from '@/config'
import { formatDate } from '@/uni_modules/uni-dateformat/components/uni-dateformat/date-format.js'


// 仓库名称(breadcrumb)
const breadcrumb_stockname = () => {
    let mapping = {
        '绿田机械股份有限公司': '绿田',
        '内燃机事业部': '内燃机',
        '清洗机事业部': '清洗机',
        '电机分厂': '电机',
        '新能源事业部': '新能源',
        '台州市赛格进出口有限公司': '赛格',
        '江苏绿田能源技术有限公司': '江苏绿田'
    }
    let arr = [
        mapping[store.state.cur_stock['FUseOrgId.FName']] || store.state.cur_stock['FUseOrgId.FName'],
        store.state.cur_stock['FGroup.FName'] || '未分组',
        store.state.cur_stock.FName
    ]
    if (store.state.cur_area?.text) arr.push(store.state.cur_area.text)
    return arr.join(' / ')
}

/**
 * 模拟sleep函数, 使用方式 Promise + async await
 */
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

/**
 * 转换响应式数据到普通js对象
 */
const to_raw = (reactive_obj) => {
    return JSON.parse(JSON.stringify(reactive_obj));
}

const truncate = (t, len=10) => {
    if (t.length <= len) {
        return t
    } else {
        return t.slice(0, len) + '...'
    }
}

/**
 * 四舍五入，不影响整数
 */
const math_round = (number, precision=0) => {
    if (Number.isInteger(number)) return number
    return Math.round(number * Math.pow(10, precision)) / Math.pow(10, precision)
}

/**
 * 播放提示音
 */
const play_audio = (src) => {
    let audio = uni.createInnerAudioContext()
    audio.src = src
    audio.play()
}

const play_audio_prompt = (type) => {
    let prompt_audio = uni.getStorageSync('prompt_audio') || 'y'
    if (prompt_audio === 'n') return
    const src = {
        success: '/static/audio/success.mp3',
        warn: '/static/audio/warn.mp3',
        delete: '/static/audio/delete.mp3',
        laser_scan: '/static/audio/laser_scan.mp3'
    }[type]
    if (src) {
        play_audio(src)
    } else {
        throw new Error('invalid type')
    }
}

const link_to = (path) => {
    play_audio_prompt('success')
    uni.navigateTo({ url: path })
}

const get_stock_loc_grid_name = (no, shelf) => {
    let name = no
    if (no.startsWith(shelf)) {
        name = no.substring(shelf.length, no.length)
        if (name.startsWith('-')) name = name.substring(1, name.length)
    }
    return name
}

/**
 * 判断物料编码格式
 * @return {Boolean}
 */
const is_material_no_format = (text) => {
    const reg = /^\d+(\.\d+)+$/
    return !!text.match(reg)
}

/**
 * 判断库位号标准格式
 * 合法例子 AA，AA-A1, AA-A1-101
 * 不合法例子
 *   aa 大小写敏感
 *   AA_A1 分隔符只能用短横线 -
 *   AA--A1 分隔符不能连续
 *   AA-A1-001-01 分隔最多3段
 * @return {Boolean}
 */
const is_loc_no_std_format = (text) => {
    const reg = /^[A-Z0-9]{1,4}-[A-Z0-9]{1,4}-\d{3}$/
    return !!text.match(reg)
}

const is_loc_no_std_sp_format = (text) => {
    const reg = /^[A-Z0-9]{1,4}-[A-Z][0-9]{1,3}$/
    return !!text.match(reg)
}

// 解析库存号
// @return { depot: 'NX3', shelf: 'A01', col: 1, row: 1 }
const parse_loc_no = (loc_no) => {
    let arr = loc_no.split('-')
    let res = { depot: arr[0], shelf: arr[1] }
    if (arr[2]) {
        res.row = Number(arr[2][0])
        res.col = Number(arr[2].slice(1))
    }
    return res
}
// 比较两个库位号排序，优先级, 货架 > 列 > 行
// @return {-1, 1}
const compare_loc_no = (loc_no_x, loc_no_y) => {
    if (loc_no_x == loc_no_y) return 0
    let x = parse_loc_no(loc_no_x)
    let y = parse_loc_no(loc_no_y)
    if (x.depot < y.depot) return -1
    if (x.depot > y.depot) return 1
    if (x.shelf < y.shelf) return -1
    if (x.shelf > y.shelf) return 1
    if (x.col < y.col) return - 1
    if (x.col > y.col) return 1
    if (x.row < y.row) return -1
    if (x.row > y.row) return 1
    return 0
}

/**
 * 判断计量单位是否支持小数
 * @return {Boolean}
 */
const is_decimal_unit = (text) => {    
    const whitelist = ['立方米', '米', '秒', '平方米', '千克', '升']
    return whitelist.includes(text)
}




// 注意：s2ab是一个辅助函数，用于将字符串转换为ArrayBuffer
const string_to_arraybuffer = (s) => {
  var buf = new ArrayBuffer(s.length)
  var view = new Uint8Array(buf)
  for (var i=0; i<s.length; i++) view[i] = s.charCodeAt(i) & 0xFF
  return buf
}

// 检查PC端更新
const get_latest_version = async (positive=false) => {
    // return
    // #ifdef H5
    if (positive) {
        uni.showModal({
            title: '检查更新',
            content: '已经是最新版本',
            showCancel: false
        })
    }
    return
    // #endif
    
    // #ifdef APP-PLUS
    uni.showLoading({ title: '检查更新', mask: true })
    let res = await uni.request({
        // url: 'https://zjucc2005.github.io/lutian_wms_utils/package.json',
        url: config.update.endpoint + config.update.info,
        method: 'GET'
    })
    // console.log('get_latest_version', res)
    uni.hideLoading()
    if (res.statusCode == 200) {
        store.commit('set_latest_version', res.data.versionCode)
        if (res.data.versionCode > store.state.system_info.appVersionCode) {
            uni.showModal({
                title: `发现新版本v${res.data.version}`,
                content: res.data.versionNote,
                confirmText: '立即下载更新',
                success: (e) => {
                    if (e.cancel) return
                    if (e.confirm) {
                        try {
                            download_and_install(config.update.endpoint + res.data.installPack.android)
                        } catch (err) {
                            // console.log('>>> err', err)
                        }
                    }
                }
            })
        } else {
            if (positive) {
                // 主动检查更新时，返回提示
                uni.showModal({
                    title: '检查更新',
                    content: '已经是最新版本',
                    showCancel: false
                })
            }
        }
    }
    // #endif
}

const download_and_install = (url) => {
    uni.downloadFile({
        url,
        success: (download_res) => {
            // console.log('downloadFile succ:', download_res)
            if (download_res.statusCode === 200) {
                uni.saveFile({
                    tempFilePath: download_res.tempFilePath,
                    success: (save_res) => {
                        // console.log('save_res', save_res)
                        plus.runtime.install(
                            save_res.savedFilePath,
                            {
                                force: false
                            },
                            (install_res) => {
                                // console.log('install succ:', install_res)
                                // uni.removeSavedFile({ filePath: save_res.savedFilePath })  // 移除安装包
                            },
                            (install_err) => {
                                // console.log('install fail:', install_err)
                            }
                        )
                    }
                })
            }
        }
    })
}

// const str2bytes = (str) => {
//     const bytes = []
//     for (let i = 0; i < str.length; i++) {
//         const code = str.charCodeAt(i)
//         if (code < 0x80) {
//             bytes.push(code)
//         } else if (code < 0x800) {
//             bytes.push(0xc0 | (code >> 6))
//             bytes.push(0x80 | (code & 0x3f))
//         } else {
//             bytes.push(0xe0 | (code >> 12))
//             bytes.push(0x80 | ((code >> 6) & 0x3f))
//             bytes.push(0x80 | (code & 0x3f))
//         }
//     }
//     return new Uint8Array(bytes)
// }

export {
    breadcrumb_stockname,
    sleep,
    to_raw,
    truncate,
    math_round,
    play_audio_prompt,
    link_to,
    get_stock_loc_grid_name,
    is_material_no_format,
    is_loc_no_std_format,
    is_loc_no_std_sp_format,
    is_decimal_unit,
    compare_loc_no,
    string_to_arraybuffer,
    get_latest_version,
    formatDate
    // str2bytes
}
