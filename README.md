# HFSS 2024 R1 MCP 连接器

连接 Codex 和本机 Ansys Electronics Desktop 2024 R1（2024.1）。Codex 通过 MCP 提交 IronPython 2.7 脚本，由 AEDT 批处理执行。任务可以建模、运行仿真、导出数据和工程，随后由 Codex 读取结果并按要求分析、绘图或迭代优化。

## 安装

Windows 需要安装 HFSS 2024 R1 并具备可用求解许可，同时需要 PowerShell 7、Node.js 22 或更新版及 Codex CLI。在保留此目录的固定位置运行：

    pwsh -File .\install.ps1 -ProjectRoot C:\work\my-hfss-project

AEDT 2024 R1 的运行路径需要使用 ASCII 字符。默认写到项目的 runs/mcp。目录不符合时，可传入有写权限的 `-RunRoot` 路径。安装脚本保留 Codex 的 MCP 审批默认设置。安装只写入目标项目的 .codex/config.toml。打开该受信任项目的新会话即可加载。

## 使用

告诉 Codex「通过 hfss MCP 打开这个 .aedt 的副本，读取设计参数并按以下目标修改和求解」。脚本应使用 `oDesktop`，并将输出写到 `OUT`。可用工具如下。

- `hfss_info` 检查安装和输出目录。
- `hfss_submit` 提交完整脚本文本并返回任务 ID。
- `hfss_job` 查询任务状态、产物路径和日志。

`scripts/cavity.py` 是已用于真机验收的谐振腔本征模示例。可选的 `SKILL.md` 可与 `scripts` 放在 Codex 用户技能目录下的 `hfss-local` 文件夹中。提交的脚本拥有当前用户权限，请提交可信脚本。任务运行期间应保持会话开启。

卸载时，从项目的 .codex/config.toml 移除 mcp_servers.hfss 及其 env 配置段。
