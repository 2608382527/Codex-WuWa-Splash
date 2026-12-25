[CmdletBinding()]
param([switch]$Skill,[switch]$NoShortcut,[switch]$Preview)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
if(!$NoShortcut -or $Preview){
    foreach($n in 'CodexSplash.exe','PlayAll.exe','WebView2Loader.dll','Web\index.html','Web\shows\cal02.mp4','Web\shows\cal11.mp4','Web\shows\bubble.mp4'){
        if(!(Test-Path -LiteralPath (Join-Path $root $n) -PathType Leaf)){throw '请解压 Release 中的 win-x64 便携包，或先运行 build.ps1 后在输出目录安装。'}
    }
}
if(!$NoShortcut){
    $shell=New-Object -ComObject WScript.Shell
    $desktop=[Environment]::GetFolderPath('Desktop')
    $file=Join-Path $desktop 'Codex · 潮绘.lnk'
    $link=$shell.CreateShortcut($file)
    if((Test-Path -LiteralPath $file) -and $link.TargetPath -ne (Join-Path $root 'CodexSplash.exe')){
        throw '检测到其他目录的同名快捷方式，已保留。先核对现有安装位置。'
    }
    $link.TargetPath=Join-Path $root 'CodexSplash.exe'
    $link.WorkingDirectory=$root
    $link.Description='潮绘 · 打开 Codex 并播放一支开场'
    $link.Save()
    Write-Output $file
}
if($Skill){
    $base=if($env:CODEX_HOME){$env:CODEX_HOME}else{Join-Path $env:USERPROFILE '.codex'}
    $base=Join-Path $base 'skills'
    $dest=Join-Path $base 'codex-wuwa-splash'
    if(Test-Path -LiteralPath $dest){Write-Warning '已保留本机已有的 codex-wuwa-splash Skill，未覆盖。'}
    else{
       $null=New-Item -ItemType Directory -Path $base -Force
       Copy-Item -LiteralPath (Join-Path $root 'skills\codex-wuwa-splash') -Destination $dest -Recurse
       Write-Output $dest
    }
}
if($Preview){Start-Process -FilePath (Join-Path $root 'PlayAll.exe') -ArgumentList '--demo' -WorkingDirectory $root}
