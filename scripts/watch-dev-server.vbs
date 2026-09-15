' Hidden wrapper for the VoyabaseDevWatchdog scheduled task.
' Runs watch-dev-server.cmd with a hidden console so no window pops every 5 min.
Set ws = CreateObject("WScript.Shell")
ws.Run "cmd.exe /c ""D:\codex-projects\project4\scripts\watch-dev-server.cmd""", 0, False
