[CmdletBinding()]
param([string]$SdkDir, [string]$OutputFolder='dist', [switch]$Test)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
if (!(Test-Path -LiteralPath 'Source\Entry.cs')){ throw 'Source checkout required' }
$base=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$compiler=Join-Path $base 'csc.exe'
$root=New-Item -ItemType Directory -Force -Path $OutputFolder
if (Test-Path -LiteralPath (Join-Path $root.FullName 'Web')){throw 'Choose a clean output folder to keep personal media separate.'}
if(!$SdkDir){
    $sdk=Join-Path $PSScriptRoot '.cache\1.0.2903.40'
    if(!(Test-Path -LiteralPath "$sdk\lib\net462\Microsoft.Web.WebView2.Core.dll")){
        $null=New-Item -ItemType Directory -Path $sdk -Force
        $url='https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg'
        Invoke-WebRequest -Uri $url -UseBasicParsing -OutFile "$sdk\WebView2.zip"
        Expand-Archive -LiteralPath "$sdk\WebView2.zip" -DestinationPath $sdk -Force
    }
    $files=@("$sdk\lib\net462\Microsoft.Web.WebView2.Core.dll","$sdk\lib\net462\Microsoft.Web.WebView2.WinForms.dll","$sdk\runtimes\win-x64\native\WebView2Loader.dll")
}else{
    $files=@("$SdkDir\Microsoft.Web.WebView2.Core.dll","$SdkDir\Microsoft.Web.WebView2.WinForms.dll","$SdkDir\WebView2Loader.dll")
}
$hashes=@('88A3B62F45225A811CDB85DF6DFD95C2BFF9A0E43E3B04F813B125EACA56CC9F','29FC954C3FDE1749817D158F3DD5EBE9EFD3B3CE9708D86092FB1E9F023A1CB0','462B36FD1BE6CA9F7563466A89E57C41EF4A4DEF3E0A84FA885D203AEA4A3AAF')
for($i=0;$i -lt $files.Length;$i++){
    $file=$files[$i]
    if((Get-FileHash -LiteralPath $file).Hash -ne $hashes[$i]){throw "Unexpected WebView2 file $file"}
    Copy-Item -LiteralPath $file -Destination $root.FullName
}
$target=$root.FullName
$opts=@('/nologo','/codepage:65001','/platform:x64','/optimize+','/define:COMMUNITY','/win32manifest:Source\app.manifest',"/r:$base\System.Drawing.dll","/r:$base\System.Windows.Forms.dll",'/target:winexe',"/r:$target\Microsoft.Web.WebView2.Core.dll","/r:$target\Microsoft.Web.WebView2.WinForms.dll",'/r:System.IO.Compression.dll','/r:System.IO.Compression.FileSystem.dll')
$src=@('Source\Entry.cs','Source\Player.cs','Source\Rotation.cs','Source\CodexMeter.cs','Source\Fluff.cs','Source\Opening.cs')
& $compiler @opts "/out:$target\CodexSplash.exe" @src
if($LASTEXITCODE){throw 'Launcher compilation failed'}
& $compiler @opts "/out:$target\PlayAll.exe" /main:Preview Source\PlayAll.cs @src
if($LASTEXITCODE){throw 'Preview compilation failed'}
# Fixed allowlist: a build beside a customized checkout may contain personal media.
$null=New-Item -ItemType Directory -Path "$target\Web"
foreach($f in 'collection.js','dania.js','kinetic.js','host.js','index.html','launch.js','presets.json','scene.css','trace.js','Dania-LICENSE.txt','Dania-NOTICE.txt','Iuno-LICENSE.txt'){
    Copy-Item -LiteralPath "Web\$f" -Destination "$target\Web"
}
$null=New-Item -ItemType Directory -Path "$target\Web\shows","$target\docs"
foreach($name in 'cal02','cal11','bubble'){
    Copy-Item -LiteralPath "Web\shows\$name.mp4" -Destination "$target\Web\shows"
}
foreach($f in 'Preview.html','Install.ps1','Import-Photo.ps1','AGENTS.md','LICENSE','README.md','Source\WebView2-LICENSE.txt'){
    Copy-Item -LiteralPath $f -Destination $target
}
Copy-Item -LiteralPath 'docs\SOURCES.md','docs\cover.jpg','docs\cal02.webp','docs\cal11.webp','docs\bubble.webp','docs\cal02-strip.jpg','docs\cal11-strip.jpg','docs\bubble-strip.jpg' -Destination "$target\docs"
$allowed=@('SKILL.md','agents\openai.yaml','references\workflow.md','scripts\import_voices.py')
foreach($file in $allowed){
    $rel="skills\codex-wuwa-splash\$file"
    $null=New-Item -ItemType Directory -Path (Split-Path "$target\$rel" -Parent) -Force
    Copy-Item -LiteralPath $rel -Destination "$target\$rel"
}
if($Test){
    $null=New-Item -ItemType Directory -Path '.cache' -Force
    & $compiler /nologo /codepage:65001 /out:.cache\RotationTest.exe Source\Rotation.cs Source\RotationTest.cs.txt
    if($LASTEXITCODE){throw 'Test build failed'}
    Push-Location .cache
    try{& .\RotationTest.exe; if($LASTEXITCODE){throw 'Rotation test failed'}}finally{Pop-Location}
}
Write-Output $target
