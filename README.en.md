# HFSS MCP Connector

[简体中文](README.md)

Connect Codex to a local installation of Ansys Electronics Desktop (AEDT) 2024 R1 on Windows. The MCP server accepts IronPython 2.7 scripts, launches AEDT batch jobs, and reports job state and local artifact paths.

## Install

Use Windows with PowerShell 7, Node.js 22 or later, and a licensed AEDT 2024 R1 (2024.1) installation. Check that `ANSYSEM_ROOT241` points to the Win64 directory containing `ansysedt.exe`.

```powershell
git clone https://github.com/ZZH163/hfss-connector.git
Set-Location hfss-connector
pwsh -NoProfile -File .\install.ps1 -ProjectRoot C:\work\my-hfss-project
```

Use an existing project directory. The installer registers `hfss` in that project's `.codex/config.toml`. Open a new Codex session in the trusted project to load it. Update the configuration if you move the connector checkout.

The default run directory is `runs/mcp` under the project. If its full path contains non-ASCII characters, pass a writable ASCII path such as `-RunRoot C:\work\hfss-runs`.

## Run the example

In Codex, ask it to call `hfss_info`, submit the complete contents of `scripts/cavity.py` through `hfss_submit`, then poll `hfss_job` and report the paths to `Cavity.aedt` and `modes.eig`. Give Codex access to the example file.

| Tool | Input | Result |
| --- | --- | --- |
| `hfss_info` | None | AEDT version, executable path, and run directory |
| `hfss_submit` | `script`, complete IronPython 2.7 source | Job ID, `submitted` state, and output path |
| `hfss_job` | `job_id` from submission | `running`, `succeeded`, or `failed`, with artifact paths and logs |

Scripts receive AEDT's `oDesktop` and the connector's output directory `OUT`. Use a copy when modifying an existing design. Keep the session open while a job runs. Submit trusted scripts only, as AEDT runs with the current Windows user's privileges.

To run the example directly, choose an output directory that does not yet exist.

```powershell
pwsh -NoProfile -File .\scripts\run.ps1 -Script .\scripts\cavity.py -Output C:\work\hfss-cavity-smoke
```

## Troubleshoot and uninstall

- If the tools are missing, check project trust and the absolute paths in `.codex/config.toml`, then start a new session.
- For a failed job, check `hfss_job`, the job's `worker.log`, and `output/error.txt` when AEDT recorded a script exception.
- To uninstall, remove `[mcp_servers.hfss]` and `[mcp_servers.hfss.env]` from the project configuration.

## Development and license

Run `node --test` for the MCP protocol checks without AEDT. Use `scripts/cavity.py` for a licensed AEDT smoke test. `SKILL.md` provides optional Codex skill instructions.

To run the licensed test through MCP, set `HFSS_SMOKE_PARENT` to an existing writable directory with an ASCII path and `HFSS_POWERSHELL` to the path returned by `(Get-Command pwsh.exe).Source`. Then run `node --test`. The test creates a separate subdirectory and retains its artifacts.

The connector source is released under the [MIT License](LICENSE). Ansys Electronics Desktop and HFSS require a separate Ansys installation and license.
