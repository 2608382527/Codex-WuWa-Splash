using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed class Opening:Form {
 [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
 readonly Timer timer=new Timer{Interval=20};
 readonly Stopwatch sw=new Stopwatch();
 readonly WebView2 web=new WebView2();
 readonly Rectangle rect;
 readonly Rotation sel;
 readonly string[] list;
 readonly IntPtr target;
 readonly bool test,preview,skip;
 int index,errors;
 bool closing,shown,armed;
 public int result=9;
 string id{get{return list[index];}}
 string address;
 public Opening(Rectangle box,Rotation clip,IntPtr hwnd,bool check,bool show,bool quick,string[] queue){
   rect=box;sel=clip;target=hwnd;test=check;preview=show;skip=quick;list=queue??new[]{clip.Id};
   AutoScaleMode=AutoScaleMode.None;StartPosition=FormStartPosition.Manual;FormBorderStyle=FormBorderStyle.None;
   BackColor=Color.FromArgb(3,8,19);ShowInTaskbar=preview;Bounds=new Rectangle(-12400,-9400,box.Width,box.Height);
   web.DefaultBackgroundColor=BackColor;web.Dock=DockStyle.Fill;Controls.Add(web);
   timer.Tick+=(s,e)=>{try{Poll();}catch(Exception ex){Log(ex.Message);End(4);}};
 }
 protected override bool ShowWithoutActivation{get{return true;}}
 void Log(string s){if(test||preview)Console.WriteLine(id+" "+sw.ElapsedMilliseconds+"ms "+s);}
 void Next(){
   sw.Restart();shown=false;Text="启动预览 · "+id+"   "+(index+1)+" / "+list.Length;
   string media=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Media");
   address="https://intro.localhost/index.html?"+Rotation.WebKey(media,id);
   web.CoreWebView2.Navigate(address);
 }
 protected override async void OnShown(EventArgs e){
   base.OnShown(e);sw.Start();timer.Start();
   try{
    string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),Native.Profile,"View");
    var opts=new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required --force-high-performance-gpu --enable-gpu-rasterization --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --disable-features=CalculateNativeWinOcclusion --disable-background-networking --disable-sync --no-first-run --disable-extensions --disk-cache-size=1048576");
    var env=await CoreWebView2Environment.CreateAsync(null,profile,opts);
    if(closing)return;
    await web.EnsureCoreWebView2Async(env);if(closing)return;
    var c=web.CoreWebView2;c.IsMuted=test;
    c.Settings.AreHostObjectsAllowed=false;c.Settings.AreDefaultContextMenusEnabled=false;c.Settings.IsZoomControlEnabled=false;c.Settings.AreDevToolsEnabled=false;c.Settings.AreBrowserAcceleratorKeysEnabled=false;c.Settings.IsStatusBarEnabled=false;
    c.NavigationStarting+=(s,n)=>n.Cancel=!n.Uri.StartsWith("https://intro.localhost/index.html?",StringComparison.Ordinal);
    c.NewWindowRequested+=(s,n)=>n.Handled=true;
    c.PermissionRequested+=(s,n)=>n.State=CoreWebView2PermissionState.Deny;
    c.SetVirtualHostNameToFolderMapping("intro.localhost",Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Web"),CoreWebView2HostResourceAccessKind.Deny);
    c.WebMessageReceived+=(s,m)=>{
      if(closing||m.Source!=address)return;
      var str=m.TryGetWebMessageAsString();
      BeginInvoke((Action)(()=>{if(!closing)try{ProcessMessage(str);}catch(Exception ex){Log(ex.Message);Advance(1);}}));
    };
    Next();
   }catch(Exception ex){if(!closing){Log(ex.ToString());End(3);}}
 }
 void ProcessMessage(string m){
   Log(m);
   if(m=="clip"&&id=="firefly"){
     using(var z=ZipFile.OpenRead(Rotation.Archive)){
       var f=z.GetEntry("firefly-harness-main/public/boot/firefly.mp4");
       if(f==null||f.Length!=2607958)throw new IOException("clip unavailable");
       using(var src=f.Open())using(var buf=new MemoryStream()){
          src.CopyTo(buf);web.CoreWebView2.PostWebMessageAsString(Convert.ToBase64String(buf.ToArray()));
       }
     }
   }else if(m=="ready"&&!shown){
     shown=true;sw.Restart();
     if(!test){
       if(!preview&&(Native.Foreground()!=target||!Native.Usable(target))){End(0);return;}
       Bounds=preview?rect:Native.GetBounds(target);TopMost=preview;Activate();Native.Activate(Handle);
       if(!preview)try{sel.MarkShown();}catch(IOException){}catch(UnauthorizedAccessException){}
     }
     web.CoreWebView2.PostWebMessageAsString("present");
     Log("visible="+Visible+" muted="+web.CoreWebView2.IsMuted+" size="+Bounds.Size);
   }else if(m.StartsWith("done "))Advance(0);
   else if(m.StartsWith("error "))Advance(1);
 }
 void Advance(int failure){
    errors+=failure;
    if(index+1>=list.Length){End(errors==0?0:6);return;}
    index++;Next();
 }
 void Poll(){
   if(closing)return;
   long ms=sw.ElapsedMilliseconds;
   if(ms>(shown?23500:((test||preview)?18000:4800))){Log("timeout");if(web.CoreWebView2==null)End(5);else Advance(1);return;}
   if(test){if(skip&&shown&&ms>1600)End(0);return;}
   if(GetAsyncKeyState(27)<0){End(preview?2:0);return;}
   if(preview)return;
   var h=Native.Foreground();
   if(!Native.Usable(target)||(h!=target&&h!=Handle)){End(0);return;}
   if(!shown)return;
   var r=Native.GetBounds(target);
   if(h!=Handle||r.Width<380||r.Height<230){End(0);return;}
   if(Bounds!=r)Bounds=r;
   bool down=GetAsyncKeyState(1)<0;if(!down)armed=true;
   if((down&&armed&&Bounds.Contains(Cursor.Position))||GetAsyncKeyState(13)<0||GetAsyncKeyState(32)<0)End(0);
 }
 void End(int code){
   if(closing)return;closing=true;result=code;timer.Stop();Log("exit="+code);
   bool restore=!test&&!preview&&Native.Foreground()==Handle&&Native.Usable(target);
   Hide();if(restore)Native.Activate(target);Close();
 }
 protected override void OnFormClosed(FormClosedEventArgs e){
   closing=true;timer.Dispose();web.Dispose();base.OnFormClosed(e);
 }
}
