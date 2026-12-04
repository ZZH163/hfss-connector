# HFSS MCP Connector

在 Windows 上通过 MCP 将 Codex 连接到本机 Ansys Electronics Desktop（AEDT）2024 R1。连接器接收 IronPython 2.7 脚本，启动独立的 AEDT 批处理任务，并返回任务状态和本地产物路径。

[English documentation](README.en.md)

## 安装

需要 Windows、PowerShell 7、Node.js 22 或更新版本，以及带有效求解许可的 AEDT 2024 R1（2024.1）。确认 `ANSYSEM_ROOT241` 指向含有 `ansysedt.exe` 的 Win64 目录。

```powershell
git clone https://github.com/ZZH163/hfss-connector.git
Set-Location hfss-connector
pwsh -NoProfile -File .\install.ps1 -ProjectRoot C:\work\my-hfss-project
```

`-ProjectRoot` 必须是现有目录。安装器在该项目的 `.codex/config.toml` 注册 `hfss`。在信任该项目的新 Codex 会话中即可加载。配置引用连接器的绝对路径，移动源码目录后需要更新配置。

任务默认写入项目的 `runs/mcp`。如果完整路径包含中文等非 ASCII 字符，在安装命令中添加 `-RunRoot C:\work\hfss-runs`，使用可写的 ASCII 路径。

## 运行示例

在项目的 Codex 会话中，使用以下指令，并让 Codex 能读取连接器目录中的示例脚本。

> 用 hfss_info 检查 AEDT。读取连接器中的 scripts/cavity.py，通过 hfss_submit 提交完整脚本，再用 hfss_job 查询至任务结束，返回 Cavity.aedt 和 modes.eig 的路径。

| 工具 | 参数 | 返回 |
| --- | --- | --- |
| `hfss_info` | 无 | AEDT 版本、可执行文件路径和任务目录 |
| `hfss_submit` | `script`，完整 IronPython 2.7 脚本文本 | 任务 ID、`submitted` 状态和输出路径 |
| `hfss_job` | `job_id`，提交返回的任务 ID | `running`、`succeeded` 或 `failed`，以及产物路径和日志 |

脚本可以直接使用 AEDT 的 `oDesktop` 和连接器提供的输出目录 `OUT`。修改已有工程时，请使用副本。任务运行期间保持会话打开。脚本以当前 Windows 用户权限在本机执行，请只提交可信脚本。

也可以从 PowerShell 直接运行示例，输出目录应尚未创建。

```powershell
pwsh -NoProfile -File .\scripts\run.ps1 -Script .\scripts\cavity.py -Output C:\work\hfss-cavity-smoke
```

## 排查和卸载

- 工具未出现时，检查项目是否受信任、`.codex/config.toml` 中的路径是否有效，并新开该项目的会话。
- 任务失败时，使用 `hfss_job` 查看错误。任务目录中保留 `input.py` 和 `worker.log`。若 AEDT 记录了脚本异常，可查看 `output/error.txt`。
- 卸载时，从项目配置删除 `[mcp_servers.hfss]` 和 `[mcp_servers.hfss.env]` 两段。

## 开发与许可

`node --test` 运行无需 AEDT 的 MCP 协议测试。`scripts/cavity.py` 用于有求解许可的 AEDT 真机测试。`SKILL.md` 是可选的 Codex 技能说明。

若要通过 MCP 运行真机测试，将 `HFSS_SMOKE_PARENT` 设为一个现有的可写 ASCII 目录，将 `HFSS_POWERSHELL` 设为 `(Get-Command pwsh.exe).Source` 返回的路径，再运行 `node --test`。测试会在该目录下创建独立子目录并保留产物。

连接器源码采用 [MIT 许可证](LICENSE)。Ansys Electronics Desktop 和 HFSS 由 Ansys 提供，需要独立安装和授权。
