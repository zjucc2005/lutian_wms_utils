# -*- encoding:utf-8 -*-
# 该脚本放在BOS平台-生产订单-列表插件
# Version: 2026-12-07
import clr

clr.AddReference('System')
clr.AddReference('System.Data')
clr.AddReference('Kingdee.BOS')
clr.AddReference('Kingdee.BOS.App')
clr.AddReference('Kingdee.BOS.DataEntity')
clr.AddReference('Kingdee.BOS.Core')
clr.AddReference("Kingdee.BOS.ServiceFacade.Common")
clr.AddReference("Newtonsoft.Json")

import System
import Kingdee.BOS
from System import *
from System.Data import *
from System.Net import *
from System.Text import *
from System.IO import *
from System.Collections.Generic import List
from Kingdee.BOS import *
from Kingdee.BOS.App.Data import *    # App.Data.DBUtils
from Kingdee.BOS.Core import *
from Kingdee.BOS.Core.DependencyRules import *
from Kingdee.BOS.Core.Bill import *
from Kingdee.BOS.Core.DynamicForm.PlugIn import *
from Kingdee.BOS.Core.DynamicForm.PlugIn.ControlModel import *
from Kingdee.BOS.Core.DynamicForm import *
from Kingdee.BOS.Core.Metadata.EntityElement import *
from Kingdee.BOS.Core.Metadata.FieldElement import *
from Kingdee.BOS.Orm.DataEntity import *
from Kingdee.BOS.ServiceFacade import *
from Kingdee.BOS.JSON import *
from Newtonsoft.Json.Linq import *


# 列表[审核]点击事件绑定
def BarItemClick(e):
    if e.BarItemKey in ['tbApprove', 'tbSplitApprove']:
        for row in this.ListView.SelectedRowsInfo:
            if row.MainOrgId == 100006: # 内燃机事业部
                sync_nrj_stock(row.EntryPrimaryKeyValue)
                sync_nrj_stock_dbdc(row.EntryPrimaryKeyValue)
                sync_nrj_stock_zjdc(row.EntryPrimaryKeyValue)
    elif e.BarItemKey in ['tbBtnToStart']:
        for row in this.ListView.SelectedRowsInfo:
            if row.MainOrgId == 100006: # 内燃机事业部
                case_nrj_virtual_stock(row.EntryPrimaryKeyValue)


# 更新条件：
# 1. 生产订单单据状态 = 未审核
# 2. 物料使用组织 = 内燃机事业部
# 3. 用料清单的发料仓库OR发料方式 <> 物料基础资料
# cost ~350ms
def sync_nrj_stock(mo_entry_id):
    sql = """/*dialect*/ UPDATE pc
    SET FSTOCKID = mp.FPICKSTOCKID, FISSUETYPE = mp.FISSUETYPE
    FROM T_PRD_PPBOMENTRY_C pc
    JOIN T_PRD_PPBOMENTRY p ON p.FENTRYID = pc.FENTRYID AND p.FMOENTRYID = {mo_entry_id}
    JOIN T_PRD_MOENTRY moe ON moe.FENTRYID = p.FMOENTRYID
    JOIN T_PRD_MO mo on mo.FID = moe.FID AND mo.FDOCUMENTSTATUS <> 'C'
    JOIN T_BD_MATERIAL m ON m.FMATERIALID = p.FMATERIALID AND m.FUSEORGID = 100006
    JOIN T_BD_MATERIALPRODUCE mp ON mp.FMATERIALID = p.FMATERIALID AND (mp.FPICKSTOCKID <> pc.FSTOCKID OR mp.FISSUETYPE <> pc.FISSUETYPE);
    """.format(mo_entry_id=mo_entry_id)
    DBUtils.Execute(this.Context, sql)


# 更新条件：
# 1. 生产订单单据状态 = 未审核
# 2. 物料使用组织 = 内燃机事业部
# 3. 发料方式 = 调拨倒冲
# 4. 用料清单的拨出组织OR拨出仓库 <> 物料基础资料
# cost ~350ms
def sync_nrj_stock_dbdc(mo_entry_id):
    sql = """/*dialect*/ UPDATE pc
    SET FSrcTransOrgId = 100006, FSrcTransStockId = ms.FSTOCKID
    FROM T_PRD_PPBOMENTRY_C pc
    JOIN T_PRD_PPBOMENTRY p ON p.FENTRYID = pc.FENTRYID AND p.FMOENTRYID = {mo_entry_id}
    JOIN T_PRD_MOENTRY moe ON moe.FENTRYID = p.FMOENTRYID
    JOIN T_PRD_MO mo on mo.FID = moe.FID AND mo.FDOCUMENTSTATUS <> 'C'
    JOIN T_BD_MATERIAL m ON m.FMATERIALID = p.FMATERIALID AND m.FUSEORGID = 100006
    JOIN T_BD_MATERIALSTOCK ms ON ms.FMATERIALID = p.FMATERIALID
    WHERE pc.FISSUETYPE = '4' AND (pc.FSrcTransOrgId <> 100006 OR pc.FSrcTransStockId <> ms.FSTOCKID);
    """.format(mo_entry_id=mo_entry_id)
    DBUtils.Execute(this.Context, sql)


# 更新条件：
# 1. 生产订单单据状态 = 未审核
# 2. 物料使用组织 = 内燃机事业部
# 3. 发料方式 = 直接倒冲，调拨倒冲
# 4. 用料清单的倒冲时机为空
# cost ~350ms
def sync_nrj_stock_zjdc(mo_entry_id):
    sql = """/*dialect*/ UPDATE pc
    SET FBACKFLUSHTYPE = 3
    FROM T_PRD_PPBOMENTRY_C pc
    JOIN T_PRD_PPBOMENTRY p ON p.FENTRYID = pc.FENTRYID AND p.FMOENTRYID = {mo_entry_id}
    JOIN T_PRD_MOENTRY moe ON moe.FENTRYID = p.FMOENTRYID
    JOIN T_PRD_MO mo on mo.FID = moe.FID AND mo.FDOCUMENTSTATUS <> 'C'
    JOIN T_BD_MATERIAL m ON m.FMATERIALID = p.FMATERIALID AND m.FUSEORGID = 100006
    JOIN T_BD_MATERIALSTOCK ms ON ms.FMATERIALID = p.FMATERIALID
    WHERE pc.FISSUETYPE IN ('2', '4') AND (pc.FBACKFLUSHTYPE = '' OR pc.FBACKFLUSHTYPE IS NULL);
    """.format(mo_entry_id=mo_entry_id)
    DBUtils.Execute(this.Context, sql)
    

# 更新条件：
# 1. if stock_name = 内燃机虚拟在线库, update stock_name = 产线.在线库
# 2. if stock_name = 内燃机虚拟拆包库, update stock_name = 产线.拆包库
# cost ~ ms
def case_nrj_virtual_stock(mo_entry_id):
    cx = get_cx(mo_entry_id)
    if cx and cx.zxk:
        update_virtual_stock(mo_entry_id, cx.zxk, '内燃机虚拟在线库')
    if cx and cx.cbk:
        update_virtual_stock(mo_entry_id, cx.cbk, '内燃机虚拟拆包库')


# 返回产线对应的在线库, 拆包库
# @return - DynamicObject { zxk: 0, cbk: 0 }
def get_cx(mo_entry_id):
    sql = """/*dialect*/ SELECT cx.F_PAEZ_CK AS zxk, cx.F_RGEN_cbck AS cbk FROM LT_t_Cust_CX cx
    JOIN T_PRD_MOENTRY moe ON moe.F_LT_CX = cx.FID AND moe.FENTRYID = {mo_entry_id};
    """.format(mo_entry_id=mo_entry_id)
    query = DBUtils.ExecuteDynamicObject(this.Context, sql)
    return query[0]


def update_virtual_stock(mo_entry_id, new_stock_id, stock_name):
    sql = """/*dialect*/ UPDATE pc
    SET pc.FSTOCKID = {new_stock_id}, pc.FISSUETYPE = '1'
    FROM T_PRD_PPBOMENTRY_C pc
    JOIN T_PRD_PPBOMENTRY p ON p.FENTRYID = pc.FENTRYID AND p.FMOENTRYID = {mo_entry_id}
    JOIN T_BD_STOCK_L sl ON sl.FSTOCKID = pc.FSTOCKID AND sl.FNAME = '{stock_name}';
    """.format(mo_entry_id=mo_entry_id, new_stock_id=new_stock_id, stock_name=stock_name)
    DBUtils.Execute(this.Context, sql)


def to_json(dyobject):
    jsonSerializerProxy = JsonSerializerProxy(Encoding.UTF8, False)
    jsonData = jsonSerializerProxy.Serialize(dyobject)
    return jsonData


def inspect(obj):
    return str(obj) + '\n' + str(type(obj)) + '\n' + str(dir(obj))

