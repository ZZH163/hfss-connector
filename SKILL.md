---
name: hfss-local
description: 在本机 Ansys HFSS 中根据自然语言要求自动建模、求解、扫参优化、导出数据和结果图。适用于需要执行真实 HFSS 仿真的任务。
---
根据用户的几何、材料、频段、边界和性能指标编写 AEDT IronPython 2.7 脚本。优先调用 hfss MCP 连接器。用 hfss_info 检测本机 HFSS 2024 R1，hfss_submit 传入脚本文本，hfss_job 用 job_id 等待并读取日志和结果路径。脚本内已有 oDesktop 和 OUT，工程和导出文件应写入 OUT。连接器不可用时可直接调用 scripts/run.ps1，传入绝对路径 -Script 和尚未存在的 -Output。示例见 scripts/cavity.py。修改已有工程时优先操作副本。

实际运行脚本并等待求解。检查求解器消息、网格收敛、端口和边界设置，验证导出数据的单位、列和有限性。有优化目标时从基线出发，在用户给定范围内测试候选，依据仿真指标决定下一轮，保存候选和最佳参数。记录停止条件。按问题导出 CSV、Touchstone、远场、场图或其他所需数据。从真实数据生成清晰标注单位的 PNG，调用 view_image 查看图片并结合数值解释。给出工程、脚本、数据和图片的可点击路径，以及未验证的假设。
