[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)][string]$Image,
  [ValidatePattern('^[a-z0-9]+$')][string]$Preset='camera',
  [string]$Voice1,[string]$Voice2,[string]$Line1,[string]$Line2,[string]$Speaker,
  [ValidateRange(0.05,0.95)][double]$X=0.5,[ValidateRange(0.05,0.95)][double]$Y=0.42,
  [ValidateSet('left','right')][string]$Side='left'
)
$ErrorActionPreference='Stop'
$root=Join-Path $PSScriptRoot 'Web'
$p=Get-Content -LiteralPath (Join-Path $root 'presets.json') -Encoding UTF8 -Raw|ConvertFrom-Json
if($p.$Preset.kind -ne 'ink'){throw '请选择 presets.json 中 kind 为 ink 的模板。'}
if((!!$Voice1) -ne (!!$Voice2)){throw '要加入配音，请同时提供两段录音。也可以都不传，先看无声版。'}
function Get-TideInput([string]$FileName,[string[]]$Types){
    $item=Get-Item -LiteralPath $FileName -ErrorAction Stop
    if($item.PSIsContainer -or !$item.Length -or $Types -notcontains $item.Extension.ToLowerInvariant()){throw "不支持的文件 $FileName"}
    return $item
}
$pic=Get-TideInput $Image @('.png','.jpg','.jpeg','.webp')
$takes=@()
if($Voice1){
    foreach($v in @($Voice1,$Voice2)){$takes+=Get-TideInput $v @('.ogg','.wav','.mp3','.m4a')}
}
$parent=Join-Path $root 'custom'
$null=New-Item -ItemType Directory -Force -Path $parent
$key=$Preset.ToLowerInvariant()
$dir=Join-Path $parent $key
if(Test-Path -LiteralPath $dir){throw "已保留之前的作品。换一个模板，或先把 $dir 移到素材备份目录。"}
$temp=Join-Path $parent ('import-'+[Guid]::NewGuid().ToString('N'))
$null=New-Item -ItemType Directory -Path $temp
$name='photo'+$pic.Extension.ToLowerInvariant()
Copy-Item -LiteralPath $pic.FullName -Destination (Join-Path $temp $name)
$rows=@()
for($i=0;$i -lt $takes.Count;$i++){
    $audio='take'+($i+1)+$takes[$i].Extension.ToLowerInvariant()
    Copy-Item -LiteralPath $takes[$i].FullName -Destination (Join-Path $temp $audio)
    $rows+=[ordered]@{file=$audio;by=[string]$Speaker;text=[string]@($Line1,$Line2)[$i]}
}
$config=[ordered]@{photo=$name;focus=@($X,$Y);side=$Side;lines=$rows}
[System.IO.File]::WriteAllText((Join-Path $temp 'config.json'),($config|ConvertTo-Json -Depth 5),[System.Text.UTF8Encoding]::new($false))
$parent=(Resolve-Path -LiteralPath $parent).Path
$temp=(Resolve-Path -LiteralPath $temp).Path
$dir=[IO.Path]::GetFullPath($dir)
if((Split-Path $dir -Parent) -ne $parent -or (Split-Path $temp -Parent) -ne $parent){throw '素材位置与配置不一致'}
Move-Item -LiteralPath $temp -Destination $dir
Write-Output "已导入 $dir"
Write-Output ".\PlayAll.exe --one $key"
